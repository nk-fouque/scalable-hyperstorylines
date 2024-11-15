import argparse
import json
import os
import re
import traceback

from tqdm import tqdm
import sys
from unittest.mock import patch
from contextlib import contextmanager

import requests
from urllib.parse import quote_plus
from rdflib import Graph, Literal, RDF, RDFS, URIRef, XSD

from hal_xml_to_rdf import prefixes, iri

MEMORY = set()
MEMORY_NAME_KEY = dict()
MEMORY_COUNTRY = dict()

RATE_LIMIT = {
    'reached': False
}

IGNORE_CITIES = {
    'unknown',
    'virtual',
    'online streaming'
}

FIX_CITIES = {
    'gregynog': 'tregynon',
    'deakin university, melbourne, vic, australia': 'melbourne',
    'lemessos': 'lemesos',
    'kaoshiung': 'kaohsiung',
    'bhubanesvar': 'bhubaneswar',
    'cagliary': 'cagliari',
    'clermont ferrant': 'clermont-ferrand',
    'buenos aeres': 'buenos aires',
    'institut henri poincaré, paris': 'paris',
    'morocco': 'fes',
    'deft': 'delft',
    'brasilia': 'brasília federal district',
    'brasília': 'brasília federal district',
    'los angleles': 'los angeles',
    'marrakesh': 'marrakesh city',
    'moutain view': 'mountain view, california',
    'cyprus': 'larnaca',
    'ruhr metropolis': 'essen',
    'nancy / la bresse': 'nancy',
    "nanjing and tai'an": 'nanjing',
    'chauvigny (brest)': 'brest',
    'compiègne/paris': 'compiègne',
    'thesaloniki': 'thessaloniki',
    'cap hornu': 'saint-valery-sur-somme',
    'castellamare di stabi': 'castellamare di stabia',
    'banff international research station, banff': 'banff',
    'saskatook': 'saskatoon',
    'genoa (virtual)': 'genoa (virtual)',
    'tempere': 'tampere',
    'saint médard d’excideuil': "saint-médard-d'excideuil",
    'toronto virtual': 'toronto',
    'whashinton': 'washington',
    'basque coast, bayonne': 'bayonne',
    'stansbroug': 'strasbourg',
    'curaçao': 'willemstad',
    'r ladies gaborone and pydata botswana': 'gaborone',
    'hybrid: seattle, washington + online': 'seattle washington',
    'lisbo': 'lisboa',
    'honololu, hawaii': 'honolulu',
    'engineering school, montevideo': 'montevideo',
    'talinn': 'tallinn',
    'marseille (cirm, centre international de rencontres mathématiques)': 'marseille',
    'carthagena de india': 'cartagena',
    'cartagenas de indias': 'cartagena',
    'ensta paristech': 'paris',
    'institut du cerveau, paris': 'paris',
    'thessalokini': 'thessaloniki',
    "l'escandille": 'autrans',
    'chicago & virtual': 'chicago',
    'valence, ejcp 2023': 'valence',
    'marrackech': 'marrakesh city',
    'demokritos - athènes': 'athens',
    'bol, brač': 'bol',
    'helsiinki': 'helsinki',
    'honololu': 'honolulu',
    'naumur': 'namur',
    'kuala lampur': 'kuala lumpur',
    'ens paris-saclay': 'saclay',
    'new orelans': 'new orleans',
    'coppenhagen': 'copenhagen',
    'berleley/oakland, california': 'berkeley',
    'lac beaufort, québec city': 'québec city',
    'biopolis': 'singapore',
    'syndey, katoomba': 'sydney',
    'held in conjunction with the acm conference on human factors in computing systems (chi), vancouver,': 'vancouver',
    'mauii': 'kahului',
    'mauii, hawaii': 'kahului',
    'new castle upon tyne': 'newcastle upon tyne',
    'washigton': 'washington',
    'rocquebrune cap-martin': 'roquebrune-cap-martin',
    'warwik': 'warwick',
    'yassmine hammamet': 'hammamet',
    'gérarmer': 'gérardmer',
    'syndey': 'sydney',
    'vienna summer logic 2014': 'vienna',
    'belo honrizonte': 'belo horizonte',
    'honk kong / hybrid': 'hong kong',
    'ensta paris': 'paris',
    'tampla, fl': 'tampa',

    'strasboug': 'strasbourg',
    'madeire': 'madeira',
    'padderborn': 'paderborn',
    'varsaw': 'warsaw',
    'université de bordeaux, campus victoire': 'bordeaux',
    'clermon-ferrand': 'clermont-ferrand',
    'montr&#233;al': 'montreal',
    'perrugia': 'perugia',
    'luxembourg': 'luxembourg city',
    "villeneuse d'ascq": "villeneuve d'ascq",
    'macau sar': 'macao',
    'malta': 'valetta',
    'villeurbane': 'villeurbanne',
    'são sabastião': 'são sebastião',
    'dubrovnic': 'dubrovnik',
    'granada': 'granada spain'
}


@contextmanager
def tqdm_output(tqdm, write=sys.stderr.write):
    def wrapper(message):
        if message != '\n':
            tqdm.clear()
        write(message)
        if '\n' in message:
            tqdm.display()

    with patch('sys.stdout', sys.stderr), patch('sys.stderr.write', wrapper):
        yield tqdm


def geo_api_search(query, country=None):
    if country is None or country in ['und', 'ZZ', 'XX']:
        query_country = ""
    else:
        query_country = "&countryBias=" + quote_plus(country)
    city = re.split(r'[(/\[]+', query)[0]
    url = f"http://api.geonames.org/search?q={quote_plus(city)}{query_country}&maxRows=1&type=rdf&username={USERNAME}"
    response = requests.get(url)
    return response.text


def clean_city(city_s):
    city = re.sub(r'\(.*\)', '', city_s)
    city = re.sub(r'\[.*]', '', city)
    city = city.replace('virtuel', '')
    city = city.replace('virtual', '')
    city = city.replace('virtua', '')
    city = city.replace('conference', '')
    city = city.replace('/', '')
    return FIX_CITIES.get(city.strip(), city.strip())


def geoProperty(g, doc, city_s, country):
    city = clean_city(city_s)

    sub_g = Graph()
    key = city + '_' + str(country)

    if key not in MEMORY_NAME_KEY:
        if RATE_LIMIT['reached']:
            return
        res_rdf = geo_api_search(city, country)
        sub_g.parse(data=res_rdf, format="xml")
        res_dict = json.loads(sub_g.serialize(format="json-ld"))

        try:
            res_dict = res_dict[0]
            city_uri = res_dict["@id"]
            city_name = res_dict["http://www.geonames.org/ontology#name"][0]["@value"]
            country_uri = res_dict["http://www.geonames.org/ontology#parentCountry"][0]["@id"]

            MEMORY_NAME_KEY[key] = city_uri
            MEMORY_COUNTRY[key] = country_uri
        except Exception as e:
            if "the hourly limit" in res_rdf:
                print('Rate Limit reached. ' + doc + ' ' + city + ' ' + str(country))
                RATE_LIMIT['reached'] = True
            elif len(res_dict) > 0:
                print(doc + ' ' + city + ' ' + str(country))
                print(str(type(e)) + str(e))
                print(res_rdf)
                print(res_dict)
            else:
                print('Empty res ' + doc + ' ' + city + ' ' + str(country))
            return
    else:
        city_uri = MEMORY_NAME_KEY[key]
        country_uri = MEMORY_COUNTRY[key]

    if city_uri not in MEMORY:
        city_about = requests.get(city_uri + 'about.rdf')
        try:
            g.parse(data=city_about.text, format="xml")
        except:
            if "the hourly limit" in city_about.text:
                print('Rate Limit reached : ' + city_uri)
                RATE_LIMIT['reached'] = True
            else:
                print(city_about.text)
                exit(1)

        country_about = requests.get(country_uri + 'about.rdf')
        try:
            g.parse(data=country_about.text, format="xml")
        except:
            if "the hourly limit" in country_about.text:
                print('Rate Limit reached :', country_uri)
                RATE_LIMIT['reached'] = True
            else:
                print(country_about.text)
                exit(1)
        MEMORY.add(city_uri)

    g.add((URIRef(doc), iri(g, 'city_gn'), URIRef(city_uri)))


def handle_geo(g_in, g_out):
    q = f"""SELECT DISTINCT ?s ?city ?country WHERE {{ 
    ?s {'<' + iri(g_in, 'city_s') + '>'} ?city. 
    OPTIONAL {{
        ?s {'<' + iri(g_in, 'country_s') + '>'} ?country.
        FILTER NOT EXISTS {{
            ?s {'<' + iri(g_in, 'country_s') + '>'} ?othCount. 
            FILTER (?country != ?othCount)
            }}
        }} 
    }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        city = binding['city']['value'].lower()
        if city in IGNORE_CITIES:
            continue
        if 'country' in binding:
            country = binding['country']['value'].upper()
        else:
            country = None
        try:
            geoProperty(g_out, doc_uri, city, country)
        except Exception as e:
            print(type(e))
            print(e)
            traceback.print_exc()
            print(binding)
            break


def set_label(g):
    q = """SELECT DISTINCT ?f ?name WHERE { ?f gn:name ?name}"""
    res = json.loads(g.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        uri = binding['f']['value']
        name = binding['name']['value']
        g.add((URIRef(uri), RDFS.label, Literal(name)))


def reload_memory(graph, memory_file):
    q = f"""SELECT DISTINCT ?feature ?name WHERE {{ 
        ?feature a gn:Feature. 
        }}"""
    res = json.loads(graph.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        feature_uri = binding['feature']['value']
        MEMORY.add(feature_uri)
        with open(memory_file, 'r') as f:
            MEMORY_RELOAD = json.load(f)
            for i in MEMORY_RELOAD['city']:
                MEMORY_NAME_KEY[i] = MEMORY_RELOAD['city'][i]
            for i in MEMORY_RELOAD['country']:
                MEMORY_COUNTRY[i] = MEMORY_RELOAD['country'][i]


def main(input_file, output_file, memory_file):
    print("Loading RDF...")
    g = Graph()
    g.parse(input_file)
    print("Loaded")

    g_out = Graph()
    if os.path.isfile(memory_file):
        print("Reloading OUTPUT RDF...")
        g_out.parse(output_file, format="turtle")
        print("Reloading MEMORY...")
        reload_memory(g_out, memory_file)
    else:
        prefixes(g_out)

    handle_geo(g, g_out)

    set_label(g_out)

    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")
    with open(memory_file, 'w') as f:
        json.dump({'city': MEMORY_NAME_KEY, 'country': MEMORY_COUNTRY}, f)
    print(len(MEMORY), MEMORY)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal_xml.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_xml_expand_geo.ttl', help='output rdf file')
    arg_parser.add_argument('-mem', dest='memory_file', default='memory.json',
                            help='output memory file to resume from previous runtime')
    arg_parser.add_argument('-usr', dest='username', help='Geonames API username')
    args = arg_parser.parse_args()
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")

    input_file = args.input_file
    output_file = args.output_file
    memory_file = args.memory_file
    USERNAME = args.username

    main(input_file, output_file, memory_file)
