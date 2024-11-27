import argparse
import json
import re

import jellyfish
import requests
from bs4 import BeautifulSoup, Doctype
from rdflib import Graph, URIRef, Literal, XSD, RDFS, OWL, SKOS, RDF
from tqdm import tqdm

from hal_xml_to_rdf import prefixes, iri, class_member, snake_case, property_node, property_string


def radar_team_url(year=2023, team=None):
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

    kw_id = 'inriaTeamKeyword_' + '_'.join(kw_levels_split)
    property_node(g_out, team_uri, 'teamKeyword', kw_id)
    if kw_id not in keywords:
        subcls = 'InriaTeamKeywordLevel' + str(len(kw_levels_split))
        class_member(g_out, kw_id, subcls, kw_label)
        g_out.add((iri(g_out, subcls), RDFS.subClassOf, iri(g_out, 'InriaTeamKeyword')))
        for i in range(len(kw_levels_split) + 1):
            level = 'inriaTeamKeyword_' + '_'.join(kw_levels_split[:i])
            if i > 1:
                prev_level = 'inriaTeamKeyword_' + '_'.join(kw_levels_split[:i - 1])
                property_node(g_out, level, SKOS.broader, prev_level)

                g_out.add((iri(g_out, level), RDF.type, iri(g_out, 'InriaTeamKeywordLevel' + str(i - 1))))
                g_out.add(
                    (iri(g_out, 'InriaTeamKeywordLevel' + str(i - 1)), RDFS.subClassOf, iri(g_out, 'InriaTeamKeyword')))

        keywords.add(kw_id)


def handle_team_info(g_in, g_out):
    print("Teams RADAR...")

    q = f"""SELECT DISTINCT ?team ?teamLabel ?end WHERE {{ 
        ?team a <http://hyperstorylines.com/hal/rdf#Researchteam>.
        ?team rdfs:label ?teamLabel.
        OPTIONAL {{ ?team <http://hyperstorylines.com/hal/rdf#dateEndStruct> ?end }}
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        team_uri = URIRef(binding['team']['value'])
        team_label = binding['teamLabel']['value']
        if 'end' in binding:
            end_year = int(binding['end']['value'][:4])
        else:
            end_year = 2023

        radar_url = radar_team_url(end_year, team_label)
        team_page = requests.get(radar_url)
        soup = BeautifulSoup(team_page.text, 'xml')
        doctype = [item for item in soup.contents if isinstance(item, Doctype)]
        if 'html' in doctype:
            continue

        theme = soup.find('theme-de-recherche')
        if theme is not None:
            property_string(g_out, team_uri, 'themeInria', theme.text)
        domaine = soup.find('domaine-de-recherche')
        if domaine is not None:
            property_string(g_out, team_uri, 'domaineInria', domaine.text)

        keywords = set()
        if soup.find('keywordsSdN') is not None:
            for kw in soup.find('keywordsSdN').findAll('term'):
                keyword_split(g_out, kw.text, team_uri, keywords)

        if soup.find('keywordsSecteurs') is not None:
            for kw in soup.find('keywordsSecteurs').findAll('term'):
                keyword_split(g_out, kw.text, team_uri, keywords)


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


def handle_doc_keywords(g_in, g_out):
    print("Keywords...")
    keyword_dictionary = dict()
    threshold = 0.95
    q = f"""SELECT DISTINCT ?kw ?kwLabel (count(?s) AS ?c) WHERE {{ 
        ?kw a/rdfs:subClassOf* <http://hyperstorylines.com/hal/rdf#Keyword>.
        ?kw rdfs:label ?kwLabel.
        ?s ?p ?kw.
        }} GROUP BY ?kw ORDER BY DESC(?c)"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        keyword = binding['kwLabel']['value']
        keyword_uri = binding['kw']['value']

        for kw_key in keyword_dictionary:
            other_kw = keyword_dictionary[kw_key]
            similarity = jellyfish.jaro_similarity(str.lower(keyword), str.lower(other_kw))
            if similarity > threshold:
                property_node(g_out, URIRef(keyword_uri), OWL.sameAs, URIRef(kw_key))
                property_node(g_out, URIRef(kw_key), OWL.sameAs, URIRef(keyword_uri))

        keyword_dictionary[keyword_uri] = keyword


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

    handle_conference_title(g, g_out)
    # handle_doc_keywords(g, g_out)
    handle_team_info(g, g_out)

    g_inf = Graph()
    prefixes(g_inf)

    export_inference(g, g_inf)
    export_inference(g_out, g_inf)

    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))

    with open(output_inference, 'w') as f:
        f.write(g_inf.serialize(format='turtle'))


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
