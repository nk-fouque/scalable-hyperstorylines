from .aggregator_sparql_query import HypergraphAggregatorSPARQL
from ..sparql.data_builder import short_name
from ..sparql.query_builder import iri_or_literal, list_aggr_to_property, list_aggr_to_class, list_aggr_to_literal, \
    list_aggr_to_class_statement


def aggregator_get_serialize(dim, dataset_name, username=None):
    aggregator = HypergraphAggregatorSPARQL('level', 'n', dim, optional=False)
    prior_line = aggregator.get_aggregation_query()

    aggr_type = ''

    recur = True
    while recur:
        if aggregator.aggregator is not None:
            aggregator = aggregator.aggregator
            aggr_type = aggregator.type
            aggr_uri = aggregator.uri
        else:
            recur = False

    if aggr_type == '':
        aggr_type = dim['type']
        aggr_uri = dim['uri']

    if aggr_type == 'date':
        levels, aggregations = get_levels_time()
    elif aggr_type == 'class':
        levels, aggregations = get_levels_class(dataset_name, aggr_uri, prior_line, username)
    elif aggr_type == 'property':
        levels, aggregations = get_levels_property(dataset_name, aggr_uri, prior_line, username)
    else:
        levels, aggregations = get_levels_default()

    return {
        'entity_type': aggr_uri,
        'aggregator_type': aggr_type,
        'levels': levels,
        'ignored_levels': ['aggr_default'],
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

    return levels, aggregations


def get_levels_class(dataset_name, entity_type, prior_line=None, username=None):
    levels = dict()
    aggregations = dict()

    if prior_line is None:
        prior_line = get_prior_line_class(entity_type)

    properties = list_aggr_to_property(prior_line, dataset_name, username)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(prior_line, dataset_name, username)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    classes = list_aggr_to_class(prior_line, dataset_name, username)
    for cls in classes:
        levels[cls] = short_name(cls)
        aggregations[cls] = {'entity_type': cls, 'name': short_name(cls), 'aggregator_type': 'class'}
    class_statements = list_aggr_to_class_statement(prior_line, dataset_name, username)
    for cls in class_statements:
        levels[cls] = short_name(cls)
        aggregations[cls] = {'entity_type': cls, 'name': short_name(cls), 'aggregator_type': 'class_statement'}


    return levels, aggregations


def get_levels_property(dataset_name, entity_type, prior_line=None, username=None):
    levels = dict()
    aggregations = dict()

    if prior_line is None:
        prior_line = get_prior_line_property(entity_type)

    properties = list_aggr_to_property(prior_line, dataset_name, username)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(prior_line, dataset_name, username)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    classes = list_aggr_to_class(prior_line, dataset_name, username)
    for cls in classes:
        levels[cls] = short_name(cls)
        aggregations[cls] = {'entity_type': cls, 'name': short_name(cls), 'aggregator_type': 'class'}

    return levels, aggregations


def get_levels_default():
    levels = dict()
    aggregations = dict()

    return levels, aggregations


def get_prior_line_class(dimension):
    return f"?n a {iri_or_literal(dimension)}."


def get_prior_line_property(dimension):
    return f"?s <{dimension}> ?n."
