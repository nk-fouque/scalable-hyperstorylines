import json
import os

from django.templatetags.static import static

from .aggregator_sparql_query import HypergraphAggregatorSPARQL
from ..sparql.data_builder import short_name
from ..sparql.query_builder import list_aggr_to_property, list_aggr_to_class, list_aggr_to_literal, \
    list_aggr_to_class_statement, list_aggr_to_literal_statement, list_aggr_to_property_statement, max_skos_depth, \
    list_aggr_geonames_features


def aggregator_get_serialize(dim, dataset_name, username=None):
    aggregator = HypergraphAggregatorSPARQL('level', 'n', dim, optional=False)
    prior_line = aggregator.get_aggregation_query()

    aggr_type = ''

    while aggregator.aggregator is not None:
        aggregator = aggregator.aggregator
        aggr_type = aggregator.type
        aggr_uri = aggregator.uri

    if aggr_type == '':
        aggr_type = dim['type']
        aggr_uri = dim['uri']

    print(aggr_uri, aggr_type)

    if aggr_type == 'date':
        aggregations = get_levels_time()
    elif aggr_type in ['class', 'class_statement']:
        aggregations = get_levels_class(dataset_name, prior_line, username)
    elif aggr_type in ['property', 'property_statement']:
        aggregations = get_levels_property(dataset_name, prior_line, username)
    elif aggr_type == 'property_skos':
        aggregations = get_levels_skos(dataset_name, prior_line, username)
    elif aggr_type == 'property_geonames':
        aggregations = get_levels_geonames(dataset_name, prior_line, username)
    else:
        aggregations = get_levels_default()

    return {
        'entity_type': aggr_uri,
        'aggregator_type': aggr_type,
        'name': short_name(aggr_type),
        'aggregations': aggregations
    }


def get_levels_time():
    levels = {'aggr_day': 'Day',
              'aggr_month': 'Month',
              'aggr_year': 'Year',
              'aggr_year_relative': 'Relative to Year',
              }
    aggregations = dict()
    for aggr_level in levels:
        aggregations[aggr_level] = {'entity_type': aggr_level, 'name': levels[aggr_level],
                                    'aggregator_type': 'time'}

    return aggregations


def get_levels_class(dataset_name, prior_line=None, username=None):
    aggregations = dict()

    properties = list_aggr_to_property(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]), 'aggregator_type': 'property'}
    properties = list_aggr_to_property_statement(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_statement'}
    properties = list_aggr_to_literal_statement(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_statement'}
    properties = list_aggr_geonames_features(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_geonames'}

    classes = list_aggr_to_class(prior_line, dataset_name, username)
    for cls in classes:
        aggregations[cls[0]] = {'entity_type': cls[0], 'name': short_name(cls[1]), 'aggregator_type': 'class'}
    class_statements = list_aggr_to_class_statement(prior_line, dataset_name, username)
    for cls in class_statements:
        aggregations[cls[0]] = {'entity_type': cls[0], 'name': short_name(cls[1]), 'aggregator_type': 'class_statement'}

    return aggregations


def get_levels_property(dataset_name, prior_line=None, username=None):
    aggregations = dict()

    properties = list_aggr_to_property(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]), 'aggregator_type': 'property'}
    properties = list_aggr_to_property_statement(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_statement'}
    properties = list_aggr_to_literal_statement(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_statement'}
    properties = list_aggr_geonames_features(prior_line, dataset_name, username)
    for prop in properties:
        aggregations[prop[0]] = {'entity_type': prop[0], 'name': short_name(prop[1]),
                                 'aggregator_type': 'property_geonames'}

    classes = list_aggr_to_class(prior_line, dataset_name, username)
    for cls in classes:
        aggregations[cls[0]] = {'entity_type': cls[0], 'name': short_name(cls[1]), 'aggregator_type': 'class'}
    class_statements = list_aggr_to_class_statement(prior_line, dataset_name, username)
    for cls in class_statements:
        aggregations[cls[0]] = {'entity_type': cls[0], 'name': short_name(cls[1]), 'aggregator_type': 'class_statement'}

    return aggregations


def get_levels_skos(dataset_name, prior_line=None, username=None):
    print(prior_line)

    aggregations = dict()

    ret = max_skos_depth(prior_line, dataset_name, username)

    max_depth = 0
    for binding in ret['results']['bindings']:
        max_dist = int(binding['max_dist']['value'])

        max_depth = max(max_depth, max_dist)

    for i in range(0, int(max_depth) + 1):
        aggr_level = 'aggr_skos_depth_' + str(i)
        level_name = 'Hierarchical Level ' + str(i)

        aggregations[aggr_level] = {'entity_type': aggr_level, 'name': level_name, 'aggregator_type': 'skos',
                                    'depth': i}

    return aggregations


def get_levels_geonames(dataset_name, prior_line=None, username=None):
    print(prior_line)

    aggregations = get_levels_property(dataset_name, prior_line, username)

    outer_levels = os.listdir(static('hyperstorylines/datasets/locations/'))

    for outer_level in outer_levels:
        inner_levels = os.listdir(static('hyperstorylines/datasets/locations/' + outer_level))
        for inner_level in inner_levels:
            level_name = outer_level + '/' + inner_level
            with open(os.path.join(static('hyperstorylines/datasets/locations/'), outer_level, inner_level), 'r') as f:
                geojson = json.load(f)

            feature_property = geojson.get('featureProperty')
            if feature_property is not None:
                aggregations[outer_level + '/' + feature_property] = {'entity_type': feature_property,
                                                                      'name': level_name.replace('.geojson', ''),
                                                                      'aggregator_type': 'geojson', 'file': level_name}

    return aggregations


def get_levels_default():
    aggregations = dict()

    return aggregations
