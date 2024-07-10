import argparse
import json
import re

import jellyfish
from tqdm import tqdm

from rdflib import Graph, Literal, RDF, RDFS, URIRef, XSD

from inria_to_rdf import prefixes, iri
from abstracts_keywords import handle_abstracts  # Comment this line if you don't want the additional requirements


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


# Comment this whole section if you don't want to use the additional requirements they bring


def main(input_file, output_file):
    print("Loading RDF...")
    g = Graph()
    g.parse(input_file)
    print("Loaded")

    g_out = Graph()
    prefixes(g_out)

    # handle_doc_keywords(g, g_out)
    # handle_team_keywords(g, g_out)
    # handle_acm2012_keywords(g, g_out)
    # handle_acm1998_keywords(g, g_out)
    #
    # handle_conference_title(g, g_out)
    # handle_publisher(g, g_out)

    handle_abstracts(g, g_out)

    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_expand.ttl', help='output rdf file')
    args = arg_parser.parse_args()
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")

    input_file = args.input_file
    output_file = args.output_file

    main(input_file, output_file)
