class HypergraphAggregatorSPARQL:
    def __init__(self, var, aggr_var, levels, aggregator_types):
        self.var = var
        self.aggr_var = aggr_var
        self.levels = levels
        self.aggregator_types = aggregator_types

    def get_aggregation_query(self, add_query="", no_optional=False):
        optional = 'time' not in self.aggregator_types and not no_optional

        if len(self.levels) > 0:
            result = ""
            # if optional:
            #     result += "OPTIONAL {" # TODO Performance chokepoint
            for idx, (level, typ) in enumerate(zip(self.levels, self.aggregator_types)):
                if idx == 0:
                    var = self.var
                else:
                    var = self.var + str(idx)
                if idx == len(self.levels) - 1:
                    aggr_var = self.aggr_var
                else:
                    aggr_var = self.var + str(idx + 1)
                result += self.get_aggregation_line(typ, level, var, aggr_var) + '\n'
            result += self.get_label_line(typ)  # Gets the last "typ" from the loop
            result += add_query
            # if optional:
            #     result += "}" # TODO Performance chokepoint
            return result
        else:
            return ''

    def get_aggregation_line(self, aggr_type, level, var, aggr_var):
        if aggr_type == 'time':
            return self.get_aggregation_line_time(level, var, aggr_var)
        elif aggr_type in ['literal', 'property']:
            return self.get_aggregation_line_property(level, var, aggr_var)
        elif aggr_type in ['uri']:
            return self.get_aggregation_line_uri(level, var, aggr_var)

    def get_label_line(self, aggr_type):
        if aggr_type in ['time', 'literal']:
            return self.get_label_line_literal()
        elif aggr_type in ['property', 'uri']:
            return self.get_label_line_uri()
        else:
            return ""

    def get_aggregation_line_time(self, level, var, aggr_var):
        if level == 'aggr_day':
            return f"""BIND( CONCAT( STR(YEAR(?{var})), "-", IF( STRLEN(STR(MONTH(?{var}))) < 2, "0",""), STR(MONTH(?{var})) , "-",  IF( STRLEN(STR(DAY(?{var}))) < 2, "0",""), STR(DAY(?{var})) ) AS ?{aggr_var})."""
        if level == 'aggr_month':
            return f"""BIND( CONCAT( STR(YEAR(?{var})), "-",  IF( STRLEN(STR(MONTH(?{var}))) < 2, "0",""), STR(MONTH(?{var})) ) AS ?{aggr_var})."""
        if level == 'aggr_year':
            return f"""BIND( CONCAT( STR(YEAR(?{var})) ) AS ?{aggr_var})."""
        if level == 'aggr_year_relative':
            return f"""BIND( CONCAT( IF( STRLEN(STR(MONTH(?{var}))) < 2, "0",""), STR(MONTH(?{var})), "-",  IF( STRLEN(STR(DAY(?{var}))) < 2, "0",""), STR(DAY(?{var})) ) AS ?{aggr_var})."""
        else:
            return f"""BIND ("" AS {aggr_var})."""

    def get_aggregation_line_property(self, level, var, aggr_var):
        return f"""?{var} <{level}> ?{aggr_var}."""

    def get_aggregation_line_uri(self, level, var, aggr_var):
        return f"""?{var} [] ?{aggr_var}. ?{aggr_var} a <{level}>."""

    def get_label_line_literal(self):
        return f"BIND (?{self.aggr_var} AS ?{self.aggr_var}Label)."
        # return ""

    def get_label_line_uri(self):
        return f"OPTIONAL {{?{self.aggr_var} rdfs:label ?{self.aggr_var}Label.}}"
