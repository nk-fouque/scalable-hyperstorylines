from .aggregator import HypergraphAggregator
from ..sparql.data_builder import short_name
from ..sparql.query_builder import list_aggr_property


class HypergraphSPARQLPropertyAggregator(HypergraphAggregator):

    def __init__(self, hyp, entity_type, dataset_name):
        levels = {'aggr_default': 'None'}
        properties = list_aggr_property(dataset_name, entity_type)
        levels = {'aggr_default': 'None'}
        for prop in properties:
            levels[prop] = short_name(prop)
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_default']

    def aggregate_element(self, elto, aggr_level):
        return elto['name']
