class HypergraphAggregatorSPARQL:
    def __init__(self, var, final_var, levels=None, level=0, optional=False, initial_var=None):
        if initial_var is None:
            initial_var = var
        self.var = var
        self.final_var = final_var

        if levels is None:
            self.uri = ''
            self.type = ''
            self.aggregator = None
        else:
            self.uri = levels['uri']
            self.type = levels['type']
            self.optional = optional

            aggr = levels.get('aggr', None)
            color = levels.get('color', None)
            if aggr is not None:
                self.target_var = var + '_' + str(level)
                self.aggregator = HypergraphAggregatorSPARQL(self.target_var, final_var, aggr, level=level + 1,
                                                             initial_var=initial_var)
            else:
                self.target_var = final_var
                self.aggregator = HypergraphAggregatorSPARQL(final_var, initial_var + 'Color', color,
                                                             initial_var=initial_var)

    def get_aggregation_dim_string(self):
        if self.aggregator is None:
            return self.uri
        else:
            return self.uri + '>' + self.aggregator.get_aggregation_dim_string()

    def get_aggregation_query(self):
        if self.type == '':
            return ''
        else:
            select = self.get_aggregation_line()
            label = self.get_label_line()
            if self.aggregator is not None:
                aggr = self.aggregator.get_aggregation_query()
            else:
                aggr = ''
            query = f"""
            {select}
            {label}
            {aggr}
            """
            if self.optional:
                return f"OPTIONAL {{ {query} }}"
            else:
                return query

    def get_aggregation_line(self):
        if self.type == 'time':
            return self.get_aggregation_line_time()
        elif self.type in ['literal', 'property']:
            return self.get_aggregation_line_property()
        elif self.type in ['class']:
            return self.get_aggregation_line_class()
        elif self.type in ['class_statement']:
            return self.get_aggregation_line_timed_class()
        else:
            return ""

    def get_label_line(self):
        if self.type in ['time', 'literal']:
            return self.get_label_line_literal()
        elif self.type in ['property', 'class', 'class_statement']:
            return self.get_label_line_class()
        else:
            return ""

    def get_aggregation_line_time(self):
        if self.uri == 'aggr_day':
            return f"""BIND( CONCAT( STR(YEAR(?{self.var})), "-", IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})) , "-",  IF( STRLEN(STR(DAY(?{self.var}))) < 2, "0",""), STR(DAY(?{self.var})) ) AS ?{self.target_var})."""
        if self.uri == 'aggr_month':
            return f"""BIND( CONCAT( STR(YEAR(?{self.var})), "-",  IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})) ) AS ?{self.target_var})."""
        if self.uri == 'aggr_year':
            return f"""BIND( CONCAT( STR(YEAR(?{self.var})) ) AS ?{self.target_var})."""
        if self.uri == 'aggr_year_relative':
            return f"""BIND( CONCAT( IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})), "-",  IF( STRLEN(STR(DAY(?{self.var}))) < 2, "0",""), STR(DAY(?{self.var})) ) AS ?{self.target_var})."""
        else:
            return f"""BIND ("" AS {self.target_var})."""

    def get_aggregation_line_timed_property(self):
        return f"""
        ?{self.var}_statement a rdf:Statement.
        ?{self.var}_statement rdf:subject ?{self.var}.
        ?{self.var}_statement rdf:predicate ?{self.uri}.
        FILTER NOT EXISTS {{ 
            ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.var}_start. 
            FILTER (?{self.var}_start > ?x)
        }}
        FILTER NOT EXISTS {{ 
            ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.var}_end. 
            FILTER (?{self.var}_end < ?x)
        }}
        ?{self.var}_statement rdf:object ?{self.target_var}.
        """

    def get_aggregation_line_property(self):
        return f"""?{self.var} <{self.uri}> ?{self.target_var}."""

    def get_aggregation_line_timed_class(self):
        return f"""
        ?{self.var}_statement a rdf:Statement.
        ?{self.var}_statement rdf:subject ?{self.var}.
        FILTER NOT EXISTS {{ 
            ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.var}_start. 
            FILTER (?{self.var}_start > ?x)
        }}
        FILTER NOT EXISTS {{ 
            ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.var}_end. 
            FILTER (?{self.var}_end < ?x)
        }}
        ?{self.var}_statement rdf:object ?{self.target_var}. ?{self.target_var} a <{self.uri}>.
        """

    def get_aggregation_line_class(self):
        return f"""?{self.var} [] ?{self.target_var}. ?{self.target_var} a <{self.uri}>."""

    def get_label_line_literal(self):
        return f"BIND (?{self.target_var} AS ?{self.target_var}Label)."

    def get_label_line_class(self):
        return f"""
        OPTIONAL {{ ?{self.target_var} rdfs:label ?{self.target_var}LabelOp.}}
        BIND ( COALESCE(?{self.target_var}LabelOp, ?{self.target_var}) AS ?{self.target_var}Label)
        """
