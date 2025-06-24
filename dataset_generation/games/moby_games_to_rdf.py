import argparse
import json
import os
import re
import unicodedata
from urllib.parse import quote_plus

from rdflib import Graph, Literal, RDF, RDFS, URIRef, SKOS, DCTERMS
from rdflib.namespace import Namespace, NamespaceManager, XSD
from rdflib.term import Identifier
from rdflib.util import from_n3
from tqdm import tqdm

PREFIXES = {
    '': 'https://www.mobygames.com/',
    'hsl': 'http://hyperstorylines.com/func/rdf#',
    'skos': 'http://www.w3.org/2004/02/skos/core#',
    'owl': 'http://www.w3.org/2002/07/owl#',
    'dcterms': 'http://purl.org/dc/terms/',
    'dbo': 'http://dbpedia.org/ontology/'
}


def iri(g, id, prefix=':'):
    if isinstance(id, Identifier):
        return id
    elif isinstance(id, tuple):
        return URIRef(from_n3(id[0] + quote_plus(id[1]), nsm=g.namespace_manager))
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
    # if isinstance(p, str):
    #     g.add((iri(g, p), RDFS.label, Literal(p)))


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


def main(input_folder, output_folder, output_schema, output_graph):
    g = Graph()
    prefixes(g)
    try:
        g.parse(output_graph)
        print("Graph Reloaded")
    except:
        print("No Graph Reloaded")

    g_schema = Graph()
    prefixes(g_schema)
    try:
        g_schema.parse(output_schema)
        print("Schema Reloaded")
    except:
        print("No Schema Reloaded")

    CLASSES = {'Game', 'Release', 'Platform', 'Company', 'IdentifierProperty', 'Rating', 'TechSpec'}
    PLATFORMS_REVERSE = dict()
    CREDIT_PROPERTIES = dict()

    classes(g_schema, CLASSES)
    property_node(g_schema, 'moby_score', RDFS.subPropertyOf, 'score')
    property_node(g_schema, 'critic_score', RDFS.subPropertyOf, 'score')
    property_node(g_schema, 'player_score', RDFS.subPropertyOf, 'score')

    for filename in tqdm(os.listdir(input_folder)[:100]):
        try:
            with open(os.path.join(input_folder, filename), 'r') as f:
                game = json.load(f)

            g_game = Graph()
            prefixes(g_game)

            id = game['game_id']
            title = game['title']
            moby_url = game['moby_url']
            description = game['description']
            release_date = game['release_date']

            game_uri = URIRef(moby_url.strip('/'))
            class_member(g_game, game_uri, 'Game', title)
            property_string(g_game, game_uri, 'id', str(id))
            property_date(g_game, game_uri, ('dbo:', 'releaseDate'), release_date)
            if description is not None:
                property_string(g_game, game_uri, 'description', description)

            for platform in game['platforms']:
                platform_id = str(platform['platform_id'])
                platform_name = platform['name']
                platform_release = platform['release_date']

                platform_uri = 'platform_' + platform_id
                class_member(g, 'platform_' + platform_id, 'Platform', platform_name)
                PLATFORMS_REVERSE[platform_name] = platform_id

                release_uri = URIRef(moby_url + 'release_' + platform_id)
                class_member(g_game, release_uri, 'Release', title + ' - ' + platform_name)
                property_date(g_game, release_uri, ('dbo:', 'releaseDate'), platform_release)
                property_node(g_game, release_uri, ('dbo:', 'computingPlatform'), platform_uri)
                property_node(g_game, release_uri, DCTERMS.isVersionOf, game_uri)
                property_node(g_game, game_uri, DCTERMS.hasVersion, release_uri)

            for genre in game['genres']:
                cat_id = str(genre['category_id'])
                cat_name = genre['category']
                genre_id = str(genre['id'])
                genre_name = genre['name']

                class_member(g, 'genre_cat_' + cat_id, SKOS.ConceptScheme, cat_name)
                class_member(g, 'genre_' + genre_id, SKOS.Concept, genre_name)
                property_node(g, 'genre_' + genre_id, SKOS.topConceptOf, 'genre_cat_' + cat_id)
                property_node(g_game, game_uri, ('dbo:', 'genre'), 'genre_' + genre_id)

            for publisher in game['publishers']:
                publisher_id = str(publisher['id'])
                publisher_name = publisher['name']
                publisher_url = publisher['url']

                publisher_uri = URIRef(publisher_url.strip('/'))
                class_member(g, publisher_uri, 'Company', publisher_name)
                property_string(g, publisher_uri, 'id', publisher_id)
                for platform in publisher['platforms']:
                    platform_id = PLATFORMS_REVERSE.get(platform)
                    if platform_id is not None:
                        release_uri = URIRef(moby_url + 'release_' + platform_id)
                        property_node(g_game, release_uri, ('dbo:', 'publisher'), publisher_uri)

            for developer in game['developers']:
                developer_id = str(developer['id'])
                developer_name = developer['name']
                developer_url = developer['url']

                developer_uri = URIRef(developer_url.strip('/'))
                class_member(g, developer_uri, 'Company', developer_name)
                property_string(g, developer_uri, 'id', developer_id)
                for platform in developer['platforms']:
                    platform_id = PLATFORMS_REVERSE.get(platform)
                    if platform_id is not None:
                        release_uri = URIRef(moby_url + 'release_' + platform_id)
                        property_node(g_game, release_uri, ('dbo:', 'developer'), developer_uri)

            moby_score = str(game['moby_score'])
            critic_score = str(game['critic_score'])
            player_score = str(game['player_score'])

            property_string(g_game, game_uri, 'moby_score', moby_score)
            property_string(g_game, game_uri, 'critic_score', critic_score)
            property_string(g_game, game_uri, 'player_score', player_score)

            for identifier in game['identifiers']:
                identifier_source_name = identifier['source']['name']
                identifier_source_id = str(identifier['source']['id'])

                identifier_property_uri = 'identifier_' + identifier_source_id
                class_member(g, identifier_property_uri, 'IdentifierProperty', identifier_source_name + ' Identifier')
                property_node(g_schema, identifier_property_uri, RDFS.subClassOf, RDF.Property)
                property_node(g_schema, identifier_property_uri, RDFS.subPropertyOf, 'identifier')

                identifier_name = identifier['identifier']
                identifier_url = identifier['url']
                if identifier_url is not None:
                    identifier_uri = URIRef(identifier_url.strip('/'))
                else:
                    identifier_uri = identifier_property_uri + '_' + identifier_name
                property_node(g_game, game_uri, identifier_property_uri, identifier_uri)

            for rating in game['ratings']:
                rating_platform_id = str(rating['platform']['id'])
                release_uri = URIRef(moby_url + 'release_' + rating_platform_id)
                for rating_category in rating['categories']:
                    rating_category_id = str(rating_category['id'])
                    rating_category_name = rating_category['category']

                    rating_system_uri = 'rating_system_' + rating_category_id
                    class_member(g_schema, rating_system_uri, RDFS.Class, rating_category_name)
                    property_node(g_schema, rating_system_uri, RDFS.subClassOf, 'Rating')

                    for rating_rating in rating_category['ratings']:
                        rating_rating_id = str(rating_rating['id'])
                        rating_rating_name = rating_rating['name']

                        rating_uri = rating_system_uri + '_' + rating_rating_id
                        class_member(g, rating_uri, rating_system_uri, rating_rating_name)
                        property_node(g_game, release_uri, 'rating', rating_uri)

                    for descriptor in rating_category['descriptors']:
                        descriptor_id = str(descriptor['id'])
                        descriptor_name = descriptor['name']

                        descriptor_uri = rating_system_uri + '_' + descriptor_id
                        class_member(g, descriptor_uri, 'RatingDescriptor', descriptor_name)
                        property_node(g_game, release_uri, 'ratingDescriptor', descriptor_uri)

            for tech_spec in game['tech_specs']:
                tech_spec_platform_id = str(tech_spec['platform']['id'])
                release_uri = URIRef(moby_url + 'release_' + tech_spec_platform_id)
                for tech_spec_category in tech_spec['categories']:
                    tech_spec_category_id = str(tech_spec_category['id'])
                    tech_spec_category_name = tech_spec_category['category']

                    tech_spec_category_uri = 'tech_spec_cat_' + tech_spec_category_id
                    class_member(g_schema, tech_spec_category_uri, RDFS.Class, tech_spec_category_name)
                    property_node(g_schema, tech_spec_category_uri, RDFS.subClassOf, 'TechSpec')

                    for tech_spec_attribute in tech_spec_category['attributes']:
                        tech_spec_attribute_id = str(tech_spec_attribute['id'])
                        tech_spec_attribute_name = tech_spec_attribute['name']

                        tech_spec_attribute_uri = tech_spec_category_uri + '_' + tech_spec_attribute_id
                        class_member(g, tech_spec_attribute_uri, tech_spec_category_uri, tech_spec_attribute_name)
                        property_node(g_game, release_uri, 'techSpec', tech_spec_attribute_uri)

            for alternate_title in game['alternate_titles']:
                alternate_title_title = alternate_title['title']
                property_string(g_game, game_uri, SKOS.altLabel, alternate_title_title)

            for credit in game['credits']:
                credit_platform_id = str(credit['platform']['id'])
                release_uri = URIRef(moby_url + 'release_' + credit_platform_id)
                for credit_group in credit['credit_groups']:
                    credit_group_name = credit_group['group_name']  # Can be None
                    for credit_section in credit_group['credits']:
                        credit_section_title = credit_section['title']
                        credit_section_id = str(credit_section['category_id'])

                        if credit_section_id in CREDIT_PROPERTIES:
                            if credit_section_title in CREDIT_PROPERTIES[credit_section_id]:
                                CREDIT_PROPERTIES[credit_section_id][credit_section_title] += 1
                            else:
                                CREDIT_PROPERTIES[credit_section_id][credit_section_title] = 1
                        else:
                            CREDIT_PROPERTIES[credit_section_id] = {credit_section_title: 1}
                        credit_section_uri = URIRef(moby_url + 'creditProperty_' + credit_section_id)
                        property_node(g_schema, credit_section_uri, RDFS.subPropertyOf, 'credit')
                        property_node(g_schema, credit_section_uri, RDF.type, 'CreditProperty')

                        for developer in credit_section['developers']:
                            developer_id = developer['id']
                            if developer_id is not None:
                                developer_name = developer['name']
                                developer_url = developer['internal_url']

                                person_uri = URIRef(developer_url.strip('/'))
                                class_member(g, person_uri, 'Person', developer_name)
                                property_node(g_game, release_uri, credit_section_uri, person_uri)

                                developer_role = developer['role']

                                if developer_role is not None:
                                    role_uri = snake_case(developer_role)
                                    property_node(g, person_uri, 'role', role_uri)

                            else:
                                developer_group = developer['role']
                                if developer_group is not None:
                                    developer_uri = snake_case(developer_group)
                                    class_member(g, developer_uri, 'Group', developer_group)
                                    property_node(g_game, release_uri, credit_section_uri, developer_uri)

            with open(os.path.join(output_folder, str(id) + '.ttl'), 'w') as f:
                f.write(g_game.serialize(format='turtle'))

        except KeyboardInterrupt:
            print("Interrupted, Saving progress before exiting...")
            break

    for credit_property in CREDIT_PROPERTIES:
        candidate_labels = CREDIT_PROPERTIES[credit_property]
        final_label = ''
        max = 0
        for label in candidate_labels:
            if candidate_labels[label] > max:
                final_label = label
            property_string(g_schema, 'creditProperty_' + credit_property, SKOS.altLabel, label)
        property_string(g_schema, 'creditProperty_' + credit_property, RDFS.label, final_label)
    with open('memory_credit_property.json', 'w') as f:
        f.write(json.dumps(CREDIT_PROPERTIES))

    with open(output_schema, 'w') as f:
        f.write(g_schema.serialize(format='turtle'))

    with open(output_graph, 'w') as f:
        f.write(g.serialize(format='turtle'))


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get games and people data from MobyGames')
    arg_parser.add_argument('-in', dest='input_folder', default='raw_data', help='input json files')
    arg_parser.add_argument('-out', dest='output_folder', default='rdf_data', help='output rdf files')
    arg_parser.add_argument('-schema', dest='output_schema', default='moby_schema.ttl',
                            help='output rdf file for schema')
    arg_parser.add_argument('-graph', dest='output_graph', default='moby_graph.ttl',
                            help='output rdf file for data shared between games')
    args = arg_parser.parse_args()

    input_folder = args.input_folder
    output_folder = args.output_folder
    output_schema = args.output_schema
    output_graph = args.output_graph

    main(input_folder, output_folder, output_schema, output_graph)
