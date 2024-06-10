from hyperstorylines.libs.legacy.hypergraph.aggregator_default import HypergraphDefaultAggregator
from hyperstorylines.libs.legacy.hypergraph.aggregator_sparql_node import HypergraphSPARQLNodeAggregator
from hyperstorylines.libs.legacy.hypergraph.aggregator_sparql_property import HypergraphSPARQLPropertyAggregator
from hyperstorylines.libs.legacy.hypergraph.aggregator_time import HypergraphTimeAggregator


def aggregator_factory(hypergraph, dataset_name, entity_type, aggr_type):
    if aggr_type == 'time':
        aggregator = HypergraphTimeAggregator(hypergraph, entity_type)
    elif aggr_type == 'uri':
        aggregator = HypergraphSPARQLNodeAggregator(hypergraph, entity_type, dataset_name)
    elif aggr_type == 'literal':
        aggregator = HypergraphSPARQLPropertyAggregator(hypergraph, entity_type, dataset_name)
    else:
        aggregator = HypergraphDefaultAggregator(hypergraph, entity_type)
    return aggregator

def aggregator_factory_serialize(dataset_name, dimension):
    aggregator = aggregator_factory(None, dataset_name, dimension['IRI'], dimension['type'])
    return {
        'entity_type': dimension['IRI'],
        'aggregator_type': dimension['type'],
        'levels': aggregator.levels,
        'ignored_levels': aggregator.ignored_levels()
    }
