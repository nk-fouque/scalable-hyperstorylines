import argparse
import json
import re
import unicodedata
from datetime import datetime
from urllib.parse import quote_plus
from tqdm import tqdm
import environ

import requests
from bs4 import BeautifulSoup
from rdflib import Graph, Literal, RDF, RDFS, URIRef, SKOS, OWL
from rdflib.namespace import Namespace, NamespaceManager, XSD
from rdflib.term import Identifier
from rdflib.util import from_n3

env = environ.Env()

API_KEY = env('MOBY_API_KEY')

PREFIXES = {
    '': 'https://www.mobygames.com/',
    'hal': 'https://hal.science/',
    'hsl': 'http://hyperstorylines.com/func/rdf#',
    'skos': 'http://www.w3.org/2004/02/skos/core#',
    'owl': 'http://www.w3.org/2002/07/owl#',
}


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
    url = "https://api.mobygames.com/v2/games"
    params = {
        "api_key": API_KEY,
        "platform": 203,
        "include": "game_id,title,description,developers,genres,moby_url,moby_score,platforms,publishers,release_date,  critic_score,player_score, alternate_titles,identifiers,ratings,tech_specs, credits,.",
    }
    headers = {
        'Accept': 'application/json'
    }
    max = 10
    step = 10
    offset = 0

    with tqdm() as pbar:
        while offset < max:
            params["offset"] = str(offset)
            params["limit"] = str(step)
            request = requests.get(url, params=params, headers=headers)
            print(request.url)

            result = json.loads(request.text)
            print(result)
            for game in result['games']:
                id = game['game_id']
                title = game['title']
                moby_url = game['moby_url']
                description = game['description']
                for developer in game['developers']:
                    developer_id = developer['id']
                    developer_name = developer['name']
                    developer_url = developer['url']
                for genre in game['genres']:
                    cat_id = genre['category_id']
                    cat_name = genre['category']
                    genre_id = genre['id']
                    genre_name = genre['name']
                for platform in game['platforms']:
                    platform_id = platform['platform_id']
                    platform_name = platform['name']
                    platform_release = platform['release_date']
                for publisher in game['publishers']:
                    publisher_id = publisher['id']
                    publisher_name = publisher['name']
                    publisher_url = publisher['url']
                for developer in game['developers']:
                    developer_id = developer['id']
                    developer_name = developer['name']
                    developer_url = developer['url']

                moby_score = game['moby_score']
                critic_score = game['critic_score']
                player_score = game['player_score']

                for identifier in game['identifiers']:
                    identifier_name = identifier['identifier']
                    identifier_url = identifier['url']
                    identifier_source_name = identifier['source']['name']
                    identifier_source_id = identifier['source']['id']

                for rating in game['ratings']:
                    rating_platform = rating['platform']['id']
                    for rating_category in rating['categories']:
                        rating_category_id = rating_category['id']
                        rating_category_name = rating_category['category']
                        for rating_rating in rating_category['ratings']:
                            rating_rating_id = rating_rating['id']
                            rating_rating_name = rating_rating['name']

                for tech_spec in game['tech_specs']:
                    tech_spec_platform = tech_spec['platform']['id']
                    for tech_spec_category in tech_spec['categories']:
                        tech_spec_category_id = tech_spec_category['id']
                        tech_spec_category_name = tech_spec_category['category']
                        for tech_spec_attribute in tech_spec_category['attributes']:
                            tech_spec_attribute_id = tech_spec_attribute['id']
                            tech_spec_attribute_name = tech_spec_attribute['name']

                for alternate_title in game['alternate_titles']:
                    alternate_title_title = alternate_title['title']

                for credit in game['credits']:
                    credit_platform = credit['platform']['id']
                    for credit_group in credit['credit_groups']:
                        credit_group_name = credit_group['group_name']  # Can be None
                        for credit_section in credit_group['credits']:
                            credit_section_title = credit_section['title']  # Can be None
                            credit_section_id = credit_section['category_id']
                            for developer in credit_section['developers']:
                                developer_id = developer['id']
                                if developer_id is not None:
                                    developer_name = developer['name']
                                    developer_url = developer['internal_url']
                                    developer_role = developer['role']  # Can be None
                                else:
                                    developer_group = developer['role']

            offset += step

    pass


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get games and people data from MobyGames')
    arg_parser.add_argument('-out', dest='output_file', default='moby_games_xml.ttl', help='output rdf file')
    args = arg_parser.parse_args()

    output_file = args.output_file

    main(output_file)
