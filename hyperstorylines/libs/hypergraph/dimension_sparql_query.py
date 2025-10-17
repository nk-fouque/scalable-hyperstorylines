from hyperstorylines.libs.hypergraph.aggregator_sparql_query import HypergraphAggregatorSPARQL
from hyperstorylines.libs.sparql.query_builder import select_variable


class HypergraphDimensionSPARQL:
    def __init__(self, var, levels, optional=False, aggr_suffix='_aggr', user_knowledge=False, aggr_var=None):
        self.var = var

        self.uri = levels['uri']
        self.id = levels.get('id', levels['uri'])
        self.type = levels['type']
        self.order = levels.get('order', None)
        self.from_ = levels.get('from', None)
        self.to_ = levels.get('to', None)
        self.optional = levels.get('optional', False) or optional
        self.map_dim = None

        self.property_filters = []
        for i, filt in enumerate(levels.get('property_filters', [])):
            aggregator = HypergraphAggregatorSPARQL(var, var + '_f_' + str(i), filt)
            self.property_filters.append(aggregator)

        aggr = levels.get('aggr', None)
        if aggr_var is None: aggr_var = var + aggr_suffix
        if aggr is not None:
            self.aggregator = HypergraphAggregatorSPARQL(var, aggr_var, aggr, user_knowledge=user_knowledge)
        else:
            aggr = levels.get('color', None)
            if aggr is not None:
                self.aggregator = HypergraphAggregatorSPARQL(var, var + '_color', aggr)
            else:
                aggr = levels.get('maps', None)
                self.aggregator = HypergraphAggregatorSPARQL(var, var + '_map', aggr)
                if aggr is not None:
                    self.map_dim = aggr['id']

    def get_select_query(self, **kwargs):
        select = self.select_variable(**kwargs)

        date_query = ''
        if self.type == 'date':
            date_filters = []
            if self.from_ is not None:
                date_filters.append(f'?x >= "{self.from_}"^^xsd:dateTime')
            if self.to_ is not None:
                date_filters.append(f'?x <= "{self.to_}"^^xsd:dateTime')
            date_query_filter = ' && '.join(date_filters)
            if date_query_filter != '':
                date_query = f'FILTER ({date_query_filter}).'

        property_filters = [f.get_aggregation_query(**kwargs) for f in self.property_filters]
        filters_queries = "} UNION {".join(property_filters)
        if len(property_filters) > 1:
            filters_queries = '{' + filters_queries + '}'

        if kwargs.get('no_aggr', False):
            aggr = ''
        else:
            aggr = self.aggregator.get_aggregation_query(**kwargs)

        if self.optional:
            return f"""
            OPTIONAL {{
            {select}
            {filters_queries}
            {aggr}
            }}
            """
        else:
            return f"""
            {select}
            {date_query}
            {filters_queries}
            {aggr}
            """

    def get_dim_map(self):
        if self.map_dim is not None:
            return self.map_dim
        elif self.aggregator is not None:
            return self.aggregator.get_dim_map()
        else:
            return None

    def select_variable(self, **kwargs):
        return select_variable(self.var, self.uri, self.type, kwargs.get('no_label', False))
