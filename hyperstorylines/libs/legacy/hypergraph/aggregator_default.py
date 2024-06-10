from .aggregator import HypergraphAggregator


class HypergraphDefaultAggregator(HypergraphAggregator):

    def __init__(self, hyp, entity_type):
        levels = {'aggr_default': 'None'}
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_default']

    def aggregate_element(self, elto, aggr_level):
        return elto['name']
