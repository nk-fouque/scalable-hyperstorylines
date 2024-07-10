from .aggregator_sparql import HypergraphAggregatorSPARQL

class HypergraphTimeAggregatorSPARQL(HypergraphAggregatorSPARQL):

    def __init__(self, hyp, entity_type):
        levels = {'aggr_default': 'None',
                  'aggr_day': 'Day',
                  'aggr_month': 'Month',
                  'aggr_year': 'Year',
                  'aggr_year_relative': 'Relative to Year',
                  }
        super().__init__(hyp, levels, entity_type)

    def aggregation_query_part(self, level, var, forced_var=None):
        aggr_var = self.aggregation_var(level, var, forced_var)
        if level in self.ignored_levels():
            return ""
        else:
            if level == 'aggr_day':
                return f"""BIND (CONCAT( STR(YEAR(?{var})), "-",  STR(MONTH(?{var})), "-",  STR(DAY(?{var})) ) AS ?{aggr_var})."""
            if level == 'aggr_month':
                return f"""BIND (CONCAT( STR(YEAR(?{var})), "-",  STR(MONTH(?{var})) ) AS ?{aggr_var})."""
            if level == 'aggr_year':
                return f"""BIND (CONCAT( STR(YEAR(?{var})) ) AS {aggr_var})."""
            if level == 'aggr_year_relative':
                return f"""BIND (CONCAT( STR(MONTH(?{var})), "-",  STR(DAY(?{var})) ) AS ?{aggr_var})."""
        return f"""BIND ("" AS {aggr_var})."""
