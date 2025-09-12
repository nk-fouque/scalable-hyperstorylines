import argparse
import json
import re
import unicodedata
from datetime import datetime
from urllib.parse import quote_plus
from tqdm import tqdm
import names as random_names

import requests
from bs4 import BeautifulSoup
from rdflib import Graph, Literal, RDF, RDFS, URIRef, SKOS, OWL
from rdflib.namespace import Namespace, NamespaceManager, XSD
from rdflib.term import Identifier
from rdflib.util import from_n3

PREFIXES = {
    '': 'http://hyperstorylines.com/hal/rdf#',
    'hal': 'https://hal.science/',
    'hsl': 'http://hyperstorylines.com/func/rdf#',
    'skos': 'http://www.w3.org/2004/02/skos/core#',
    'owl': 'http://www.w3.org/2002/07/owl#',
}

ANONYMIZE = False

ANONYMOUS_CODES = [
    'ALFA', 'NOVEMBER', 'BRAVO', 'OSCAR', 'CHARLIE', 'PAPA', 'DELTA', 'QUEBEC', 'ECHO', 'ROMEO', 'FOXTROT', 'SIERRA',
    'GOLF', 'TANGO', 'HOTEL', 'UNIFORM', 'INDIA', 'VICTOR', 'JULIETT', 'WHISKEY', 'KILO', 'XRAY', 'LIMA', 'YANKEE',
    'MIKE', 'ZULU', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
]


def anonymous_team(idx):
    max = len(ANONYMOUS_CODES)
    return ANONYMOUS_CODES[idx % max] + '_' + random_names.get_last_name().upper()


def iri(g, id, prefix=':'):
    if isinstance(id, Identifier):
        return id
    else:
        return URIRef(from_n3(prefix + quote_plus(id), nsm=g.namespace_manager))


def prefixes(g):
    namespace_manager = NamespaceManager(g, 'core')
    for p in PREFIXES:
        namespace_manager.bind(p, Namespace(PREFIXES[p]), override=False)
    g.namespace_manager = namespace_manager


def classes(g, classes):
    for cls in classes:
        g.add((iri(g, cls), RDF.type, RDFS.Class))
        g.add((iri(g, cls), RDFS.label, Literal(cls)))


def class_member(g, member, class_name, label=None):
    if label is None:
        label = member
    property_node(g, member, RDF.type, class_name)
    if label != '':
        property_string(g, member, RDFS.label, label.strip())


def property_string(g, s, p, o):
    property_node(g, s, p, Literal(o.strip()))


def property_date(g, s, p, o):
    o = fix_date(o)
    if len(o) == 0:
        return
    else:
        property_node(g, s, p, Literal(o, datatype=XSD.date))


def property_node(g, s, p, o):
    if (s == ''): return
    g.add((iri(g, s), iri(g, p), iri(g, o)))
    if isinstance(p, str):
        g.add((iri(g, p), RDFS.label, Literal(p)))


def property_timed(g, subject, predicate, obj, statement_id, start=None, end=None):
    property_node(g, statement_id, RDF.type, RDF.Statement)
    property_node(g, statement_id, RDF.subject, subject)
    property_node(g, statement_id, RDF.predicate, predicate)
    property_node(g, statement_id, RDF.object, obj)
    if start is not None:
        property_date(g, statement_id, iri(g, 'propertyStart', 'hsl:'), start)
    if end is not None:
        property_date(g, statement_id, iri(g, 'propertyEnd', 'hsl:'), end)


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
                      s.replace('-', ' ').strip())).split()).lower()


def pascal_case(s):
    name = snake_case(s)
    return ''.join(word.title() for word in name.split('_'))


def main(output_file):
    g = Graph()
    prefixes(g)
    CLASSES = {"Paper", "Person", 'Publisher', 'ConferenceEvent', 'Language', 'Keyword', 'Conference', 'Journal'}

    PEOPLE_LONGEST_NAME = dict()
    PUBLISHERS_LONGEST_NAME = dict()
    MEET_LONGEST_NAME = dict()
    STRUCT_DATES = dict()
    PROJECTS = set()

    IDPROPERTIES = set()
    IDPROPERTIES.update(['revconf_siid', 'scimago_id', 'issn', 'aliasHalId', 'halId'])
    FULL_TEXT_PROPERTIES = {'title', 'abstract', 'label'}

    print('Parsing Revconf Publishers...')
    PUBLISHERS = set()
    PUBLISHERS_MATCH = dict()
    with open('raw_data/publishers_revconf_20250403.json') as f:
        revconf_pubs = json.load(f)
    for pub in revconf_pubs:
        pub_id = 'publisher_' + str(pub['id'])
        PUBLISHERS.add(pub_id)
        title = pub['long_name']
        PUBLISHERS_MATCH[title.strip().lower()] = pub_id
        class_member(g, pub_id, 'Publisher', title)

        if pub['acronym'] is not None:
            property_string(g, pub_id, SKOS.altLabel, pub['acronym'])
        if pub['publisher_type'] is not None:
            property_string(g, pub_id, 'publisherType', pub['publisher_type'])
        if pub['oa_policy'] is not None:
            property_string(g, pub_id, 'openAccessPolicy', pub['oa_policy'])

    JOURNALS = set()
    JOURNALS_IDS_DISAMBIGUATION = dict()

    url = "https://api.archives-ouvertes.fr/ref/journal/"
    params = {
        "wt": "json",
        "rows": "1000",
        "sort": "docid asc",
        "fl": "*",
    }
    last_cursor = ''
    current_cursor = '*'

    print('Querying HAL Journals...')
    with tqdm() as pbar:
        while current_cursor != last_cursor:
            last_cursor = current_cursor
            params['cursorMark'] = last_cursor
            request = requests.get(url, params=params)

            result = json.loads(request.text)
            current_cursor = result['nextCursorMark']
            pbar.total = result['response']['numFound']
            pbar.update(len(result['response']['docs']))
            pbar.refresh()

            for journal in result['response']['docs']:
                journal_hal_id = journal['docid']
                journal_id = 'journal_' + journal_hal_id
                JOURNALS.add(journal_id)
                journal_title = journal['title_s']
                class_member(g, journal_id, 'Journal', journal_title)
                property_string(g, journal_id, 'halId', journal_hal_id)

                for alias_id in journal.get('aliasDocid_i', []):
                    JOURNALS_IDS_DISAMBIGUATION[alias_id] = journal_hal_id
                    property_string(g, journal_id, 'aliasHalId', str(alias_id))

                publisher_name = journal.get('publisher_s')
                if publisher_name is not None:
                    pub_id = PUBLISHERS_MATCH.get(publisher_name.strip().lower())
                    if pub_id is not None:
                        property_node(g, journal_id, 'publisher', pub_id)
                    else:
                        pass
                        # print('Unmatched Publisher : ', publisher_name)

                abbr = journal.get('titleAbbr_s')
                if abbr is not None:
                    property_string(g, journal_id, SKOS.altLabel, abbr)

                valid = journal.get('valid_s')
                if valid is not None:
                    property_string(g, journal_id, 'valid', valid)

                journal_url = journal.get('url_s')
                if journal_url is not None:
                    property_string(g, journal_id, 'url', journal_url)

                issn = journal.get('issn_s')
                if issn is not None:
                    property_string(g, journal_id, 'issn', issn)

    print('Parsing Revconf Journals...')
    JOURNALS_MATCH = dict()
    with open('raw_data/valid_journals_revconf_20250403.json') as f:
        revconf_journal = json.load(f)
    for journal in revconf_journal:
        journal_hal_id = journal['hal_journal_id']
        journal_revconf_siid = journal['revconf_siid']
        title = journal['title']

        if journal_hal_id is None:
            journal_id = 'journal_' + journal_revconf_siid
        else:
            attributed = False
            for amb_id in journal_hal_id:
                if amb_id in JOURNALS_IDS_DISAMBIGUATION:
                    journal_id = JOURNALS_IDS_DISAMBIGUATION[amb_id]
                    break
                else:
                    if not attributed:
                        journal_id = 'journal_' + amb_id
                    else:
                        j_id = 'journal_' + amb_id
                        if j_id in JOURNALS:
                            property_node(g, j_id, OWL.sameAs, journal_id)

                if journal_id in JOURNALS:
                    attributed = True

            for amb_id in journal_hal_id:
                JOURNALS_IDS_DISAMBIGUATION[amb_id] = journal_id
        JOURNALS.add(journal_id)
        class_member(g, journal_id, 'Journal', title)
        if journal['acronym'] is not None:
            property_string(g, journal_id, SKOS.altLabel, journal['acronym'])

        if journal['scimago_id'] is not None:
            property_string(g, journal_id, 'scimago_id', journal['scimago_id'])
        if journal['issn'] is not None:
            for issn in journal['issn']:
                property_string(g, journal_id, 'issn_' + issn, journal['issn'][issn])

        for journal_form in journal['forms']:
            property_string(g, journal_id, SKOS.altLabel, journal_form['form_title'])
            JOURNALS_MATCH[journal_form['form_title'].strip().lower()] = journal_id

        doaj = journal['doaj']
        if isinstance(doaj, dict):
            property_timed(g, journal_id, 'doajStatus', 'Yes', journal_id + '_doaj_status', str(doaj['startYear']))
            journal_oa_dates = []
            journal_oa = dict()
            for open_access_period in journal['open_access']:
                date_start = datetime.fromisoformat(open_access_period['period_start'])
                journal_oa_dates.append(date_start.strftime('%Y-%m-%d'))
                journal_oa[date_start.strftime('%Y-%m-%d')] = open_access_period['apc']
            journal_oa_dates.sort()
            for i, date_start in enumerate(journal_oa_dates):
                if i < len(journal_oa_dates) - 1:
                    date_end = journal_oa_dates[i + 1]
                else:
                    date_end = None
                property_timed(g, journal_id, 'authorProcessingCharges', journal_oa[date_start],
                               journal_id + '_apc_' + date_start, date_start, date_end)

        doaj_removed = journal['doaj_removed']
        if len(doaj_removed) > 0:
            date_removed = None
            try:
                date_removed = datetime.strptime(doaj_removed[0]['removal_date'], '%d-%B-%Y')
            except ValueError:
                try:
                    date_removed = datetime.strptime(doaj_removed[0]['removal_date'], '%d-%b-%Y')
                except ValueError:
                    try:
                        date_removed = datetime.strptime(doaj_removed[0]['removal_date'], '%d/%m/%Y')
                    except ValueError:
                        try:
                            date_removed = datetime.strptime(doaj_removed[0]['removal_date'], 'Q1, %Y')
                        except ValueError:
                            print(journal_id)
                            print(doaj_removed[0])

            if date_removed is not None:
                property_timed(g, journal_id, 'doajStatus', 'Yes', journal_id + '_doaj_status', None,
                               date_removed.strftime('%Y-%m-%d'))
                property_timed(g, journal_id, 'doajStatus', doaj_removed[0]['reason'], journal_id + '_doaj_removed',
                               date_removed.strftime('%Y-%m-%d'))

        for pub_id in journal['publisher_ids']:
            property_node(g, journal_id, 'publisher', 'publisher_' + str(pub_id))

        if journal['vulgarization'] is not None:
            property_string(g, journal_id, 'vulgarization', journal['vulgarization'])
        if journal['audience'] is not None:
            property_string(g, journal_id, 'audience', journal['audience'])
        if journal['editorialBoard'] is not None:
            property_string(g, journal_id, 'editorialBoard', journal['editorialBoard'])

    print('Parsing Revconf Conferences...')
    CONFERENCE_MATCH = dict()
    CONFERENCE_DATES = dict()
    with open('raw_data/valid_conferences.json') as f:
        revconf = json.load(f)

    for conf in revconf:
        conf_id = 'conf_' + str(conf['id'])
        acronym = conf['acronym']
        title = conf['title']

        class_member(g, conf_id, 'Conference', title)

        if conf['revconf_siid'] is not None:
            property_string(g, conf_id, 'revconf_siid', conf['revconf_siid'])
        if conf['dblpUrl'] is not None:
            property_string(g, conf_id, 'dblpUrl', conf['dblpUrl'])
        if conf['vulgarization'] is not None:
            property_string(g, conf_id, 'vulgarization', conf['vulgarization'])
        if conf['audience'] is not None:
            property_string(g, conf_id, 'audience', conf['audience'])
        if conf['editorialBoard'] is not None:
            property_string(g, conf_id, 'editorialBoard', conf['editorialBoard'])
        if conf['acts'] is not None:
            property_string(g, conf_id, 'acts', conf['acts'])

        for pub_siid in conf['publisher_ids']:
            pub_id = 'publisher_' + str(pub_siid)
            property_node(g, conf_id, 'publisher', pub_id)

        for joint_siid in conf['joint_revconf_siids']:
            joint_id = 'conf_' + joint_siid
            property_node(g, conf_id, 'jointConference', joint_id)

        if conf['parent_revconf_siid'] is not None:
            parent_id = 'conf_' + conf['parent_revconf_siid']
            property_node(g, conf_id, 'parentConference', parent_id)

        conf_years = dict()
        for conf_form in conf['forms']:
            year = conf_form.get('form_year', 0)
            conf_form_title = conf_form['form_title']
            if year == 0 or conf_form_title == acronym:
                property_string(g, conf_id, SKOS.altLabel, conf_form_title)
                CONFERENCE_MATCH[re.sub('[^a-zA-Z0-9]', '', conf_form_title.strip().lower())] = conf_id
            else:
                if year is None or not any(char.isdigit() for char in conf_form_title):
                    year = 'unk'

                clean_title = re.sub('[^a-zA-Z0-9]', '', conf_form_title.strip().lower())
                if clean_title in CONFERENCE_MATCH:
                    conf_form_id = conf_id + '_' + str(year)
                    if CONFERENCE_MATCH[clean_title] != conf_form_id:  # If title corresponds to same event don't change
                        if CONFERENCE_MATCH[
                            clean_title] != conf_id:  # If title corresponds to greater name keep greater name
                            # Otherwise mark as ambiguous
                            CONFERENCE_MATCH[clean_title] = None
                            year = 'unk'
                    conf_form_id = conf_id + '_' + str(year)
                else:
                    conf_form_id = conf_id + '_' + str(year)
                    CONFERENCE_MATCH[clean_title] = conf_id

                property_string(g, conf_form_id, SKOS.altLabel, conf_form_title)
                if conf_form_id not in conf_years:
                    if year != 'unk':
                        property_node(g, conf_form_id, 'year', str(year))
                    conf_years[conf_form_id] = conf_form_title
                # Keep the shortest name that's not just the name of the conference group
                elif len(conf_form_title) < len(conf_years[conf_form_id]) and conf_form_title != title:
                    conf_years[conf_form_id] = conf_form_title
                if conf_form['form_country'] is not None:
                    property_string(g, conf_form_id, 'country_s', conf_form['form_country'])
                if conf_form['form_location'] is not None:
                    property_string(g, conf_form_id, 'city_s', conf_form['form_location'])
                CONFERENCE_DATES[conf_form_id] = str(year)
        for conf_form_id in conf_years:
            class_member(g, conf_form_id, 'ConferenceEvent', conf_years[conf_form_id])
            property_node(g, conf_form_id, 'conferenceGroup', conf_id)

    UNMATCHED_CONFERENCES = set()
    UNMATCHED_JOURNALS = set()
    MISMATCHED_DATES_CONFERENCES = set()

    url = "https://api.archives-ouvertes.fr/search/"
    params = {
        "q": "collCode_s:INRIA2",
        "wt": "xml-tei",
        "rows": "1000",
        "sort": "docid asc",
        "fq": "publicationDateY_i:[2013 TO 2024]",
    }
    last_cursor = ''
    current_cursor = '*'

    TEAM_COUNTER = 0
    LAB_COUNTER = 0

    with tqdm() as pbar:
        while current_cursor != last_cursor:
            print('Querying HAL...')
            print(datetime.now())
            last_cursor = current_cursor
            params['cursorMark'] = last_cursor
            request = requests.get(url, params=params)

            try:
                soup = BeautifulSoup(request.text, features="xml")
                current_cursor = soup.find('TEI')['next']

                pbar.total = int(soup.find('measure', commodity='totalSearchResults')['quantity'])
                pbar.update(int(soup.find('measure', commodity='searchResultsInDocument')['quantity']))
                pbar.refresh()
            except Exception as e:
                print(e)
                print(request.text)
                print(e)

            print('Structures')
            structures = soup.find('back').find('listOrg', attrs={'type': 'structures'})
            if structures is not None:
                for structure in structures.findAll('org'):
                    struct_id = structure['xml:id']
                    if struct_id not in STRUCT_DATES:
                        typ = structure['type'].title()

                        label = struct_id
                        names = structure.findAll('orgName')
                        for i, name in enumerate(names):
                            if i == 0 or name['type'] == 'acronym':
                                label = name.text
                        for name in names:
                            if name.text != label:
                                property_string(g, struct_id, SKOS.altLabel, name.text)

                        if typ == 'Researchteam':
                            anonymous_label = 'TEAM_' + anonymous_team(TEAM_COUNTER)
                            TEAM_COUNTER += 1
                        elif typ in ['Institution', 'Laboratory']:
                            anonymous_label = 'LAB_' + anonymous_team(LAB_COUNTER)
                            LAB_COUNTER += 1

                        CLASSES.add(typ)
                        property_node(g, typ, RDFS.subClassOf, 'Structure')
                        if ANONYMIZE:
                            class_member(g, struct_id, typ, anonymous_label)
                        else:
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

                        date_start = structure.find('date', type='start')
                        if date_start is not None:
                            date_start = date_start.text
                            property_date(g, struct_id, 'dateStartStruct', date_start)

                        date_end = structure.find('date', type='end')
                        if date_end is not None:
                            date_end = date_end.text
                            property_date(g, struct_id, 'dateEndStruct', date_end)

                        if typ == 'Researchteam':  # Handle team affiliation separately in another script
                            STRUCT_DATES[struct_id] = (None, None)
                        else:
                            STRUCT_DATES[struct_id] = (date_start, date_end)

            print('Projects')
            projects = soup.find('back').find('listOrg', attrs={'type': 'projects'})
            if projects is not None:
                for project in projects.findAll('org'):
                    proj_id = project['xml:id']
                    if proj_id not in PROJECTS:
                        label = proj_id
                        names = project.findAll('orgName')
                        for i, name in enumerate(names):
                            if i == 0 or name['type'] == 'acronym':
                                label = name.text
                        for name in names:
                            if name.text != label:
                                property_string(g, proj_id, SKOS.altLabel, name.text)

                        typ = project['type'].title()
                        CLASSES.add(typ)
                        property_node(g, typ, RDFS.subClassOf, 'Project')
                        class_member(g, proj_id, typ, label)
                        status = project.get('status')
                        if status is not None:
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

                        for desc in project.findAll('desc'):
                            property_string(g, proj_id, 'description', desc.text)

                        PROJECTS.add(proj_id)

            print('Papers')
            papers = soup.find('listBibl')
            if papers is not None:
                for paper in papers.findAll('biblFull'):
                    pub = paper.find('publicationStmt')
                    paper_id = pub.find('idno', type='halId').text
                    paper_uri = URIRef(pub.find('idno', type='halUri').text)
                    label = Literal(paper_id)

                    edition = paper.find('editionStmt').find('edition', type='current')
                    date_submit = edition.find('date', type='whenSubmitted').text
                    # property_date(g, paper_uri, 'dateSubmitted', date_submit)
                    paper_publication = date_submit
                    date_prod = edition.find('date', type='whenProduced')
                    if date_prod is not None:
                        # property_date(g, paper_uri, 'dateProduced', date_prod.text)
                        paper_publication = date_prod.text

                    for abstract in paper.findAll('abstract'):
                        abstract_s = abstract.get_text()
                        try:
                            property_node(g, paper_uri, 'abstract', Literal(abstract_s, lang=abstract['xml:lang']))
                        except ValueError:
                            property_string(g, paper_uri, 'abstract', abstract_s)

                    for note in paper.find('notesStmt').findAll('note'):
                        property_string(g, paper_uri, 'note' + note['type'].title(), note.text)

                    title = paper.find('titleStmt')
                    for i, t in enumerate(title.findAll('title')):
                        if i == 0:
                            label = Literal(t.text, lang=t['xml:lang'])
                        property_node(g, paper_uri, 'title', Literal(t.text, lang=t['xml:lang']))
                    property_node(g, paper_uri, RDFS.label, label)

                    files = edition.findAll('ref', type='file')
                    for file in files:
                        if file.get('subtype') is not None:
                            property_string(g, paper_uri, 'fileType', file['subtype'])

                    for funder in title.findAll('funder'):
                        if funder.get('ref', None) is not None:
                            property_node(g, paper_uri, 'funder', funder['ref'].strip('#'))
                        else:
                            property_string(g, paper_uri, 'funder', funder.text)

                    for author in title.findAll('author'):
                        halauthorid = author.find('idno', type='halauthorid').text
                        if halauthorid.split('-', maxsplit=1)[1] == '0':
                            auth_id = 'pers_' + halauthorid
                        else:
                            auth_id = 'pers_' + halauthorid.split('-', maxsplit=1)[1]

                        forename = author.find('forename', type='first').text
                        surname = author.find('surname').text
                        fullname = forename + ' ' + surname
                        if auth_id not in PEOPLE_LONGEST_NAME:
                            class_member(g, auth_id, "Person", '')
                            PEOPLE_LONGEST_NAME[auth_id] = fullname
                        else:  # Keep the longest form of the name as best label
                            if len(fullname) > len(PEOPLE_LONGEST_NAME[auth_id]):
                                PEOPLE_LONGEST_NAME[auth_id] = fullname
                        property_string(g, auth_id, SKOS.altLabel, fullname)

                        for idno in author.findAll('idno'):
                            id_pred = snake_case(idno['type'] + idno.get('notation', ''))
                            IDPROPERTIES.add(id_pred)
                            if not ANONYMIZE:
                                property_string(g, auth_id, id_pred, idno.text)

                        for affiliation in author.findAll('affiliation') + author.findAll('orgName'):
                            aff = affiliation['ref'].strip('#')
                            if aff == 'struct-0':
                                continue
                            aff_start, aff_end = STRUCT_DATES.get(aff, (None, None))
                            aff_id = 'aff_' + auth_id + '_' + aff
                            property_timed(g, auth_id, 'affiliation', aff, aff_id, aff_start, aff_end)
                        property_node(g, paper_uri, 'author', auth_id)

                    doi = paper.find('idno', type='doi')
                    if doi is not None:
                        property_string(g, paper_uri, 'doi', doi.text)

                    monogr = paper.find('monogr')
                    if monogr is not None:
                        journal_id = monogr.find('idno', type='halJournalId')
                        if journal_id is not None:
                            journal_uri = 'journal_' + journal_id.text
                            journal_name = monogr.find('title', level='j').text
                            if journal_uri not in JOURNALS:
                                try:
                                    journal_uri = JOURNALS_IDS_DISAMBIGUATION[journal_id.text]
                                except KeyError:
                                    try:
                                        journal_uri = JOURNALS_MATCH[journal_name.strip().lower()]
                                        print(
                                            "Missing Journal ID : " + journal_id.text + ' FOR ' + journal_name + ', found : ' + journal_uri[
                                                                                                                                8:])
                                    except KeyError:
                                        if paper_publication[:4] > '2018':
                                            UNMATCHED_JOURNALS.add(journal_id.text + '/' + journal_name)
                                        print("Unmatched Journal : " + journal_id.text + ' - ' + journal_name)
                                        class_member(g, journal_uri, "Journal", journal_name)
                                        property_node(g, paper_uri, "journal", journal_uri)

                            property_node(g, paper_uri, "journal", journal_uri)
                        else:
                            if len(monogr.findAll('meeting')) == 0:
                                publisher = monogr.find('publisher')
                                if publisher is not None:
                                    publisher_name = publisher.text.strip()
                                    if publisher_name.lower() in PUBLISHERS_MATCH:
                                        publisher_id = PUBLISHERS_MATCH[publisher_name.lower()]
                                    else:
                                        publisher_id = 'publisher_' + snake_case(publisher_name)
                                        if publisher_id not in PUBLISHERS_LONGEST_NAME:
                                            class_member(g, publisher_id, 'Publisher', '')
                                            PUBLISHERS_LONGEST_NAME[publisher_id] = publisher_name
                                        else:  # Keep the longest form of the name as best label
                                            if len(publisher_name) > len(PUBLISHERS_LONGEST_NAME[publisher_id]):
                                                PUBLISHERS_LONGEST_NAME[publisher_id] = publisher_name

                                        property_string(g, publisher_id, SKOS.altLabel, publisher_name)

                                    property_node(g, paper_uri, "publisher", publisher_id)

                        for meeting in monogr.findAll('meeting'):
                            meet_title = meeting.find('title')
                            if meet_title is not None:
                                meet_title_clean = re.sub('[^a-zA-Z0-9]', '', meet_title.text.strip().lower())
                                meet_start = meeting.find('date', type='start')
                                if CONFERENCE_MATCH.get(meet_title_clean) is not None:
                                    meet_id = CONFERENCE_MATCH[re.sub('[^a-zA-Z0-9]', '', meet_title_clean)]

                                    if meet_start is not None:
                                        meet_id = meet_id + '_' + meet_start.text[:4]
                                    else:
                                        meet_id = meet_id + '_unk'
                                else:
                                    meet_title = meet_title.text.strip()
                                    print("Unmatched conference : " + meet_title)
                                    meet_id = snake_case(meet_title)

                                    if meet_start is not None:
                                        if not any(char.isdigit() for char in meet_id):
                                            meet_id = meet_id + '_' + meet_start.text[:4]
                                        if meet_start.text[:4] > '2018':
                                            UNMATCHED_CONFERENCES.add(meet_title)

                                    if meet_id not in MEET_LONGEST_NAME:
                                        class_member(g, meet_id, "ConferenceEvent", '')
                                        MEET_LONGEST_NAME[meet_id] = meet_title
                                    else:  # Keep the longest form of the name as best label
                                        if len(meet_title) > len(MEET_LONGEST_NAME[meet_id]):
                                            MEET_LONGEST_NAME[meet_id] = meet_title
                                    property_string(g, meet_id, SKOS.altLabel, meet_title)

                                    city_s = meeting.find('settlement')
                                    if city_s is not None:
                                        property_string(g, meet_id, 'city_s', city_s.text)
                                    country_s = meeting.find('country')
                                    if country_s is not None:
                                        property_string(g, meet_id, 'country_s', country_s['key'])

                                    publisher = monogr.find('publisher')
                                    if publisher is not None:
                                        publisher_name = publisher.text.strip()
                                        if publisher_name.lower() in PUBLISHERS_MATCH:
                                            publisher_id = PUBLISHERS_MATCH[publisher_name.lower()]
                                        else:
                                            publisher_id = 'publisher_' + snake_case(publisher_name)
                                            if publisher_id not in PUBLISHERS_LONGEST_NAME:
                                                class_member(g, publisher_id, 'Publisher', '')
                                                PUBLISHERS_LONGEST_NAME[publisher_id] = publisher_name
                                            else:  # Keep the longest form of the name as best label
                                                if len(publisher_name) > len(PUBLISHERS_LONGEST_NAME[publisher_id]):
                                                    PUBLISHERS_LONGEST_NAME[publisher_id] = publisher_name

                                            property_string(g, publisher_id, SKOS.altLabel, publisher_name)

                                        property_node(g, meet_id, 'publisher', publisher_id)

                                    meet_resp = monogr.find('respStmt')
                                    if meet_resp is not None:
                                        resp_role = meet_resp.find('resp').text
                                        resp_names = meet_resp.find('name').text
                                        for resp_name in resp_names.split(','):
                                            property_string(g, meet_id, resp_role, resp_name)

                                property_node(g, paper_uri, 'conference', meet_id)

                                meet_start = meeting.find('date', type='start')
                                if meet_start is not None:
                                    paper_publication = meet_start.text
                                    property_date(g, meet_id, 'startDate', meet_start.text)
                                    if meet_id in CONFERENCE_DATES:
                                        if meet_start.text[:4] != CONFERENCE_DATES[meet_id] and CONFERENCE_DATES[
                                            meet_id] != 'unk':
                                            print("Mismatched date conf : " + meet_id + ' / ' + meet_start.text)
                                            MISMATCHED_DATES_CONFERENCES.add(
                                                meet_title.text + ' / Revconf_year : ' + CONFERENCE_DATES[
                                                    meet_id] + ' / hal_start_date : ' + meet_start.text + ' / paper_id : ' + str(
                                                    paper_uri))

                                meet_end = meeting.find('date', type='end')
                                if meet_end is not None:
                                    property_date(g, meet_id, 'endDate', meet_end.text)
                            else:
                                # print("No conf title : " + paper_uri)
                                pass

                    profile = paper.find('profileDesc')
                    for language in profile.findAll('language'):
                        lang_id = 'language_' + language['ident']
                        class_member(g, lang_id, "Language", language.text)
                        property_node(g, paper_uri, "language", lang_id)

                    series = paper.find('seriesStmt')
                    if not ANONYMIZE:
                        for stamp in series.findAll('idno', type='stamp'):
                            stamp_id = 'stamp_' + stamp['n']
                            stamp_text = stamp.text
                            class_member(g, stamp_id, "Stamp", stamp_text)
                            property_string(g, stamp_id, SKOS.altLabel, stamp['n'])
                            property_node(g, paper_uri, "stamp", stamp_id)

                    keywords = profile.find('keywords')
                    if keywords is not None:
                        for keyword in keywords.findAll('term'):
                            property_string(g, paper_uri, "keyword_s", keyword.text.replace('"', '').lower())

                    for keyword in profile.findAll('classCode'):
                        if keyword['scheme'] == 'halTypology':
                            typo = pascal_case(keyword.text)
                            CLASSES.add(typo)
                            property_node(g, typo, RDFS.subClassOf, 'Paper')
                            property_node(g, paper_uri, RDF.type, typo)
                        elif keyword['scheme'] in ['halOldTypology', 'halTreeTypology']:
                            continue  # ignored types
                        elif keyword.text[:4] == 'http':
                            continue  # ignored keywords
                        else:
                            scheme = keyword['scheme'] + "Keyword"
                            property_node(g, scheme.title(), RDF.type, SKOS.ConceptScheme)

                            if keyword['scheme'] == 'classification':
                                sub_keywords = []
                                ams = re.findall(r'(\d\d[A-Z]\d\d)', keyword.text)
                                if len(ams) > 0:
                                    scheme = 'mathematicsSubjectClassificationKeyword'
                                    for kw_id in ams:
                                        s = re.search(r'(\d\d)([A-Z])(\d\d)', kw_id)
                                        kw_1 = s.group(1)
                                        kw_2 = kw_1 + s.group(2)
                                        kw_3 = kw_2 + s.group(3)

                                        levels = [kw_1, kw_2, kw_3]
                                        sub_keywords.append(levels)
                                cpc = re.findall(r'([A-Z]\d\d[A-Z] \d+/\d+)', keyword.text)
                                if len(cpc) > 0:
                                    scheme = 'cooperativePatentClassificationKeyword'
                                    for kw_id in cpc:
                                        s = re.search(r'([A-Z])(\d\d)([A-Z]) (\d+)/(\d+)', kw_id)
                                        kw_1 = s.group(1)
                                        kw_2 = kw_1 + s.group(2)
                                        kw_3 = kw_2 + s.group(3)
                                        kw_4 = kw_3 + ' ' + s.group(4)
                                        kw_5 = kw_4 + '/' + s.group(5)

                                        levels = [kw_1, kw_2, kw_3, kw_4, kw_5]
                                        sub_keywords.append(levels)
                                pacs = re.findall(r'(\d\d\.\d\d\.[a-zA-Z\-]*)', keyword.text)
                                if len(pacs) > 0:
                                    scheme = 'physicsAndAstronomyClassificationKeyword'
                                    for kw_id in pacs:
                                        s = re.search(r'(\d\d)\.(\d\d)\.([a-zA-Z\-]*)', kw_id)
                                        kw_1 = s.group(1)
                                        kw_2 = kw_1 + '.' + s.group(2)
                                        kw_3 = kw_2 + '.' + s.group(3)

                                        levels = [kw_1, kw_2, kw_3]
                                        sub_keywords.append(levels)

                                if len(sub_keywords) == 0:
                                    other = keyword.text.split(';')
                                    if len(other) > 1:
                                        for kw_id in other:
                                            levels = kw_id.split('→')
                                            sub_keywords.append(levels)

                                if len(sub_keywords) > 0:
                                    property_node(g, scheme.title(), RDF.type, SKOS.ConceptScheme)
                                    for levels in sub_keywords:
                                        for i, kw in enumerate(levels):
                                            kw_uri = scheme + '_' + snake_case(kw)
                                            if i == 0:
                                                property_node(g, kw_uri, SKOS.topConceptOf, scheme.title())
                                                property_node(g, scheme.title(), SKOS.hasTopConcept, kw_uri)
                                            else:
                                                property_node(g, kw_uri, SKOS.broader, prev_kw)
                                            property_node(g, kw_uri, RDF.type, SKOS.Concept)
                                            property_node(g, kw_uri, SKOS.inScheme, scheme.title())
                                            property_string(g, kw_uri, RDFS.label, kw.strip('•. '))
                                            prev_kw = kw_uri
                                            if i == len(sub_keywords) - 1:
                                                property_node(g, paper_uri, 'keyword', kw_uri)
                                    continue

                            kw_split = re.split(r'/+', keyword.text)
                            prev_kw = None
                            for i, kw in enumerate(kw_split):
                                if keyword['scheme'] == 'halDomain':
                                    s = re.search(r'\[(.*?)]', kw)
                                    if s is not None:
                                        kw_uri = keyword['scheme'] + "Keyword_" + s.group(1) + snake_case(
                                            kw.split('[', maxsplit=1)[0])
                                    else:
                                        kw_uri = keyword['scheme'] + "Keyword_" + snake_case(kw)
                                else:
                                    this_kw_split = re.split(r'[:\-→]+', kw, 1)
                                    kw_uri = keyword['scheme'] + 'Keyword_' + snake_case(this_kw_split[0].strip('. '))
                                kw_txt = kw.strip('•. ')

                                property_node(g, kw_uri, RDF.type, SKOS.Concept)
                                property_node(g, kw_uri, SKOS.inScheme, scheme)
                                property_string(g, kw_uri, RDFS.label, kw_txt)
                                if prev_kw is not None:
                                    property_node(g, kw_uri, SKOS.broader, prev_kw)
                                else:
                                    property_node(g, kw_uri, SKOS.topConceptOf, scheme)
                                    property_node(g, scheme, SKOS.hasTopConcept, kw_uri)
                                prev_kw = kw_uri

                                if i == len(kw_split) - 1:
                                    property_node(g, paper_uri, 'keyword', kw_uri)

                    property_date(g, paper_uri, 'publicationDate', paper_publication)

    print('Setting labels')
    for auth_id in PEOPLE_LONGEST_NAME:
        if ANONYMIZE:
            name = random_names.get_first_name() + ' ' + random_names.get_last_name()
        else:
            name = PEOPLE_LONGEST_NAME[auth_id]
        property_string(g, auth_id, RDFS.label, name)
        g.remove((iri(g, auth_id), SKOS.altLabel, Literal(PEOPLE_LONGEST_NAME[auth_id])))
    for publisher_id in PUBLISHERS_LONGEST_NAME:
        property_string(g, publisher_id, RDFS.label, PUBLISHERS_LONGEST_NAME[publisher_id])
        g.remove((iri(g, publisher_id), SKOS.altLabel, Literal(PUBLISHERS_LONGEST_NAME[publisher_id])))
    for meet_id in MEET_LONGEST_NAME:
        property_string(g, meet_id, RDFS.label, MEET_LONGEST_NAME[meet_id])
        g.remove((iri(g, meet_id), SKOS.altLabel, Literal(MEET_LONGEST_NAME[meet_id])))

    classes(g, CLASSES)

    property_node(g, SKOS.broader, RDFS.subPropertyOf, SKOS.broaderTransitive)
    property_node(g, SKOS.broaderTransitive, RDF.type, OWL.TransitiveProperty)
    property_node(g, SKOS.narrower, RDFS.subPropertyOf, SKOS.narrowerTransitive)
    property_node(g, SKOS.narrowerTransitive, RDF.type, OWL.TransitiveProperty)

    property_node(g, 'FullTextProperty', RDF.type, RDFS.Class)
    property_node(g, 'FullTextProperty', RDFS.subClassOf, RDF.Property)
    for fulltext in FULL_TEXT_PROPERTIES:
        property_node(g, fulltext, RDF.type, 'FullTextProperty')

    for id_pred in IDPROPERTIES:
        property_node(g, id_pred, RDFS.subPropertyOf, 'id')

    property_node(g, 'issn_paper', RDFS.subClassOf, 'issn')
    property_node(g, 'issn_digital', RDFS.subClassOf, 'issn')

    print('Saving...')
    with open(output_file, 'w') as f:
        f.write(g.serialize(format='turtle'))

    print('Missing confs : ', len(UNMATCHED_CONFERENCES), ', Missing journals : ', len(UNMATCHED_JOURNALS))
    with open('missing.json', 'w') as f:
        json.dump({'confs': list(UNMATCHED_CONFERENCES), 'journals': list(UNMATCHED_JOURNALS),
                   'dates': list(MISMATCHED_DATES_CONFERENCES)}, f)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get publications from HAL for a list of UR.')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_xml_anonymous.ttl', help='output rdf file')
    args = arg_parser.parse_args()

    output_file = args.output_file

    main(output_file)
