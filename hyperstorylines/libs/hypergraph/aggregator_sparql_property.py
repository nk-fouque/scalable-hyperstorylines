from .aggregator_sparql import HypergraphAggregatorSPARQL
from hyperstorylines.libs.sparql.data_builder import short_name
from hyperstorylines.libs.sparql.query_builder import list_aggr_property


class HypergraphPropertyNodeAggregatorSPARQL(HypergraphAggregatorSPARQL):

    def __init__(self, hyp, entity_type, dataset_name):
        self.dataset_name = dataset_name
        properties = list_aggr_property(dataset_name, entity_type)
        levels = {'aggr_default': 'None'}
        for prop in properties:
            levels[prop] = short_name(prop)
        super().__init__(hyp, levels, entity_type)

    def aggregation_query_part(self, level, var, forced_var=None, add_query=""):
        aggr_var = self.aggregation_var(level, var, forced_var)
        aggr_var_label = aggr_var + 'Label'
        if level in self.ignored_levels():
            return ""
        else:
            return f"""
            OPTIONAL {{  
                ?{var} <{level}> ?{aggr_var}.
                OPTIONAL {{
                    ?{aggr_var} rdfs:label ?{aggr_var_label} .
                }}
                {add_query}
            }}"""
        return f"""BIND ("" AS {aggr_var})."""



