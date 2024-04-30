from hyperstorylines.libs.hypergraph.aggregator_default import HypergraphDefaultAggregator
from hyperstorylines.libs.hypergraph.aggregator_sparql_node import HypergraphSPARQLNodeAggregator
from hyperstorylines.libs.hypergraph.aggregator_sparql_property import HypergraphSPARQLPropertyAggregator
from hyperstorylines.libs.hypergraph.aggregator_time import HypergraphTimeAggregator


def aggregator_factory(dataset_name, dimension):
    if dimension['type'] == 'time':
        aggregator = HypergraphTimeAggregator(None)
    elif dimension['type'] == 'uri':
        aggregator = HypergraphSPARQLNodeAggregator(None, dimension['IRI'], dataset_name)
    elif dimension['type'] == 'literal':
        aggregator = HypergraphSPARQLPropertyAggregator(None, dimension['IRI'], dataset_name)
    else:
        aggregator = HypergraphDefaultAggregator(None, dimension['IRI'])
    return {
        'entity_type': dimension['IRI'],
        'aggregator_type': dimension['type'],
        'levels': aggregator.levels,
        'ignored_levels': aggregator.ignored_levels()
    }
