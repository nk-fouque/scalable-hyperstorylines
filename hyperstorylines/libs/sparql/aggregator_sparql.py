import copy


class HypergraphAggregatorSPARQL:

    def __init__(self, hyp, levels, entity_type):
        self.hypergraph = copy.deepcopy(hyp)
        self.levels = levels
        self.entity_type = entity_type

    def ignored_levels(self):
        return ['aggr_default']

    def aggregation_query_part(self, level, var, forced_var=None):
        if level in self.ignored_levels():
            return ""
        else:
            return ""  # Change this part in your aggregator

    def aggregation_var(self, level, var, forced_var=None):
        if level in self.ignored_levels():
            return ""
        else:
            if forced_var is None:
                return f"?{var}_aggr"
            else:
                return f"?{forced_var}"
