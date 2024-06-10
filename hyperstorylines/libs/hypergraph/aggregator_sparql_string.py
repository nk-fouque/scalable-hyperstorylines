from .aggregator_sparql import HypergraphAggregatorSPARQL
from hyperstorylines.libs.sparql.data_builder import short_name
from hyperstorylines.libs.sparql.query_builder import list_aggr_property


class HypergraphLiteralAggregatorSPARQL(HypergraphAggregatorSPARQL):

    def __init__(self, hyp, entity_type, dataset_name):
        levels = {'aggr_default': 'None'}
        # properties = list_aggr_property(dataset_name, entity_type)
        # for prop in properties:
        #     levels[prop] = short_name(prop)
        super().__init__(hyp, levels, entity_type)

    def aggregation_query_part(self, level, var, forced_var=None):
        return ""
