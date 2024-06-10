from hyperstorylines.libs.hypergraph.aggregator_sparql import HypergraphAggregatorSPARQL


class HypergraphDefaultAggregatorSPARQL(HypergraphAggregatorSPARQL):

    def __init__(self, hyp, entity_type):
        levels = {'aggr_default': 'None'}
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_default']

    def aggregation_query_part(self, level, var, forced_var=None):
        return ""