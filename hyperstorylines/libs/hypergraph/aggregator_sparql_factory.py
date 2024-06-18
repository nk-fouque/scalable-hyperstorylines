from .aggregator_sparql_default import HypergraphDefaultAggregatorSPARQL
from .aggregator_sparql_property import HypergraphPropertyNodeAggregatorSPARQL
from .aggregator_sparql_time import HypergraphTimeAggregatorSPARQL
from .aggregator_sparql_uri import HypergraphNodeAggregatorSPARQL
from .aggregator_sparql_string import HypergraphLiteralAggregatorSPARQL


def aggregator_factory(hypergraph, dataset_name, entity_type, aggr_type):
    if aggr_type == 'time':
        aggregator = HypergraphTimeAggregatorSPARQL(hypergraph, entity_type)
    elif aggr_type == 'uri':
        aggregator = HypergraphNodeAggregatorSPARQL(hypergraph, entity_type, dataset_name)
    elif aggr_type == 'property':
        aggregator = HypergraphPropertyNodeAggregatorSPARQL(hypergraph, entity_type, dataset_name)
    elif aggr_type == 'literal':
        aggregator = HypergraphLiteralAggregatorSPARQL(hypergraph, entity_type, dataset_name)
    else:
        aggregator = HypergraphDefaultAggregatorSPARQL(hypergraph, entity_type)
    return aggregator


def aggregator_factory_serialize(dataset_name, dimension):
    aggregator = aggregator_factory(None, dataset_name, dimension['IRI'], dimension['type'])
    return {
        'entity_type': dimension['IRI'],
        'aggregator_type': dimension['type'],
        'levels': aggregator.levels,
        'ignored_levels': aggregator.ignored_levels()
    }
