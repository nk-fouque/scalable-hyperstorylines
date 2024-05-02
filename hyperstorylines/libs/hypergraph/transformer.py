from .aggregator_factory import aggregator_factory


def apply_aggregation(hypergraph, entity_type, aggr_level, aggr_type, dataset_name):
    aggregator = aggregator_factory(hypergraph, dataset_name, entity_type, aggr_type)
    return aggregator.apply(aggr_level)


def get_ignored_levels(hypergraph, entity_type, aggr_type, dataset_name):
    aggregator = aggregator_factory(hypergraph, dataset_name, entity_type, aggr_type)
    return aggregator.ignored_levels()


def aggregate_element(entity_type, elto, aggr_level, aggr_type, dataset_name):
    aggregator = aggregator_factory(None, dataset_name, entity_type, aggr_type)
    return aggregator.aggregate_element(elto, aggr_level)
