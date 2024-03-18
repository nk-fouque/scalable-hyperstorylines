from .aggregator_time import HypergraphTimeAggregator
from .aggregator_locations import HypergraphLocationsAggregator
from .aggregator_inria_teams import HypergraphInriaTeamAggregator
from .aggregator_default import HypergraphDefaultAggregator

aggregators = {
    'time': HypergraphTimeAggregator,
    'locations': HypergraphLocationsAggregator,
    'authFullName_s': HypergraphInriaTeamAggregator
}


def get_aggregator(hypergraph, entity_type):
    aggregator_class = aggregators.get(entity_type, None)
    if aggregator_class is not None:
        return aggregator_class(hypergraph)
    else:
        return HypergraphDefaultAggregator(hypergraph, entity_type)


def apply_aggregation(hypergraph, entity_type, aggr_level):
    aggregator = get_aggregator(hypergraph, entity_type)
    return aggregator.apply(aggr_level)


def get_ignored_levels(hypergraph, entity_type):
    aggregator = get_aggregator(hypergraph, entity_type)
    return aggregator.ignored_levels()


def aggregate_element(entity_type, elto, aggr_level):
    aggregator = get_aggregator(None, entity_type)
    return aggregator.aggregate_element(elto, aggr_level)
