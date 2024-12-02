import argparse
import re
import unicodedata

import requests
from bs4 import BeautifulSoup

from rdflib import Graph, Literal, RDF, RDFS, URIRef, SKOS
from rdflib.namespace import Namespace, NamespaceManager, XSD
from rdflib.util import from_n3
from urllib.parse import quote_plus

PEOPLE = set()
STRUCT_OLD = set()
STRUCT_ACTIVE = set()
STRUCT_DATES = dict()
PROJECTS = set()

PREFIXES = {
    '': 'http://hyperstorylines.com/hal/rdf#',
    'hal': 'https://hal.science/',
    'skos': 'http://www.w3.org/2004/02/skos/core#',
    'hsl': 'http://hyperstorylines.com/func/rdf#',
}


def iri(g, id, prefix=':'):
    if type(id) != URIRef:
        return URIRef(from_n3(prefix + quote_plus(id), nsm=g.namespace_manager))
    else:
        return id


def prefixes(g):
    namespace_manager = NamespaceManager(g, 'core')
    for p in PREFIXES:
        namespace_manager.bind(p, Namespace(PREFIXES[p]), override=False)
    g.namespace_manager = namespace_manager


def classes(g, classes):
    for cls in classes:
        g.add((iri(g, cls), RDF.type, RDFS.Class))


def class_member(g, member, class_name, label=None):
    if label is None:
        label = member
    g.add((iri(g, member), RDF.type, iri(g, class_name)))
    g.add((iri(g, member), RDFS.label, Literal(label)))


def property_string(g, s, p, o):
    g.add((iri(g, s), iri(g, p), Literal(o, datatype=XSD.string)))


def property_date(g, s, p, o):
    o = fix_date(o)
    if len(o) == 0:
        return
    else:
        g.add((iri(g, s), iri(g, p), Literal(o, datatype=XSD.date)))


def property_node(g, s, p, o):
    g.add((iri(g, s), iri(g, p), iri(g, o)))


def property_timed(g, subject, predicate, obj, statement_id, start=None, end=None):
    g.add((iri(g, statement_id), RDF.type, RDF.Statement))
    g.add((iri(g, statement_id), RDF.subject, iri(g, subject)))
    g.add((iri(g, statement_id), RDF.predicate, iri(g, predicate)))
    g.add((iri(g, statement_id), RDF.object, iri(g, obj)))
    if start is not None:
        g.add((iri(g, statement_id), iri(g, 'propertyStart', 'hsl:'), Literal(fix_date(start), datatype=XSD.date)))
    if end is not None:
        g.add((iri(g, statement_id), iri(g, 'propertyEnd', 'hsl:'), Literal(fix_date(end), datatype=XSD.date)))


def fix_date(d):
    if len(d) == 4:
        return d + '-01-01'
    elif len(d) == 7:
        return d + '-01'
    elif len(d) == 10:
        return d
    elif len(d) > 10:
        return d[:10]
    else:
        return ''


def strip_accents(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s)
                   if unicodedata.category(c) != 'Mn')


def snake_case(s):
    s = strip_accents(s)
    # Replace hyphens with spaces, then apply regular expression substitutions for title case conversion
    # and add an underscore between words, finally convert the result to lowercase
    return '_'.join(
        re.sub('([A-Z][a-z]+)', r' \1',
               re.sub('([A-Z]+)', r' \1',
                s.replace('-', ' '))).split()).lower()


def pascal_case(s):
    name = snake_case(s)
    return ''.join(word.title() for word in name.split('_'))


def main(output_file):
    KEYWORD_TYPES = set()

    g = Graph()
    prefixes(g)
    CLASSES = {"Paper", "Person", 'ConfEditor', 'ConferenceEvent', 'Language', 'Keyword'}

    url = "https://api.archives-ouvertes.fr/search/"
    params = {
        "q": "collCode_s:INRIA2",
        "wt": "xml-tei",
        "rows": "5000",
        "sort": "docid asc",
        "fq": "submittedDateY_i:[2013 TO 2024]",
    }
    last_cursor = ''
    current_cursor = '*'

    while current_cursor != last_cursor:
        print('Querying HAL...')
        last_cursor = current_cursor
        params['cursorMark'] = last_cursor
        request = requests.get(url, params=params)

        soup = BeautifulSoup(request.text, features="xml")
        current_cursor = soup.find('TEI')['next']

        print('Structures')
        structures = soup.find('back').find('listOrg', attrs={'type': 'structures'})
        if structures is not None:
            for structure in structures.findAll('org'):
                struct_id = structure['xml:id']
                if struct_id not in STRUCT_OLD and struct_id not in STRUCT_ACTIVE:
                    typ = structure['type'].title()

                    label = struct_id
                    names = structure.findAll('orgName')
                    for i, name in enumerate(names):
                        if i == 0 or name['type'] == 'acronym':
                            label = name.text
                        property_string(g, struct_id, 'name', name.text)

                    CLASSES.add(typ)
                    g.add((iri(g, typ), RDFS.subClassOf, iri(g, 'Structure')))
                    class_member(g, struct_id, typ, label)

                    address = structure.find('address')
                    if address is not None:
                        addr_line = address.find('addrLine')
                        if addr_line is not None:
                            property_string(g, struct_id, 'address', addr_line.text)
                        addr_country = address.find('country')
                        if addr_country is not None:
                            property_string(g, struct_id, 'addressCountry', addr_country['key'])

                    relations = structure.find('listRelation')
                    if relations is not None:
                        for relation in relations.findAll('relation'):
                            rel = relation['active'].strip('#')
                            rel_type = relation['type']
                            property_node(g, struct_id, rel_type + "Relation", rel)

                    status = structure['status']
                    property_string(g, struct_id, 'status', status)
                    if status == 'OLD':
                        STRUCT_OLD.add(struct_id)
                    else:
                        STRUCT_ACTIVE.add(struct_id)

                    date_start = structure.find('date', type='start')
                    if date_start is not None:
                        date_start = date_start.text
                        property_date(g, struct_id, 'dateStartStruct', date_start)

                    date_end = structure.find('date', type='end')
                    if date_end is not None:
                        date_end = date_end.text
                        property_date(g, struct_id, 'dateEndStruct', date_end)

                    STRUCT_DATES[struct_id] = (date_start, date_end)

        print('Projects')
        projects = soup.find('back').find('listOrg', attrs={'type': 'projects'})
        if projects is not None:
            for project in projects.findAll('org'):
                proj_id = project['xml:id']
                if proj_id not in projects:
                    label = proj_id
                    names = project.findAll('orgName')
                    for i, name in enumerate(names):
                        if i == 0 or name['type'] == 'acronym':
                            label = name.text
                        property_string(g, proj_id, 'name', name.text)

                    typ = project['type'].title()
                    CLASSES.add(typ)
                    g.add((iri(g, typ), RDFS.subClassOf, iri(g, 'Project')))
                    class_member(g, proj_id, typ, label)
                    property_string(g, proj_id, 'status', project['status'])

                    start_date = project.find('date', type='start')
                    if start_date is not None:
                        property_date(g, proj_id, 'startDate', start_date.text)

                    end_date = project.find('date', type='end')
                    if end_date is not None:
                        property_date(g, proj_id, 'endDate', end_date.text)

                    for name_id in project.findAll('idno'):
                        prop = 'id' + name_id['type'].title()
                        property_string(g, proj_id, prop, name_id.text)

                    PROJECTS.add(proj_id)

        print('Papers')
        papers = soup.find('listBibl')
        if papers is not None:
            for paper in papers.findAll('biblFull'):
                pub = paper.find('publicationStmt')
                paper_id = pub.find('idno', type='halId').text
                paper_uri = URIRef(pub.find('idno', type='halUri').text)
                label = Literal(paper_id, datatype=XSD.string)
                # g.add((paper_uri, RDF.type, iri(g, "Paper")))

                edition = paper.find('editionStmt').find('edition', type='current')
                date_submit = edition.find('date', type='whenSubmitted').text
                property_date(g, paper_uri, 'dateSubmitted', date_submit)
                paper_publication = date_submit
                date_prod = edition.find('date', type='whenProduced')
                if date_prod is not None:
                    property_date(g, paper_uri, 'dateProduced', date_prod.text)
                    paper_publication = date_prod.text

                for abstract in paper.findAll('abstract'):
                    abstract_s = abstract.get_text()
                    try:
                        g.add((paper_uri, iri(g, 'abstract_s'), Literal(abstract_s, lang=abstract['xml:lang'])))
                    except ValueError:
                        property_string(g, paper_uri, 'abstract_s', abstract_s)

                for note in paper.find('notesStmt').findAll('note'):
                    property_string(g, paper_uri, 'note' + note['type'].title(), note.text)

                title = paper.find('titleStmt')
                for i, t in enumerate(title.findAll('title')):
                    if i == 0:
                        label = Literal(t.text, lang=t['xml:lang'])
                    g.add((paper_uri, iri(g, 'title'), Literal(t.text, lang=t['xml:lang'])))
                g.add((paper_uri, RDFS.label, label))

                for funder in title.findAll('funder'):
                    if funder.get('ref', None) is not None:
                        property_node(g, paper_uri, 'funder', funder['ref'].strip('#'))
                    else:
                        property_string(g, paper_uri, 'funder', funder.text)

                for author in title.findAll('author'):
                    auth_id = 'pers_' + author.find('idno', type='halauthorid').text
                    if auth_id not in PEOPLE:
                        forename = author.find('forename', type='first').text
                        surname = author.find('surname').text
                        fullname = forename + ' ' + surname
                        class_member(g, auth_id, "Person", fullname)
                        property_string(g, auth_id, 'forename', forename)
                        property_string(g, auth_id, 'surname', surname)
                        property_string(g, auth_id, 'fullname', fullname)

                    for affiliation in author.findAll('affiliation'):
                        aff = affiliation['ref'].strip('#')
                        aff_start, aff_end = STRUCT_DATES[aff]
                        aff_id = 'aff_' + auth_id + '_' + aff
                        property_timed(g, auth_id, 'affiliation', aff, aff_id, aff_start, aff_end)
                        # if aff in STRUCT_OLD:
                        #     property_node(g, auth_id, "old_affiliation", aff)
                        # else:
                        #     property_node(g, auth_id, "current_affiliation", aff)
                    property_node(g, paper_uri, 'author', auth_id)

                doi = paper.find('idno', type='doi')
                if doi is not None:
                    property_string(g, paper_uri, 'doi', doi.text)

                monogr = paper.find('monogr')
                if monogr is not None:
                    editor = monogr.find('editor')
                    if editor is not None:
                        editor_id = 'confEditor_' + snake_case(editor.text)
                        class_member(g, editor_id, 'ConfEditor', editor.text)
                        property_node(g, paper_uri, "confEditor", editor_id)
                    for meeting in monogr.findAll('meeting'):

                        meet_title = meeting.find('title')
                        if meet_title is not None:
                            meet_id = snake_case(meet_title.text)

                            meet_start = meeting.find('date', type='start')
                            if meet_start is not None:
                                paper_publication = meet_start.text
                                property_date(g, meet_id, 'startDate', meet_start.text)

                                if not any(char.isdigit() for char in meet_id):
                                    meet_id = meet_id + '_' + meet_start.text[:4]

                            class_member(g, meet_id, "ConferenceEvent", meet_title.text)
                            property_node(g, paper_uri, 'conference', meet_id)

                            meet_end = meeting.find('date', type='end')
                            if meet_end is not None:
                                property_date(g, meet_id, 'endDate', meet_end.text)
                            city_s = meeting.find('settlement')
                            if city_s is not None:
                                property_string(g, meet_id, 'city_s', city_s.text)
                            country_s = meeting.find('country')
                            if country_s is not None:
                                property_string(g, meet_id, 'country_s', country_s['key'])
                            if editor is not None:
                                property_node(g, meet_id, 'editor', editor_id)
                        else:
                            # print("No conf title : " + paper_uri)
                            pass

                profile = paper.find('profileDesc')
                for language in profile.findAll('language'):
                    lang_id = 'language_' + language['ident']
                    class_member(g, lang_id, "Language", language.text)
                    property_node(g, paper_uri, "language", lang_id)

                keywords = profile.find('keywords')
                if keywords is not None:
                    for keyword in keywords.findAll('term'):
                        property_string(g, paper_uri, "keyword_s", keyword.text)

                paper_typo = profile.find('classCode', scheme='halTypology')
                if paper_typo is not None:
                    typo = pascal_case(paper_typo.text)
                    CLASSES.add(typo)
                    g.add((iri(g, typo), RDFS.subClassOf, iri(g, 'Paper')))
                    g.add((paper_uri, RDF.type, iri(g, typo)))

                for keyword in profile.findAll('classCode'):
                    if keyword['scheme'] == 'halTypology':
                        typo = pascal_case(paper_typo.text)
                        CLASSES.add(typo)
                        g.add((iri(g, typo), RDFS.subClassOf, iri(g, 'Paper')))
                        g.add((paper_uri, RDF.type, iri(g, typo)))
                    elif keyword['scheme'] in ['halOldTypology', 'halTreeTypology']:
                        continue  # ignored types
                    else:
                        cls = keyword['scheme'].title() + "Keyword"
                        CLASSES.add(cls)
                        g.add((iri(g, cls), RDFS.subClassOf, iri(g, 'Keyword')))
                        kw_split = keyword.text.split('/')
                        if len(kw_split) > 1:
                            prev_kw = set()
                            for i, kw in enumerate(kw_split):
                                if keyword['scheme'] == 'halDomain':
                                    s = re.search(r'\[(.*?)]', kw)
                                    if s is not None:
                                        kw_uri = keyword['scheme'] + "Keyword_" + s.group(1)
                                    else:
                                        kw_uri = keyword['scheme'] + "Keyword_" + snake_case(kw)
                                else:
                                    this_kw_split = re.split(r'[:\-]+', kw, 1)
                                    kw_uri = keyword['scheme'] + 'Keyword_' + snake_case(this_kw_split[0].strip('. '))
                                kw_txt = kw.strip()
                                class_member(g, kw_uri, cls, kw_txt)
                                subcls = cls + 'Level' + str(i)
                                CLASSES.add(subcls)
                                g.add((iri(g, subcls), RDFS.subClassOf, iri(g, cls)))
                                g.add((iri(g, kw_uri), RDF.type, iri(g, subcls)))
                                if i > 0:
                                    for prev in prev_kw:
                                        property_node(g, kw_uri, SKOS.broader, prev)
                                    g.add((iri(g, cls + 'Level' + str(i - 1)), RDFS.subClassOf, iri(g, subcls)))
                                if i == len(kw_split) - 1:
                                    property_node(g, paper_uri, 'keyword', kw_uri)
                                prev_kw.add(kw_uri)
                        else:
                            if keyword['scheme'] == 'halDomain':
                                s = re.search(r'\[(.*?)]', keyword.text)
                                if s is not None:
                                    kw_uri = keyword['scheme'] + "Keyword_" + s.group(1)
                                else:
                                    kw_uri = keyword['scheme'] + "Keyword_" + snake_case(keyword.text)
                            else:
                                this_kw_split = re.split(r'[:\-]+', keyword.text, 1)
                                kw_uri = keyword['scheme'] + 'Keyword_' + snake_case(this_kw_split[0].strip('. '))
                            class_member(g, kw_uri, cls, keyword.text)
                            property_node(g, paper_uri, 'keyword', kw_uri)
                        KEYWORD_TYPES.add(cls)

                property_date(g, paper_uri, 'publicationDate', paper_publication)

    print(KEYWORD_TYPES)
    classes(g, CLASSES)

    g.add((iri(g, "old_affiliation"), RDFS.subPropertyOf, iri(g, 'affiliation')))
    g.add((iri(g, "current_affiliation"), RDFS.subPropertyOf, iri(g, 'affiliation')))

    with open(output_file, 'w') as f:
        f.write(g.serialize(format='turtle'))


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get publications from HAL for a list of UR.')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_xml.ttl', help='output rdf file')
    args = arg_parser.parse_args()

    output_file = args.output_file

    main(output_file)
