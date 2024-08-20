from .aggregator_sparql_query import HypergraphAggregatorSPARQL
from ..sparql.data_builder import short_name
from ..sparql.query_builder import iri_or_literal, list_aggr_to_property, list_aggr_to_class, list_aggr_to_literal


def aggregator_get_serialize(dataset_name, entity_types, aggregator_types):
    if len(entity_types) > 1:
        aggregator = HypergraphAggregatorSPARQL('level', 'n', entity_types, aggregator_types)
        prior_line = aggregator.get_aggregation_query(no_optional=True)
    else:
        prior_line = None

    if aggregator_types[-1] == 'time':
        levels, aggregations = get_levels_time()
    elif aggregator_types[-1] == 'uri':
        levels, aggregations = get_levels_uri(dataset_name, entity_types[-1], prior_line)
    elif aggregator_types[-1] == 'property':
        levels, aggregations = get_levels_property(dataset_name, entity_types[-1], prior_line)
    else:
        levels, aggregations = get_levels_default()

    levels = {key: levels[key] for key in levels if key not in entity_types}
    aggregations = {key: aggregations[key] for key in aggregations if key not in entity_types}

    return {
        'entity_type': entity_types[-1],
        'aggregator_type': aggregator_types[-1],
        'levels': levels,
        'ignored_levels': ['aggr_default'],
        'name': short_name(entity_types[-1]),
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


def get_levels_uri(dataset_name, entity_type, prior_line=None):
    levels = dict()
    aggregations = dict()

    if prior_line is None:
        prior_line = get_prior_line_class(entity_type)

    properties = list_aggr_to_property(dataset_name, prior_line)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(dataset_name, prior_line)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    classes = list_aggr_to_class(dataset_name, prior_line)
    for cls in classes:
        levels[cls] = short_name(cls)
        aggregations[cls] = {'entity_type': cls, 'name': short_name(cls), 'aggregator_type': 'uri'}

    return levels, aggregations


def get_levels_property(dataset_name, entity_type, prior_line=None):
    levels = dict()
    aggregations = dict()

    if prior_line is None:
        prior_line = get_prior_line_property(entity_type)

    properties = list_aggr_to_property(dataset_name, prior_line)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    properties = list_aggr_to_literal(dataset_name, prior_line)
    for prop in properties:
        levels[prop] = short_name(prop)
        aggregations[prop] = {'entity_type': prop, 'name': short_name(prop), 'aggregator_type': 'property'}
    classes = list_aggr_to_class(dataset_name, prior_line)
    for cls in classes:
        levels[cls] = short_name(cls)
        aggregations[cls] = {'entity_type': cls, 'name': short_name(cls), 'aggregator_type': 'uri'}

    return levels, aggregations


def get_levels_default():
    levels = dict()
    aggregations = dict()

    return levels, aggregations


def get_prior_line_class(dimension):
    return f"?n a {iri_or_literal(dimension)}."


def get_prior_line_property(dimension):
    return f"?s <{dimension}> ?n."
