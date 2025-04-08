import argparse
import json
import re

import jellyfish
import requests
from bs4 import BeautifulSoup, Doctype
from rdflib import Graph, URIRef, Literal, XSD, RDFS, SKOS, RDF
from tqdm import tqdm

from hal_xml_to_rdf import prefixes, iri, class_member, snake_case, property_node, property_string, property_timed


def radar_team_url(year=2024, team=None):
    if team is None:
        return 'https://radar.inria.fr/archive/{}'.format(year)
    else:
        if team.lower() == 'tao' and year < 2017:
            team = 'tau'
        else:
            team = team.lower()
    return 'https://radar.inria.fr/rapportsactivite/RA{}/{}/{}.xml'.format(year, team, team)


def keyword_split(g_out, kw, team_uri, keywords):
    kw_split = kw.split('-', maxsplit=1)
    kw_levels = kw_split[0].strip()[:-1]
    kw_levels_split = kw_levels.strip().split('.')
    kw_label = kw_split[1].strip()

    scheme = iri(g_out, 'InriaTeamKeyword')
    property_node(g_out, scheme, RDF.type, SKOS.ConceptScheme)

    kw_id = 'inriaTeamKeyword_' + '_'.join(kw_levels_split)
    property_node(g_out, team_uri, 'teamKeyword', kw_id)
    if kw_id not in keywords:
        for i in range(0, len(kw_levels_split) + 1):
            level = 'inriaTeamKeyword_' + '_'.join(kw_levels_split[:i])
            g_out.add((iri(g_out, level), RDF.type, SKOS.Concept))
            property_node(g_out, level, SKOS.inScheme, scheme)

            if i > 1:
                prev_level = 'inriaTeamKeyword_' + '_'.join(kw_levels_split[:i - 1])
                property_node(g_out, level, SKOS.broader, prev_level)
            else:
                property_node(g_out, level, SKOS.topConceptOf, scheme)

            if i == len(kw_levels_split):
                property_string(g_out, level, RDFS.label, kw_label)
        keywords.add(kw_id)


def team_affiliations(g_in, g_out, start_year, end_year, team_label, team_uri, PERSON_FIRST_HDR):
    TEAM_YEARS = dict()
    CATEGORIES = dict()

    property_start = URIRef('http://hyperstorylines.com/func/rdf#propertyStart')
    property_end = URIRef('http://hyperstorylines.com/func/rdf#propertyEnd')

    for year in range(start_year, end_year + 1):
        year_radar_url = radar_team_url(year, team_label)
        year_page = requests.get(year_radar_url)
        soup = BeautifulSoup(year_page.text, 'xml')
        doctype = [item for item in soup.contents if isinstance(item, Doctype)]
        if 'html' in doctype:
            continue

        team = soup.find('team')
        if team is None:
            print(team_uri, team_label)
            print(year_radar_url)
            continue

        TEAM_YEARS[year] = dict()

        try:
            members = team.findAll('person')
            for member in members:
                first_name = member.find('firstname').text
                last_name = member.find('lastname').text
                full_name = first_name + ' ' + last_name
                category = member.find('categoryPro')
                if category is not None:
                    category = category.text
                hdr = member.find('hdr') is not None
                moreinfo = member.find('moreinfo')
                if moreinfo is not None:
                    moreinfo = moreinfo.text

                TEAM_YEARS[year][full_name] = {
                    'fullname': full_name,
                    'category': category,
                    'hdr': hdr,
                    'moreinfo': moreinfo
                }
        except Exception as e:
            print(team_uri, team_label)
            print(year_radar_url)
            raise e

    aff_q = f"""
    SELECT DISTINCT ?stmt ?person ?name
    WHERE {{
        ?stmt rdf:object <{team_uri}>.
        ?stmt rdf:predicate <http://hyperstorylines.com/hal/rdf#affiliation>.
        ?stmt rdf:subject ?person.
        ?person rdfs:label ?name.
    }}
    """
    aff_res = json.loads(g_in.query(aff_q).serialize(format='json'))
    for aff_binding in aff_res['results']['bindings']:
        aff_uri = URIRef(aff_binding['stmt']['value'])
        person_uri = aff_binding['person']['value']
        person_name = aff_binding['name']['value']

        min_year = end_year
        max_year = start_year

        for year in range(start_year, end_year + 1):
            if year in TEAM_YEARS:
                if person_name in TEAM_YEARS[year]:
                    min_year = min(min_year, year)
                    max_year = max(max_year, year)

                    if TEAM_YEARS[year][person_name]['hdr']:
                        if person_uri not in PERSON_FIRST_HDR:
                            PERSON_FIRST_HDR[person_uri] = year
                        else:
                            PERSON_FIRST_HDR[person_uri] = min(year, PERSON_FIRST_HDR[person_uri])

                    category = TEAM_YEARS[year][person_name]['category']
                    if category is not None:
                        if person_uri not in CATEGORIES:
                            CATEGORIES[person_uri] = dict()
                        if category not in CATEGORIES[person_uri]:
                            CATEGORIES[person_uri][category] = set()
                        CATEGORIES[person_uri][category].add(year)

        if min_year > max_year:
            min_year = start_year
            max_year = end_year

        aff_start = str(min_year) + '-01-01'
        aff_end = str(max_year) + '-12-31'

        g_out.add((aff_uri, property_start, Literal(aff_start, datatype=XSD.date)))
        g_out.add((aff_uri, property_end, Literal(aff_end, datatype=XSD.date)))

    for person_uri in CATEGORIES:
        for category in CATEGORIES[person_uri]:
            while len(CATEGORIES[person_uri][category]) > 0:
                min_year = min(CATEGORIES[person_uri][category])
                max_year = min_year
                CATEGORIES[person_uri][category].remove(min_year)
                while max_year + 1 in CATEGORIES[person_uri][category]:
                    CATEGORIES[person_uri][category].remove(max_year + 1)
                    max_year += 1

                cat_stmt_id = 'cat_' + person_uri.split('#')[-1] + '_' + str(min_year) + '_' + str(
                    max_year) + '_' + snake_case(category)
                cat_stmt_uri = iri(g_out, cat_stmt_id)
                cat_start = str(min_year) + '-01-01'
                cat_end = str(max_year) + '-12-31'
                cat_id = 'cat_' + snake_case(category)
                class_member(g_out, cat_id, 'CategoryPro', category)
                property_timed(g_out, URIRef(person_uri), 'categoryPro', cat_id, cat_stmt_uri, cat_start, cat_end)


def handle_team_info(g_in, g_out):
    print("Teams RADAR...")

    TEAMS_YEARS = dict()
    PERSON_FIRST_HDR = dict()

    keywords = set()

    property_start = URIRef('http://hyperstorylines.com/func/rdf#propertyStart')
    property_end = URIRef('http://hyperstorylines.com/func/rdf#propertyEnd')

    q = f"""SELECT DISTINCT ?team ?teamLabel ?end ?start WHERE {{ 
        ?team a <http://hyperstorylines.com/hal/rdf#Researchteam>.
        ?team rdfs:label ?teamLabel.
        OPTIONAL {{ ?team <http://hyperstorylines.com/hal/rdf#dateEndStruct> ?end }}
        OPTIONAL {{ ?team <http://hyperstorylines.com/hal/rdf#dateStartStruct> ?start }}
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        team_uri = URIRef(binding['team']['value'])
        team_label = binding['teamLabel']['value']
        if 'end' in binding:
            end_year = int(binding['end']['value'][:4])
        else:
            end_year = 2023

        if 'start' in binding:
            start_year = int(binding['start']['value'][:4])
        else:
            start_year = end_year - 6
        start_year = max(start_year, 2004)

        handled = False
        end_year_query = end_year
        while end_year_query >= start_year and not handled:
            radar_url = radar_team_url(end_year_query, team_label)
            team_page = requests.get(radar_url)
            soup = BeautifulSoup(team_page.text, 'xml')
            doctype = [item for item in soup.contents if isinstance(item, Doctype)]
            if 'html' in doctype:  # Means we got a html page instead of xml (Probably 404) so the team is not in radar that year
                end_year_query -= 1
            else:
                handled = True
        if not handled:
            aff_q = f"""
            SELECT DISTINCT ?stmt
            WHERE {{
                ?stmt rdf:object <{team_uri}>.
                ?stmt rdf:predicate <http://hyperstorylines.com/hal/rdf#affiliation>.
            }}
            """
            aff_res = json.loads(g_in.query(aff_q).serialize(format='json'))
            for aff_binding in aff_res['results']['bindings']:
                aff_uri = URIRef(aff_binding['stmt']['value'])
                if 'start' in binding:
                    g_out.add((aff_uri, property_start, Literal(binding['start']['value'], datatype=XSD.date)))
                if 'end' in binding:
                    g_out.add((aff_uri, property_end, Literal(binding['end']['value'], datatype=XSD.date)))
        else:
            TEAMS_YEARS[team_uri] = dict()

            theme = soup.find('theme-de-recherche')
            if theme is not None:
                property_string(g_out, team_uri, 'themeInria', theme.text)
            domaine = soup.find('domaine-de-recherche')
            if domaine is not None:
                property_string(g_out, team_uri, 'domaineInria', domaine.text)

            if soup.find('keywordsSdN') is not None:
                for kw in soup.find('keywordsSdN').findAll('term'):
                    keyword_split(g_out, kw.text, team_uri, keywords)

            if soup.find('keywordsSecteurs') is not None:
                for kw in soup.find('keywordsSecteurs').findAll('term'):
                    keyword_split(g_out, kw.text, team_uri, keywords)

            team_affiliations(g_in, g_out, start_year, end_year, team_label, team_uri, PERSON_FIRST_HDR)

    for person in PERSON_FIRST_HDR:
        person_uri = URIRef(person)
        hdr_first_year = PERSON_FIRST_HDR[person]
        hdr_start = str(hdr_first_year) + '-01-01'

        aff_id = f'aff_{person}_hdr'

        property_timed(g_out, person_uri, 'hdr', Literal('Yes'), aff_id, hdr_start, None)


def valid_conf_title(conf_title):
    return re.sub(r'\d+s?t?n?d?r?d?t?h?i?e?è?m?e?s?[^D]', '', conf_title).strip()


def clean_conf_title(conf_title):
    if ' - ' in conf_title:
        for part in conf_title.split(' - '):
            res = clean_conf_title(part)
            if len(res) > 0:
                return res
    if ':' in conf_title:
        for part in conf_title.split(':'):
            res = clean_conf_title(part)
            if len(res) > 0:
                return res

    conf_split = re.split(r"[\s,.'’]+", conf_title)
    selected_priority = 0
    res = valid_conf_title(conf_title)
    for i, word in enumerate(conf_split):
        priority = i
        if len(word) < 2 or word in ['--', 'IEEE', 'ACM']:
            continue
        if word[0].isdigit():
            priority += 100
        if word.upper() == word:
            priority -= 100
            word = re.sub(r'\d+', '', word)
            if word.startswith('('):
                priority -= 100
                word = re.sub(r'[()]+', '', word)
        if len(word) < 2:
            continue
        if priority < selected_priority:
            res = word
            selected_priority = priority
    return res


def handle_conference_title(g_in, g_out):
    print("Conferences...")

    q = f"""SELECT DISTINCT ?conf ?confLabel ?editor WHERE {{ 
        ?conf a <http://hyperstorylines.com/hal/rdf#ConferenceEvent>.
        ?conf rdfs:label ?confLabel.
        OPTIONAL {{ ?conf <http://hyperstorylines.com/hal/rdf#confEditor> ?editor }}
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        conf_uri = binding['conf']['value']
        conf_title = binding['confLabel']['value']

        conf_title_clean = clean_conf_title(conf_title)
        conf_g_uri = 'conf_' + snake_case(conf_title_clean)

        class_member(g_out, conf_g_uri, 'Conference', conf_title_clean)
        property_node(g_out, URIRef(conf_uri), 'confGroup', conf_g_uri)
        if 'editor' in binding:
            property_node(g_out, conf_g_uri, 'confEditor', binding['editor']['value'])


def handle_conferences(g_in, g_out):
    print("Conferences...")
    CONFERENCES_MATCH = dict()
    CONFERENCES_EVENT_MATCH = dict()

    q = f"""SELECT DISTINCT ?conf ?confLabel ?editor WHERE {{ 
            ?conf a <http://hyperstorylines.com/hal/rdf#ConferenceEvent>.
            ?conf <http://hyperstorylines.com/hal/rdf#conferenceGroup> [].
            {{ ?conf rdfs:label ?confLabel. }}
            UNION
            {{ ?conf skos:altLabel ?confLabel. }}
            }}"""

    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        conf_uri = binding['conf']['value']
        conf_title = binding['confLabel']['value']
        CONFERENCES_EVENT_MATCH[conf_title] = conf_uri

    q = f"""SELECT DISTINCT ?conf ?confLabel ?editor WHERE {{ 
            ?conf a <http://hyperstorylines.com/hal/rdf#Conference>.
            {{ ?conf rdfs:label ?confLabel. }}
            UNION
            {{ ?conf skos:altLabel ?confLabel. }}
            }}"""

    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        conf_uri = binding['conf']['value']
        conf_title = binding['confLabel']['value']
        # If a name already exists in the dictionary, it means the acronym is ambiguous and shouldn't be used to connect to the conf
        if CONFERENCES_MATCH.get(conf_title.strip().lower(), '') == '':
            CONFERENCES_MATCH[conf_title] = conf_uri
        else:
            CONFERENCES_MATCH[conf_title] = None

    q = f"""SELECT DISTINCT ?conf ?confLabel ?editor WHERE {{ 
                ?conf a <http://hyperstorylines.com/hal/rdf#ConferenceEvent>.
                FILTER NOT EXISTS {{ ?conf <http://hyperstorylines.com/hal/rdf#conferenceGroup> []. }}
                {{ ?conf rdfs:label ?confLabel. }}
                UNION
                {{ ?conf skos:altLabel ?confLabel. }}
                }}"""

    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        conf_uri = binding['conf']['value']
        conf_title = binding['confLabel']['value']

        for title in CONFERENCES_MATCH:
            if re.search(r"\b" + re.escape(title) + r"\b", conf_title):
                property_node(g_out, URIRef(conf_uri), 'conferenceGroup', URIRef(CONFERENCES_MATCH[title]))
                # print("Found : ", title, ", in : ", conf_title)


def handle_doc_keywords(g_in, g_out):
    print("Keywords...")
    keyword_schemes = dict()
    keyword_dictionary = dict()
    threshold = 0.95
    q = f""" PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
    SELECT DISTINCT ?kw ?kwLabel ?scheme (count(?s) AS ?c) WHERE {{ 
    ?kw a skos:Concept.
    ?kw rdfs:label ?kwLabel.
    ?kw skos:inScheme ?scheme.
    ?s ?p ?kw.
    }} GROUP BY ?kw ORDER BY DESC(?c)"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        keyword = binding['kwLabel']['value']
        keyword_uri = binding['kw']['value']

        keyword_scheme = binding['scheme']['value']
        keyword_schemes[keyword_uri] = keyword_scheme

        keyword_text = re.split(r'[:\-]+', keyword, maxsplit=1)[-1].strip()

        # Exclude schemes that we know are codes and not words
        if keyword_scheme in ['PhysicsAndAstronomyClassificationKeyword', 'CooperativePatentClassificationKeyword',
                              'MathematicsSubjectClassificationKeyword']: continue
        # Exclude the "general" keyword level at the beginning of many sections
        if keyword_text.lower().endswith('general'): continue

        for kw_key in keyword_dictionary:
            other_kw = keyword_dictionary[kw_key]

            # if other_kw.lower() == keyword.lower():
            #     property_node(g_out, URIRef(keyword_uri), SKOS.exactMatch, URIRef(kw_key))
            #     property_node(g_out, URIRef(kw_key), SKOS.exactMatch, URIRef(keyword_uri))
            # else:
            similarity = jellyfish.jaro_similarity(str.lower(keyword), str.lower(other_kw))
            if similarity > threshold:
                property_node(g_out, URIRef(keyword_uri), SKOS.closeMatch, URIRef(kw_key))
                property_node(g_out, URIRef(kw_key), SKOS.closeMatch, URIRef(keyword_uri))

        keyword_dictionary[keyword_uri] = keyword_text


def export_inference(g_in, g_out):
    print('Inference...')

    q = f"""SELECT DISTINCT ?sub ?cls WHERE {{ 
            ?sub rdfs:subClassOf ?cls.
            }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        sub = binding['sub']['value']
        cls = binding['cls']['value']
        g_out.add((URIRef(sub), RDFS.subClassOf, URIRef(cls)))

    q = f"""SELECT DISTINCT ?sub ?prop WHERE {{ 
            ?sub rdfs:subPropertyOf ?prop.
            }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        sub = binding['sub']['value']
        prop = binding['prop']['value']
        g_out.add((URIRef(sub), RDFS.subPropertyOf, URIRef(prop)))

    # q = f"""SELECT DISTINCT ?sub ?same WHERE {{
    #         ?sub owl:sameAs ?same.
    #         }}"""
    # res = json.loads(g_in.query(q).serialize(format='json'))
    # for binding in tqdm(res['results']['bindings']):
    #     sub = binding['sub']['value']
    #     same = binding['same']['value']
    #     g_out.add((URIRef(sub), OWL.sameAs, URIRef(same)))


def main(input_file, output_file, output_inference):
    print("Loading RDF...")
    g = Graph()
    g.parse(input_file)
    print("Loaded")

    g_out = Graph()
    prefixes(g_out)

    # handle_conference_title(g, g_out)
    handle_conferences(g, g_out)
    handle_doc_keywords(g, g_out)
    handle_team_info(g, g_out)

    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))

    # g_inf = Graph()
    # prefixes(g_inf)
    #
    # export_inference(g, g_inf)
    # export_inference(g_out, g_inf)
    #
    # with open(output_inference, 'w') as f:
    #     f.write(g_inf.serialize(format='turtle'))


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get publications from HAL for a list of UR.')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal_xml.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_xml_expand.ttl',
                            help='output rdf file for new properties')
    arg_parser.add_argument('-inference', dest='schema_file', default='inria_hal_schema.ttl',
                            help='output rdf file for inference properties')
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")
    args = arg_parser.parse_args()

    input_file = args.input_file
    output_file = args.output_file
    schema_file = args.schema_file

    main(input_file, output_file, schema_file)
