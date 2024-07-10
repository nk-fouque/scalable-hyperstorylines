import argparse
import json
import os
import re
import traceback

from tqdm import tqdm

import requests
from urllib.parse import quote_plus
from rdflib import Graph, Literal, RDF, RDFS, URIRef, XSD

from inria_to_rdf import prefixes, iri

USERNAME = "nkfouque"
MEMORY = set()
MEMORY_NAME_KEY = dict()
MEMORY_COUNTRY = dict()

FIX_CITIES = {
    "GREGYNOG": "tregynon",
    "Deakin University, Melbourne, VIC, Australia": "Melbourne",
    "Lemessos": "Lemesos",
    "Kaoshiung": "Kaohsiung",
    "Bhubanesvar": "Bhubaneswar",
    "Cagliary": "Cagliari",
    "Clermont ferrant": "Clermont-Ferrand",
    "Buenos Aeres": "Buenos Aires",
    "Institut Henri Poincaré, Paris": "Paris",
    "Morocco": "Fes",
    "Deft": "Delft",
    "Brasilia": "Brasília federal district",
    "Brasília": "Brasília federal district",
    "Los Angleles": "Los Angeles",
    "Marrakesh": "Marrakesh city",
    "Moutain View": "Mountain View, California",
    "Cyprus": "Larnaca",
    "Ruhr Metropolis": "Essen",
    "Nancy / La Bresse": "Nancy",
    "Nanjing and Tai'an": "Nanjing",
    "Chauvigny (Brest)": "Brest",
    "Compiègne/Paris": "Compiègne",
    "Thesaloniki": "Thessaloniki",
    "Cap Hornu": "Saint-Valery-sur-Somme",
    "Castellamare di Stabi": "Castellamare di Stabia",
    "Banff International Research Station, Banff": "Banff",
    "Saskatook": "Saskatoon",
    "Genoa (virtual)": "Genoa (virtual)",
    "Tempere": "Tampere",
    "Saint Médard d’Excideuil": "Saint-Médard-d'Excideuil",
    "Toronto Virtual": "Toronto",
    "Whashinton": "Washington",
    "Basque Coast, Bayonne": "Bayonne",
    "Stansbroug": "Strasbourg",
    "Curaçao": "Willemstad",
    "R Ladies Gaborone and PyData Botswana": "Gaborone",
    "Hybrid: Seattle, Washington + Online": "Seattle Washington",
    "Lisbo": "Lisboa",
    "Honololu, Hawaii": "Honolulu",
    "Engineering School, Montevideo": "Montevideo",
    "Talinn": "Tallinn",
    "Marseille (CIRM, Centre International de Rencontres Mathématiques)": "Marseille",
    "Carthagena de India": "Cartagena",
    "Cartagenas de Indias": "Cartagena",
    "ENSTA ParisTech": "Paris",
    "Institut du Cerveau, Paris": "Paris",
    "Thessalokini": "Thessaloniki",
    "L'Escandille": "Autrans",
    "Chicago & Virtual": "Chicago",
    "Valence, EJCP 2023": "Valence",
    "Marrackech": "Marrakesh City",
    "Demokritos - Athènes": "Athens",
    "Bol, Brač": "Bol",
    "Helsiinki": "Helsinki",
    "Honololu": "Honolulu",
    "Naumur": "Namur",
    "Kuala Lampur": "Kuala Lumpur",
    "ENS Paris-Saclay": "Saclay",
    "New Orelans": "New Orleans",
    "Coppenhagen": "Copenhagen",
    "Berleley/Oakland, California": "Berkeley",
    "Lac Beaufort, Québec City": "Québec City",
    "Biopolis": "Singapore",
    "Syndey, Katoomba": "Sydney",
    "Held in conjunction with the ACM Conference on Human Factors in Computing Systems (CHI), Vancouver,": "Vancouver",
    "Mauii": "Kahului",
    "Mauii, Hawaii": "Kahului",
    "New Castle upon Tyne": "Newcastle upon Tyne",
    "Washigton": "Washington",
    "Rocquebrune Cap-Martin": "Roquebrune-Cap-Martin",
    "Warwik": "Warwick",
    "Yassmine Hammamet": "Hammamet",
    "Gérarmer": "Gérardmer",
    "Syndey": "Sydney",
    "Vienna Summer Logic 2014": "Vienna",
    "Belo Honrizonte": "Belo Horizonte",
    "Honk Kong / Hybrid": "Hong Kong",
    "ENSTA Paris": "Paris",
    "Tampla, FL": "Tampa",
}


def geo_api_search(query, country=None):
    if country is None or country == 'und':
        query_country = ""
    else:
        query_country = "&countryBias=" + quote_plus(country)
    city = re.split(r'[(/\[]+', FIX_CITIES.get(query, query))[0]
    url = f"http://api.geonames.org/search?q={quote_plus(city)}{query_country}&maxRows=1&type=rdf&username={USERNAME}"
    response = requests.get(url)
    return response.text


def geoProperty(g, doc, city, country):
    sub_g = Graph()
    key = city + '_' + str(country)

    if key not in MEMORY_NAME_KEY:
        res_rdf = geo_api_search(city, country)
        sub_g.parse(data=res_rdf, format="xml")
        res_dict = json.loads(sub_g.serialize(format="json-ld"))

        try:
            res_dict = res_dict[0]
            city_uri = res_dict["@id"]
            city_name = res_dict["http://www.geonames.org/ontology#name"][0]["@value"]
            country_uri = res_dict["http://www.geonames.org/ontology#parentCountry"][0]["@id"]

            g.add((URIRef(city_uri), RDFS.label, Literal(city_name)))
            g.add((URIRef(country_uri), RDFS.label, Literal(country)))

            MEMORY_NAME_KEY[key] = city_uri
            MEMORY_COUNTRY[key] = country_uri
        except Exception as e:
            print(doc, city, country)
            if "the hourly limit" not in res_rdf and len(res_dict) > 0:
                print(type(e), e)
                print(res_rdf)
                print(res_dict)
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
                print(city_uri)
            else:
                print(city_about.text)
                exit(1)

        country_about = requests.get(country_uri + 'about.rdf')
        try:
            g.parse(data=country_about.text, format="xml")
        except:
            if "the hourly limit" in country_about.text:
                print(country_uri)
            else:
                print(country_about.text)
                exit(1)
        MEMORY.add(city_uri)

    g.add((URIRef(doc), iri(g, 'city_gn'), URIRef(city_uri)))


def handle_geo(g_in, g_out):
    q = f"""SELECT DISTINCT ?s ?city ?country WHERE {{ 
    ?s {'<' + iri(g_in, 'city_s') + '>'} ?city. 
    OPTIONAL {{?s {'<' + iri(g_in, 'country_s') + '>'} ?country.}} 
    }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        city = binding['city']['value']
        if 'country' in binding:
            country = binding['country']['value']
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
        # break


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
        print("Reloading RDF...")
        g_out.parse(output_file, format="turtle")
        print("Reloading MEMORY...")
        reload_memory(g_out, memory_file)
    else:
        prefixes(g_out)

    handle_geo(g, g_out)

    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")
    with open(memory_file, 'w') as f:
        json.dump({'city': MEMORY_NAME_KEY, 'country': MEMORY_COUNTRY}, f)
    print(len(MEMORY), MEMORY)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_expand_geo.ttl', help='output rdf file')
    arg_parser.add_argument('-mem', dest='memory_file', default='memory.json',
                            help='output memory file to resume from previous runtime')
    args = arg_parser.parse_args()
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")

    input_file = args.input_file
    output_file = args.output_file
    memory_file = args.memory_file

    main(input_file, output_file, memory_file)
