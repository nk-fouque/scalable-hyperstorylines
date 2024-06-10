from .aggregator import HypergraphAggregator
from hyperstorylines.libs.sparql.data_builder import short_name
from hyperstorylines.libs.sparql.query_builder import list_aggr_class, get_aggregation_node


class HypergraphSPARQLNodeAggregator(HypergraphAggregator):

    def __init__(self, hyp, entity_type, dataset_name):
        self.dataset_name = dataset_name
        properties = list_aggr_class(dataset_name, entity_type)
        levels = {'aggr_default': 'None'}
        for prop in properties:
            levels[prop] = short_name(prop)
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_default']

    def aggregate_element(self, elto, aggr_level):
        if aggr_level in self.ignored_levels():
            return elto['name']
        else:
            aggr_node = get_aggregation_node(self.dataset_name, elto['id'], aggr_level)
            if len(aggr_node) > 0:
                aggr_cluster = aggr_node[0] # TODO handle multiple cluster for one entity
                return aggr_cluster
            else:
                return 'NO_AGGR_' + self.levels[aggr_level]
