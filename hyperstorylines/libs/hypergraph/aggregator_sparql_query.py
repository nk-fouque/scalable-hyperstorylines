from hyperstorylines.libs.sparql.query_manager import iri_or_literal


class HypergraphAggregatorSPARQL:
    def __init__(self, var, final_var, levels=None, level=0, optional=True, initial_var=None, user_knowledge=False):
        if initial_var is None:
            initial_var = var
        self.var = var
        self.final_var = final_var
        self.aggregator = None
        self.map_dim = None

        self.property_filters = []

        if levels is None:
            self.uri = ''
            self.type = ''
            self.target_var = var + '_aggr'
            self.optional = False
            self.filter = None
        else:
            self.uri = levels['uri']
            self.type = levels['type']
            self.optional = levels.get('optional', optional)
            self.filter = levels.get('filtered', None)

            aggr = levels.get('aggr', None)
            color = levels.get('color', None)
            maps = levels.get('maps', None)
            if aggr is not None:
                self.target_var = var + '_' + str(level)
                self.aggregator = HypergraphAggregatorSPARQL(self.target_var, final_var, aggr, level=level + 1,
                                                             initial_var=initial_var, optional=optional,
                                                             user_knowledge=user_knowledge)
            else:
                self.target_var = final_var
                if color is not None:
                    self.aggregator = HypergraphAggregatorSPARQL(final_var, initial_var + '_color', color,
                                                                 initial_var=initial_var, optional=optional)
                elif maps is not None:
                    self.aggregator = HypergraphAggregatorSPARQL(final_var, initial_var + '_map', maps,
                                                                 initial_var=initial_var, optional=optional)
                    self.map_dim = maps['id']

            for i, filt in enumerate(levels.get('property_filters', [])):
                aggregator = HypergraphAggregatorSPARQL(self.target_var, self.target_var + '_f_' + str(i), filt)
                self.property_filters.append(aggregator)

    def get_dim_map(self):
        if self.map_dim is not None:
            return self.map_dim
        elif self.aggregator is not None:
            return self.aggregator.get_dim_map()
        else:
            return None

    def get_aggregation_dim_string(self):
        if self.aggregator is None:
            return self.uri
        else:
            return self.uri + '>' + self.aggregator.get_aggregation_dim_string()

    def get_aggregation_query(self, **kwargs):
        property_filters = [f.get_aggregation_query(**kwargs) for f in self.property_filters]
        filters_queries = "} UNION {".join(property_filters)
        if len(property_filters) > 1:
            filters_queries = '{' + filters_queries + '}'

        if self.aggregator is not None:
            aggr = self.aggregator.get_aggregation_query()
        else:
            aggr = ''
        if self.optional:
            select = self.get_aggregation_line(self.target_var, **kwargs)
            label = self.get_label_line(self.target_var)
            if select != "":
                bound = f"FILTER (BOUND(?{self.var}))"
            else:
                bound = ""
            query = f"""
            OPTIONAL {{ 
                    {bound}
                    {select} 
                    {label}
                    {filters_queries}
                    {aggr}
                }}
            """
            return query
        else:
            select = self.get_aggregation_line(self.target_var, **kwargs)
            label = self.get_label_line(self.target_var)
            if select != "":
                bound = f"FILTER (BOUND(?{self.var}))"
            else:
                bound = ""
            query = f"""
            {bound}
            {select}
            {label}
            {filters_queries}
            {aggr}
            """
            return query

    def get_aggregation_line(self, target_var=None, **kwargs):
        if target_var is None: target_var = self.target_var
        if self.type == 'time':
            return self.get_aggregation_line_time()
        elif self.type in ['literal', 'property', 'property_geonames', 'geojson']:
            return self.get_aggregation_line_property(target_var, **kwargs)
        elif self.type in ['class']:
            return self.get_aggregation_line_class(target_var, **kwargs)
        elif self.type in ['class_statement']:
            return self.get_aggregation_line_timed_class(target_var, **kwargs)
        elif self.type in ['property_statement']:
            return self.get_aggregation_line_timed_property(target_var, **kwargs)
        elif self.type in ['property_skos']:
            return self.get_aggregation_line_property_skos(target_var, **kwargs)
        elif self.type in ['skos']:
            return self.get_aggregation_line_skos_concept(target_var, **kwargs)
        else:
            return ""

    def get_label_line(self, target_var=None, **kwargs):
        if kwargs.get('no_label', False): return ""
        if target_var is None: target_var = self.target_var
        if self.type in ['time', 'literal']:
            return self.get_label_line_literal(target_var)
        elif self.type in ['property', 'class', 'class_statement', 'property_statement', 'skos', 'property_geonames',
                           'geojson']:
            return self.get_label_line_uri(target_var)
        else:
            return ""

    def get_aggregation_line_time(self, **kwargs):
        if self.uri == 'aggr_day':
            query_part = f"""BIND( CONCAT( STR(YEAR(?{self.var})), "-", IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})) , "-",  IF( STRLEN(STR(DAY(?{self.var}))) < 2, "0",""), STR(DAY(?{self.var})) ) AS ?{self.target_var})."""
        elif self.uri == 'aggr_month':
            query_part = f"""BIND( CONCAT( STR(YEAR(?{self.var})), "-",  IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})) ) AS ?{self.target_var})."""
        elif self.uri == 'aggr_year':
            query_part = f"""BIND( CONCAT( STR(YEAR(?{self.var})) ) AS ?{self.target_var})."""
        elif self.uri == 'aggr_year_relative':
            query_part = f"""BIND( CONCAT( IF( STRLEN(STR(MONTH(?{self.var}))) < 2, "0",""), STR(MONTH(?{self.var})), "-",  IF( STRLEN(STR(DAY(?{self.var}))) < 2, "0",""), STR(DAY(?{self.var})) ) AS ?{self.target_var})."""
        else:
            query_part = f"""BIND ("" AS {self.target_var})."""
        if self.filter is not None:
            query_part += f"""FILTER (?{self.target_var} = {iri_or_literal(self.filter)})"""
        return query_part

    def get_aggregation_line_timed_property(self, target_var, **kwargs):
        if self.filter is not None:
            filter_value = f"VALUES ?{target_var} {{ {iri_or_literal(self.filter)} }}."
        else:
            filter_value = ""

        x_select = kwargs.get('x_select', "")
        x_var = 'x_' + target_var
        if x_select != "":
            x_filter = f"""
            {x_select.replace('?x', '?' + x_var)}
            OPTIONAL {{
            ?{self.target_var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.target_var}_start
            }}
            FILTER (!BOUND(?{self.target_var}_start) || ?{self.target_var}_start <= ?{x_var})
            OPTIONAL {{ 
            ?{self.target_var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.target_var}_end. 
            }}
            FILTER (!BOUND(?{self.target_var}_end) || ?{self.target_var}_end >= ?{x_var})
            """
        else:
            x_filter = ""

        query_part = f"""
        ?{self.target_var}_statement a rdf:Statement.
        ?{self.target_var}_statement rdf:subject ?{self.var}.
        ?{self.target_var}_statement rdf:predicate <{self.uri}>.
        {filter_value}
        ?{self.target_var}_statement rdf:object ?{target_var}.
        {x_filter}
        """
        return query_part

    def get_aggregation_line_property(self, target_var, **kwargs):
        if self.filter is not None:
            filter_value = f"VALUES ?{target_var} {{ {iri_or_literal(self.filter)} }}."
        else:
            filter_value = ""

        return f"""{filter_value} ?{self.var} <{self.uri}> ?{target_var}."""

    def get_aggregation_line_property_skos(self, target_var, **kwargs):
        if self.filter is not None:
            filter_value = f"VALUES ?{target_var} {{ {iri_or_literal(self.filter)} }}."
        else:
            filter_value = ""

        return f"""{filter_value} ?{self.var} <{self.uri}> ?{target_var}. ?n a skos:Concept."""

    def get_aggregation_line_skos_concept(self, target_var, **kwargs):
        if self.filter is not None:
            query_part = f"""
            ?{self.var} skos:broader* {iri_or_literal(self.filter)}.
            BIND ( {iri_or_literal(self.filter)} AS ?{target_var} ).
            """
        else:
            depth = int(self.uri.split('_depth_')[-1])
            query_part = f"""
            ?{self.var} skos:inScheme ?scheme.
            ?{self.target_var}TopConcept skos:inScheme ?scheme.
            ?{self.target_var}TopConcept skos:topConceptOf ?scheme.
            {{
            FILTER EXISTS {{?{self.var} skos:broader{{0, {depth}}}  ?{self.target_var}TopConcept.}}
            BIND (?{self.var} AS ?{target_var})
            }} UNION {{
            FILTER NOT EXISTS {{?{self.var} skos:topConceptOf ?scheme.}}
            ?{self.var} skos:broader+ ?{target_var}.
            FILTER EXISTS {{?{target_var} skos:broader{{{depth}}} ?{self.target_var}TopConcept.}}
            }}"""
        return query_part

    def get_aggregation_line_timed_class(self, target_var, **kwargs):
        if self.filter is not None:
            filter_value = f"VALUES ?{target_var} {{ {iri_or_literal(self.filter)} }}."
        else:
            filter_value = ""

        x_select = kwargs.get('x_select', "")
        x_var = 'x_' + target_var
        if x_select != "":
            x_filter = f"""
            {x_select.replace('?x', '?' + x_var)}
            OPTIONAL {{
            ?{self.target_var}_statement <http://hyperstorylines.com/func/rdf#propertyStart> ?{self.target_var}_start
            }}
            FILTER (!BOUND(?{self.target_var}_start) || ?{self.target_var}_start <= ?{x_var})
            OPTIONAL {{ 
            ?{self.target_var}_statement <http://hyperstorylines.com/func/rdf#propertyEnd> ?{self.target_var}_end. 
            }}
            FILTER (!BOUND(?{self.target_var}_end) || ?{self.target_var}_end >= ?{x_var})
            """
        else:
            x_filter = ""

        return f"""
        ?{self.target_var}_statement a rdf:Statement.
        ?{self.target_var}_statement rdf:subject ?{self.var}.
        {filter_value}
        ?{self.target_var}_statement rdf:object ?{target_var}. FILTER(ISIRI(?{target_var})) ?{target_var} a <{self.uri}>.
        {x_filter}
        """

    def get_aggregation_line_class(self, target_var, **kwargs):
        if self.filter is not None:
            filter_value = f"VALUES ?{target_var} {{ {iri_or_literal(self.filter)} }}."
        else:
            filter_value = ""

        return f"""{filter_value} ?{self.var} [] ?{target_var}. FILTER(ISIRI(?{target_var})) ?{target_var} a <{self.uri}>."""

    def get_label_line_literal(self, target_var):
        if self.filter is not None:
            return ""
        else:
            # return f"BIND (?{target_var} AS ?{target_var}Label)."
            return ""

    def get_label_line_uri(self, target_var):
        return f"""
        OPTIONAL {{ ?{target_var} rdfs:label ?{target_var}Label.}}
        """
