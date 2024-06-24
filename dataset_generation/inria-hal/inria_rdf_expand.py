import argparse
import json
import os
import re
import traceback

import jellyfish
from tqdm import tqdm

import requests
from urllib.parse import quote_plus
from rdflib import Graph, Literal, RDF, RDFS, URIRef, XSD

from inria_to_rdf import prefixes, iri, classMember, property, propertyNode

import pandas as pd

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


def handle_doc_keywords(g_in, g_out, keyword_property='keyword'):
    print("Manually added keywords...")
    keyword_dictionary = dict()
    threshold = 0.95
    q = f"""SELECT DISTINCT ?kw (count(distinct ?s) AS ?c) WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?kw.
        }} GROUP BY ?kw ORDER BY DESC(?c)"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        keyword = binding['kw']['value']
        keyword_clean = keyword_dictionary.get(keyword, None)
        if keyword_clean is None:
            for kw_key in keyword_dictionary:
                similarity = jellyfish.jaro_similarity(str.lower(keyword), str.lower(kw_key))
                if similarity > threshold:
                    keyword_clean = keyword_dictionary[kw_key]
                    # print(keyword, '->', keyword_clean, similarity)
                    break
        if keyword_clean is None:
            keyword_clean = keyword
        keyword_dictionary[keyword] = keyword_clean
    q = f"""SELECT DISTINCT ?s ?kw WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?kw.
        }}"""
    print(q)
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        keyword = binding['kw']['value']
        keyword_clean = keyword_dictionary.get(keyword, keyword)
        g_out.add((URIRef(doc_uri), iri(g_out, 'keywordCleaned'), Literal(keyword_clean, datatype=XSD.string)))

    print(len(keyword_dictionary))
    print(len(set(keyword_dictionary.values())))


def handle_team_keywords(g_in, g_out, keyword_property='keyword'):
    print("INRIA teams keywords...")
    keyword_dictionary = dict()
    q = f"""SELECT DISTINCT ?s ?kw WHERE {{ 
        ?s a <http://example.com/test#INRIATeam>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?kw.
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    cls = iri(g_out, 'TeamKeyword')
    g_out.add((cls, RDF.type, RDFS.Class))
    for binding in res['results']['bindings']:
        team_uri = binding['s']['value']
        keyword = binding['kw']['value']
        if keyword not in keyword_dictionary:
            kw_split = keyword.split('-', maxsplit=1)
            kw_levels = kw_split[0].strip()[:-1]
            kw_levels_split = kw_levels.strip().split('.')
            kw_label = kw_split[1].strip()

            kw_uri = iri(g_out, 'kw' + kw_levels.replace('.', '_'))

            g_out.add((kw_uri, RDF.type, cls))
            g_out.add((kw_uri, RDFS.label, Literal(kw_label, datatype=XSD.string)))
            level_acc = 'kw'
            for i, level in enumerate(kw_levels_split):
                if level != '':
                    level_acc += '_' + level
                    g_out.add((kw_uri, iri(g_out, 'keywordLevel' + str(i)), iri(g_out, level_acc)))

            keyword_dictionary[keyword] = kw_uri
        else:
            kw_uri = keyword_dictionary[keyword]

        g_out.add((URIRef(team_uri), iri(g_out, 'keywordINRIA'), kw_uri))


def handle_acm2012_keywords(g_in, g_out, keyword_property='acm2012_s'):
    print("ACM Computing Classification System 2012...")
    with open('acm2012.json', 'r') as f:
        keyword_dictionary = json.load(f)

    cls = iri(g_out, 'ACM2012Keyword')
    for keyword in keyword_dictionary:
        kw_uri = iri(g_out, keyword[8:].replace('.', '_'))
        g_out.add((kw_uri, RDF.type, cls))
        g_out.add((kw_uri, RDFS.label, Literal(keyword_dictionary[keyword], datatype=XSD.string)))
        kw_split = keyword[8:].split('.')
        level_acc = 'ACM2012'
        for i, level in enumerate(kw_split):
            if 0 < i:
                level_acc += '_' + level
                g_out.add((kw_uri, iri(g_out, 'keywordLevel' + str(i - 1)), iri(g_out, level_acc)))

    q = f"""SELECT DISTINCT ?s ?kw WHERE {{ 
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?kw.
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        doc_uri = binding['s']['value']
        keyword = binding['kw']['value']

        kw_uri = iri(g_out, keyword.replace('.', '_'))
        g_out.add((URIRef(doc_uri), iri(g_out, 'keywordACM'), kw_uri))


def handle_acm1998_keywords(g_in, g_out, keyword_property='acm_s'):
    print("ACM Computing Classification System 1998...")
    with open('acm1998.txt', 'r') as f:
        lines = f.readlines()
    level = ''
    level_i = 0
    keyword_dictionary = dict()
    for line in lines:
        if line == '\n':
            level_i = 0
            continue
        if not line.startswith(' '):
            line_split = line.split(maxsplit=1)
            level = line_split[0]
            kw_level = level
            keyword = line_split[1].strip()
        else:
            kw_level = level + '.' + str(level_i)
            keyword = line.strip()
            level_i += 1
        keyword = keyword.split('(', maxsplit=1)[0].replace('*', '')
        keyword_dictionary['ACM1998.' + kw_level] = keyword

    cls = iri(g_out, 'ACM1998Keyword')
    for keyword in keyword_dictionary:
        kw_uri = iri(g_out, keyword.replace('.', '_'))
        g_out.add((kw_uri, RDF.type, cls))
        g_out.add((kw_uri, RDFS.label, Literal(keyword_dictionary[keyword], datatype=XSD.string)))
        kw_split = keyword.split('.')
        level_acc = 'ACM1998'
        for i, level in enumerate(kw_split):
            if 0 < i:
                level_acc += '_' + level
                g_out.add((kw_uri, iri(g_out, 'keywordLevel' + str(i - 1)), iri(g_out, level_acc)))

    q = f"""SELECT DISTINCT ?s ?kw WHERE {{ 
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?kw.
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        doc_uri = binding['s']['value']
        keyword = binding['kw']['value']

        kw_uri = iri(g_out, 'ACM1998_' + keyword.replace('.', '_'))
        g_out.add((URIRef(doc_uri), iri(g_out, 'keywordACM'), kw_uri))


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


def handle_conference_title(g_in, g_out, keyword_property='conferenceTitle_s'):
    print("Conference titles...")
    conf_dictionary = dict()

    q = f"""SELECT DISTINCT ?conf (count(distinct ?s) AS ?c) WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?conf.
        }} GROUP BY ?conf ORDER BY DESC(?c)"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        conf = binding['conf']['value']
        if conf not in conf_dictionary:
            conf_title = clean_conf_title(conf)
            conf_dictionary[conf] = conf_title

    q = f"""SELECT DISTINCT ?s ?conf WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?conf.
        }}"""
    print(q)
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        conf = binding['conf']['value']
        conf_clean = conf_dictionary.get(conf, conf)
        g_out.add((URIRef(doc_uri), iri(g_out, 'conferenceTitle'), Literal(conf_clean, datatype=XSD.string)))

    print(len(conf_dictionary))
    print(len(set(conf_dictionary.values())))

def handle_publisher(g_in, g_out, keyword_property='publisher_s'):
    print("Publishers...")
    pub_dictionary = dict()

    q = f"""SELECT DISTINCT ?pub (count(distinct ?s) AS ?c) WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?pub.
        }} GROUP BY ?pub ORDER BY DESC(?c)"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        pub = binding['pub']['value']
        if pub not in pub_dictionary:
            pub_name = pub
            for key in pub_dictionary:
                if key in pub:
                    pub_name = pub_dictionary[key]
                    # print(pub, '->', pub_name)
                    break
            pub_dictionary[pub] = pub_name

    q = f"""SELECT DISTINCT ?s ?pub WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?pub.
        }}"""
    print(q)
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        pub = binding['pub']['value']
        pub_clean = pub_dictionary.get(pub, pub)
        g_out.add((URIRef(doc_uri), iri(g_out, 'publisher'), Literal(pub_clean, datatype=XSD.string)))

    print(len(pub_dictionary))
    print(len(set(pub_dictionary.values())))

def extract_abstracts(g_in, g_out, keyword_property='abstract_s'):
    print("Abstracts...")
    abstracts = list()

    q = f"""SELECT DISTINCT ?s ?abs ?lang WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s <http://example.com/test#language_s> ?lang.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?abs.
        }}"""
    print(q)
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        abstract = binding['abs']['value']
        lang = binding['lang']['value']
        abstracts.append((doc_uri, abstract, lang))
    df = pd.DataFrame(abstracts, columns=['doc_uri', 'abstract', 'lang'])
    df.to_csv('abstracts.csv', index=False, sep='\t')


def handle_abstracts(g_in, g_out):
    print("Abstracts...")
    df = pd.read_csv('abstracts_keywords.csv', sep='\t')
    df.keywords.fillna('', inplace=True)
    for row in df.iloc:
        doc_uri = row['doc_uri']
        keywords = row['keywords'].strip('[]').split(', ')
        for kw in keywords:
            if kw != '':
                g_out.add((URIRef(doc_uri), iri(g_out, 'keyword_topic'), Literal(kw.strip("'"), datatype=XSD.string)))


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

    # extract_abstracts(g, g_out)

    # handle_geo(g, g_out)

    # handle_doc_keywords(g, g_out)
    # handle_team_keywords(g, g_out)
    # handle_acm2012_keywords(g, g_out)
    # handle_acm1998_keywords(g, g_out)

    # handle_conference_title(g, g_out)
    # handle_publisher(g, g_out)

    handle_abstracts(g, g_out)


    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")
    # with open(memory_file, 'w') as f:
    #     json.dump({'city': MEMORY_NAME_KEY, 'country': MEMORY_COUNTRY}, f)
    # print(len(MEMORY), MEMORY)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_expand.ttl', help='output rdf file')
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
