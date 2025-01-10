from hyperstorylines.libs.sparql.data_builder import short_name


class HypergraphAggregatorSPARQL:
    def __init__(self, var, final_var, levels=None, level=0, optional=True, initial_var=None, user_knowledge=False):
        if initial_var is None:
            initial_var = var
        self.var = var
        self.final_var = final_var
        self.user_knowledge = user_knowledge

        if levels is None:
            self.uri = ''
            self.type = ''
            self.aggregator = None
            self.target_var = var + '_aggr'
        else:
            self.uri = levels['uri']
            self.type = levels['type']
            self.optional = levels.get('optional', optional)

            aggr = levels.get('aggr', None)
            color = levels.get('color', None)
            if aggr is not None:
                self.target_var = var + '_' + str(level)
                self.aggregator = HypergraphAggregatorSPARQL(self.target_var, final_var, aggr, level=level + 1,
                                                             initial_var=initial_var, optional=optional,
                                                             user_knowledge=user_knowledge)
            else:
                self.target_var = final_var
                self.aggregator = HypergraphAggregatorSPARQL(final_var, initial_var + '_color', color,
                                                             initial_var=initial_var, optional=optional)

    def get_aggregation_dim_string(self):
        if self.aggregator is None:
            return self.uri
        else:
            return self.uri + '>' + self.aggregator.get_aggregation_dim_string()

    def get_aggregation_query(self):
        if self.type == '':
            if self.user_knowledge:
                user_knowledge = self.get_aggregation_line_user_knowledge()
                return f"""
                OPTIONAL {{
                    {user_knowledge}
                }}
                BIND( COALESCE(?{self.target_var}Op, ?{self.target_var}Us, ?{self.var}) AS ?{self.target_var}).
                BIND( IF( BOUND(?{self.target_var}Op), 
                            ?{self.target_var}OpLabel, 
                            IF( BOUND(?{self.target_var}Us), 
                                ?{self.target_var}UsLabel, 
                                ?{self.var}Label)
                        ) AS ?{self.target_var}Label ).
                """
            else:
                return ''
        else:
            if self.aggregator is not None:
                aggr = self.aggregator.get_aggregation_query()
            else:
                aggr = ''
            if self.optional:
                select = self.get_aggregation_line(self.target_var + 'Op')
                label = self.get_label_line(self.target_var + 'Op')
                user_knowledge = self.get_aggregation_line_user_knowledge()
                query = f"""
                OPTIONAL {{ 
                        {select} 
                        {label}
                    }}
                {user_knowledge}
                BIND( COALESCE(?{self.target_var}Op, ?{self.target_var}Us, ?{self.var}) AS ?{self.target_var}).
                BIND( IF( BOUND(?{self.target_var}Op), 
                            ?{self.target_var}OpLabel, 
                            IF( BOUND(?{self.target_var}Us), 
                                ?{self.target_var}UsLabel, 
                                ?{self.var}Label)
                        ) AS ?{self.target_var}Label ).
                {aggr}
                """
                return query
            #
            #  BIND( COALESCE(?{self.target_var}Op, ?{self.var}) AS ?{self.target_var}). FOR REDUCTION TO PREVIOUS VARIABLE.
            #  BIND( COALESCE(?{self.target_var}Op, IRI(CONCAT("no_aggr_{self.uri}_node_", STR(?{self.var}), STR(?n) )) ) AS ?{self.target_var}). FOR ONE PER ENTITY PER SCENE
            #  BIND( COALESCE(?{self.target_var}Op, IRI(CONCAT("no_aggr_{self.uri}_node_", STR(?{self.var}) )) ) AS ?{self.target_var}). FOR ONE PER ENTITY
            #  BIND( COALESCE(?{self.target_var}Op,<no_aggr_{self.uri}>) AS ?{self.target_var}). FOR ONE BIG GROUP
            else:
                select = self.get_aggregation_line()
                label = self.get_label_line()
                query = f"""
                {select}
                {label}
                {aggr}
                """
                return query

    def get_aggregation_line(self, target_var=None):
        if target_var is None: target_var = self.target_var
        if self.type == 'time':
            return self.get_aggregation_line_time()
        elif self.type in ['literal', 'property']:
            return self.get_aggregation_line_property(target_var)
        elif self.type in ['class']:
            return self.get_aggregation_line_class(target_var)
        elif self.type in ['class_statement']:
            return self.get_aggregation_line_timed_class(target_var)
        elif self.type in ['property_statement']:
            return self.get_aggregation_line_timed_property(target_var)
        elif self.type in ['property_skos']:
            return self.get_aggregation_line_property_skos(target_var)
        elif self.type in ['skos']:
            return self.get_aggregation_line_skos_concept(target_var)
        else:
            return ""

    def get_label_line(self, target_var=None):
        if target_var is None: target_var = self.target_var
        if self.type in ['time', 'literal']:
            return self.get_label_line_literal(target_var)
        elif self.type in ['property', 'class', 'class_statement', 'property_statement', 'skos']:
            return self.get_label_line_uri(target_var)
        else:
            return ""

    def get_aggregation_line_user_knowledge(self):
        if self.user_knowledge:
            return f"""
            OPTIONAL {{
            ?{self.var} <http://hyperstorylines.com/func/userKnowledgeGroup> ?{self.target_var}Us.
            ?{self.target_var}Us rdfs:label ?{self.target_var}UsLabel.
            }}
            """
        else:
            return ''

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

    def get_aggregation_line_timed_property(self, target_var):
        return f"""
        ?{self.var}_statement a rdf:Statement.
        ?{self.var}_statement rdf:subject ?{self.var}.
        ?{self.var}_statement rdf:predicate <{self.uri}>.
        ?{self.var}_statement rdf:object ?{target_var}.
        OPTIONAL {{
        ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.var}_start
        }}
        FILTER (!BOUND(?{self.var}_start) || ?{self.var}_start < ?x)
        OPTIONAL {{ 
        ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.var}_end. 
        }}
        FILTER (!BOUND(?{self.var}_end) || ?{self.var}_end > ?x)
        """

    def get_aggregation_line_property(self, target_var):
        return f"""?{self.var} <{self.uri}> ?{target_var}."""

    def get_aggregation_line_property_skos(self, target_var):
        return f"""?{self.var} <{self.uri}> ?{target_var}. ?n a skos:Concept."""

    def get_aggregation_line_skos_concept(self, target_var):
        depth = int(self.uri.split('_depth_')[-1])
        query_part = f"""
        ?{self.var} skos:inScheme ?scheme.
        ?{self.var}TopConcept skos:topConceptOf ?scheme.
        {{
        ?{self.var} skos:broader{{0, {depth}}}  ?{self.var}TopConcept.
        BIND (?{self.var} AS ?{target_var})
        }} UNION {{
        ?{self.var} skos:broader+ ?{target_var}.
        ?{target_var} skos:broader{{{depth}}} ?{self.var}TopConcept.
        }}"""
        return query_part

    def get_aggregation_line_timed_class(self, target_var):
        return f"""
        ?{self.var}_statement a rdf:Statement.
        ?{self.var}_statement rdf:subject ?{self.var}.
        ?{self.var}_statement rdf:object ?{target_var}. ?{target_var} a <{self.uri}>.
        OPTIONAL {{
        ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.var}_start
        }}
        FILTER (!BOUND(?{self.var}_start) || ?{self.var}_start < ?x)
        OPTIONAL {{ 
        ?{self.var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.var}_end. 
        }}
        FILTER (!BOUND(?{self.var}_end) || ?{self.var}_end > ?x)
        """

    def get_aggregation_line_class(self, target_var):
        return f"""?{self.var} [] ?{target_var}. ?{target_var} a <{self.uri}>."""

    def get_label_line_literal(self, target_var):
        return f"BIND (?{target_var} AS ?{target_var}Label)."

    def get_label_line_uri(self, target_var):
        return f"""
        OPTIONAL {{ ?{target_var} rdfs:label ?{target_var}LabelOp.}}
        BIND ( COALESCE(?{target_var}LabelOp, ?{target_var}) AS ?{target_var}Label)
        """
