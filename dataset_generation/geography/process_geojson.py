import argparse
import datetime
import json
import os
import traceback
from urllib.parse import quote_plus

import requests
from bs4 import BeautifulSoup
from rdflib import Graph, Literal, URIRef
from rdflib.namespace import Namespace, NamespaceManager
from rdflib.term import Identifier
from rdflib.util import from_n3
from unidecode import unidecode

PREFIXES = {
    '': 'http://hyperstorylines.com/geonames/rdf#',
    'gn': 'https://sws.geonames.org/'
}

MEMORY = {
    'COUNTRIES': {},
    'FR_ADM1': {},
    'FR_ADM2': {},
    'FR_PPL': {},
    'COORDS': {},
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


def get_coords(geoname_id):
    url = f"http://api.geonames.org/get?geonameId={geoname_id}&username={USERNAME}"
    response = requests.get(url)
    text = response.text
    try:
        soup = BeautifulSoup(text, 'xml')
        long = float(soup.find('lng').text)
        lat = float(soup.find('lat').text)
        return [long, lat]

    except Exception as e:
        print(str(type(e)), str(e))
        print(text)
        exit(0)


def geo_api_get_feature_geoname(query, force_name=True, feature_code=None, feature_class=None, country_bias=None):
    if feature_code is not None:
        feature_code_arg = f"&featureCode={feature_code}"
    else:
        feature_code_arg = ""
    if feature_class is not None:
        feature_class_arg = f"&featureClass={feature_class}"
    else:
        feature_class_arg = ""
    if country_bias is not None:
        country_bias_arg = f"&countryBias={country_bias}"
    else:
        country_bias_arg = ""
    if force_name:
        search_predicate = "name"
    else:
        search_predicate = "q"
    url = f"http://api.geonames.org/search?{search_predicate}={query}{feature_code_arg}{feature_class_arg}{country_bias_arg}&maxRows=1&type=json&username={USERNAME}"
    response = requests.get(url)
    text = response.text
    res_dict = json.loads(text)
    try:
        res = str(res_dict['geonames'][0]['geonameId'])
    except IndexError as e:
        if force_name:
            print("Relax Name", query)
            return geo_api_get_feature_geoname(query, force_name=False, feature_code=feature_code,
                                               feature_class=feature_class, country_bias=country_bias)
        elif feature_code is not None or feature_class is not None or country_bias is not None:
            print("Relax Codes", query)
            return geo_api_get_feature_geoname(query)
        else:
            print("No Result", query, url)
            return None
    except KeyError as e:
        print(res_dict)
        raise e
    return res


def handle_world(input_folder, output_folder, g_out):
    with open(os.path.join(input_folder, 'World', 'Countries.geojson'), 'r') as f:
        countries = json.load(f)

    countries['featureProperty'] = "http://www.geonames.org/ontology#parentCountry"

    new_features = []
    for country in countries['features']:
        country_name = country['properties']['NAME_EN']
        if country_name == 'Antarctica':
            continue
        if country_name in MEMORY['COUNTRIES']:
            country_geoname_id = MEMORY['COUNTRIES'][country_name]
        else:
            country_geoname_id = geo_api_get_feature_geoname(country_name, feature_code="PCLI")
            MEMORY['COUNTRIES'][country_name] = country_geoname_id
        if country_geoname_id is None:
            continue

        country_uri = "https://sws.geonames.org/" + country_geoname_id + "/"
        country['properties']['uri'] = country_uri

        if country_geoname_id in MEMORY['COORDS']:
            coords = MEMORY['COORDS'][country_geoname_id]
        else:
            coords = get_coords(country_geoname_id)
            MEMORY['COORDS'][country_geoname_id] = coords
        country['properties']['coordinates'] = coords

        country['properties']['name'] = country_name

        # with open(os.path.join(output_folder, country_geoname_id + '.geojson'), 'w') as f:
        #     f.write(json.dumps(country))

        g_out.add((URIRef(country_uri), iri(g_out, 'geojson'), Literal(json.dumps(country['geometry']))))
        new_features.append(country)

    countries_continents = dict()
    for feature in new_features:
        continent = feature['properties']['CONTINENT']
        if continent not in countries_continents:
            countries_continents[continent] = dict()
            for i in countries:
                countries_continents[continent][i] = countries[i]
            countries_continents[continent]['features'] = []
        countries_continents[continent]['features'].append(feature)
    for continent in countries_continents:
        os.makedirs(os.path.join(output_folder, continent), exist_ok=True)
        with open(os.path.join(output_folder, continent, 'Countries.geojson'), 'w') as f:
            f.write(json.dumps(countries_continents[continent], indent=4))

    with open(os.path.join(input_folder, 'World', 'World.geojson'), 'r') as f:
        world_land = json.load(f)
    for land_feature in world_land['features']:
        if land_feature['bbox'][1] > -66:  # excludes anything below S66° i.e. Antarctica's Land Masses
            land_feature['properties']['hierarchical_level'] = 'parent'
            new_features.append(land_feature)

    countries['features'] = new_features
    with open(os.path.join(output_folder, 'world.geojson'), 'w') as f:
        f.write(json.dumps(countries, indent=4))


def handle_france(input_folder, output_folder, g_out):
    france_geoname_id = "3017382"

    os.makedirs(os.path.join(output_folder, france_geoname_id), exist_ok=True)

    with open(os.path.join(input_folder, 'France', 'France.geojson'), 'r') as f:
        france = json.load(f)
    france['properties']['hierarchical_level'] = 'parent'

    with open(os.path.join(input_folder, 'France', 'ADM1.geojson'), 'r') as f:
        regions = json.load(f)

    for region in regions['features']:
        region_name = region['properties']['nom']
        region_clean_name = unidecode(region_name).lower().replace(' ', '-').replace("'", '-')

        if region_clean_name in MEMORY['FR_ADM1']:
            region_geoname_id = MEMORY['FR_ADM1'][region_clean_name]
        else:
            region_geoname_id = geo_api_get_feature_geoname(region_name, feature_code="ADM1", country_bias="FR")
            MEMORY['FR_ADM1'][region_clean_name] = region_geoname_id

        region_uri = "https://sws.geonames.org/" + region_geoname_id + "/"
        region['properties']['uri'] = region_uri
        region['properties']['featureCode'] = "ADM1"
        region['properties']['name'] = region_name

        if region_geoname_id in MEMORY['COORDS']:
            coords = MEMORY['COORDS'][region_geoname_id]
        else:
            coords = get_coords(region_geoname_id)
            MEMORY['COORDS'][region_geoname_id] = coords
        region['properties']['coordinates'] = coords

        region_path = os.path.join(input_folder, "France", "ADM1", region_clean_name)

        # with open(os.path.join(input_folder, "France", "ADM1", region_clean_name,
        #                        'region-' + region_clean_name + '.geojson'), 'r') as f:
        #     region_geojson = json.load(f)

        if os.path.isdir(region_path):
            departements_file = os.path.join(input_folder, "France", "ADM1", region_clean_name,
                                             'departements-' + region_clean_name + '.geojson')

            with open(departements_file, 'r') as f:
                departements = json.load(f)

            for departement in departements['features']:
                departement_name = departement['properties']['nom']
                departement_code = departement['properties']['code']

                if departement_code in MEMORY['FR_ADM2']:
                    department_geoname_id = MEMORY['FR_ADM2'][departement_code]
                else:
                    department_geoname_id = geo_api_get_feature_geoname(departement_name, feature_code="ADM2",
                                                                        country_bias="FR")
                    MEMORY['FR_ADM2'][departement_code] = department_geoname_id

                departement_uri = "https://sws.geonames.org/" + department_geoname_id + "/"
                departement['properties']['uri'] = departement_uri

                if department_geoname_id in MEMORY['COORDS']:
                    coords = MEMORY['COORDS'][department_geoname_id]
                else:
                    coords = get_coords(department_geoname_id)
                    MEMORY['COORDS'][department_geoname_id] = coords
                departement['properties']['coordinates'] = coords
                departement['properties']['name'] = departement_name

                g_out.add(
                    (URIRef(departement_uri), iri(g_out, 'geojson'), Literal(json.dumps(departement['geometry']))))

                # departement_clean_name = unidecode(departement_name).lower().replace(' ', '-').replace("'", '-')
                # departement_path = os.path.join(input_folder, "France", "ADM2",
                #                                 departement_code + '-' + departement_clean_name)
                # if os.path.isdir(departement_path):
                #     communes_file = os.path.join(input_folder, "France", "ADM2",
                #                                  departement_code + '-' + departement_clean_name,
                #                                  'communes-' + departement_code + '-' + departement_clean_name + '.geojson')
                #     with open(communes_file, 'r') as f:
                #         communes = json.load(f)
                #
                #     for commune in communes['features']:
                #         commune_name = commune['properties']['nom']
                #         commune_code = commune['properties']['code']
                #         if commune_code in MEMORY['FR_PPL']:
                #             commune_geoname_id = MEMORY['FR_PPL'][commune_code]
                #         else:
                #             commune_geoname_id = geo_api_get_feature_geoname(commune_code, country_bias="FR")
                #             MEMORY['FR_PPL'][commune_code] = commune_geoname_id
                #
                #         commune_uri = "https://sws.geonames.org/" + commune_geoname_id
                #         commune['properties']['uri'] = commune_uri
                #         g_out.add(
                #             (iri(g_out, commune_uri, 'gn'), iri(g_out, 'geojson'), Literal(json.dumps(commune['geometry']))))
                #
                #     os.makedirs(os.path.join(output_folder, department_geoname_id), exist_ok=True)
                #     with open(os.path.join(output_folder, department_geoname_id, 'PPL.geojson'), 'w') as f:
                #         f.write(json.dumps(communes))

            # os.makedirs(os.path.join(output_folder, region_geoname_id), exist_ok=True)
            # with open(os.path.join(output_folder, region_geoname_id, 'ADM2.geojson'), 'w') as f:
            #     f.write(json.dumps(departements))

            # Repasser sur les communes pour la région
            # communes_file_region = os.path.join(input_folder, "France", "ADM1", region_clean_name,
            #                                     'communes-' + region_clean_name + '.geojson')
            # with open(communes_file_region, 'r') as f:
            #     communes = json.load(f)
            # for commune in communes['features']:
            #     commune_code = commune['properties']['code']
            #     commune_geoname_id = MEMORY['FR_PPL'][commune_code]
            #     commune_uri = "https://sws.geonames.org/" + commune_geoname_id
            #     commune['properties']['uri'] = commune_uri
            # with open(os.path.join(output_folder, region_geoname_id, 'PPL.geojson'), 'w') as f:
            #     f.write(json.dumps(communes))

        g_out.add((URIRef(region_uri), iri(g_out, 'geojson'), Literal(json.dumps(region['geometry']))))

    regions['features'].append(france)
    regions['featureProperty'] = "http://www.geonames.org/ontology#parentADM1"
    with open(os.path.join(output_folder, france_geoname_id, 'ADM1.geojson'), 'w') as f:
        f.write(json.dumps(regions, indent=4))

    # Repasser sur les départements pour la France
    with open(os.path.join(input_folder, 'France', 'ADM2.geojson'), 'r') as f:
        departements = json.load(f)
    for departement in departements['features']:
        departement_code = departement['properties']['code']
        department_geoname_id = MEMORY['FR_ADM2'][departement_code]
        departement_uri = "https://sws.geonames.org/" + department_geoname_id + "/"
        departement['properties']['uri'] = departement_uri
        departement['properties']['name'] = departement['properties']['nom']

        coords = MEMORY['COORDS'][department_geoname_id]
        departement['properties']['coordinates'] = coords

    departements['features'].append(france)
    departements['featureProperty'] = "http://www.geonames.org/ontology#parentADM2"
    with open(os.path.join(output_folder, france_geoname_id, 'ADM2.geojson'), 'w') as f:
        f.write(json.dumps(departements, indent=4))


def main(input_folder, output_folder, output_file, memory_file):
    g_out = Graph()
    if os.path.isfile(memory_file):
        # print("Reloading OUTPUT RDF...")
        # g_out.parse(output_file, format="turtle")
        print("Reloading MEMORY...")
        with open(memory_file, 'r') as f:
            mem_reload = json.load(f)
            for i in mem_reload:
                MEMORY[i] = mem_reload[i]
        print("Reloaded MEMORY.")
    prefixes(g_out)

    try:
        handle_france(input_folder, output_folder, g_out)
        handle_world(input_folder, output_folder, g_out)
    except Exception as e:
        print(str(type(e)) + str(e))
        traceback.print_exc()
        print("Saving before exiting")

    with open(memory_file, 'w') as f:
        json.dump(MEMORY, f)
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))

    return


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_folder', default='inputs', help='input folder')
    arg_parser.add_argument('-out', dest='output_folder', default='outputs', help='output folder')
    arg_parser.add_argument('-rdf', dest='output_file', default='geonames_geojson.rdf', help='output rdf file')
    arg_parser.add_argument('-mem', dest='memory_file', default='memory.json',
                            help='output memory file to resume from previous runtime')
    arg_parser.add_argument('-usr', dest='username', help='Geonames API username')
    args = arg_parser.parse_args()
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")
    now = datetime.datetime.now()
    print(now)

    input_folder = args.input_folder
    output_folder = args.output_folder
    output_file = args.output_file
    memory_file = args.memory_file
    USERNAME = args.username

    main(input_folder, output_folder, output_file, memory_file)
