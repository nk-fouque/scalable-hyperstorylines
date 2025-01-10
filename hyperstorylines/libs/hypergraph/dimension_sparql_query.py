from hyperstorylines.libs.hypergraph.aggregator_sparql_query import HypergraphAggregatorSPARQL
from hyperstorylines.libs.sparql.query_builder import select_variable


class HypergraphDimensionSPARQL:
    def __init__(self, var, levels, optional=False, aggr_suffix='_aggr', user_knowledge=False):
        self.var = var

        self.uri = levels['uri']
        self.type = levels['type']
        self.order = levels.get('order', None)
        self.from_ = levels.get('from', None)
        self.to_ = levels.get('to', None)
        self.optional = levels.get('optional', False) or optional
        aggr = levels.get('aggr', None)
        if aggr is not None:
            self.aggregator = HypergraphAggregatorSPARQL(var, var + aggr_suffix, aggr, user_knowledge=user_knowledge)
        else:
            aggr = levels.get('color', None)
            if aggr is not None:
                self.aggregator = HypergraphAggregatorSPARQL(var, var + '_color', aggr)
            else:
                self.aggregator = HypergraphAggregatorSPARQL(var, var + aggr_suffix, None,
                                                             user_knowledge=user_knowledge)

    def get_select_query(self):
        select = select_variable(self.var, self.uri, self.type)

        date_query = ''
        if self.type == 'date':
            date_filters = []
            if self.from_ is not None:
                date_filters.append(f'?x > "{self.from_}"^^xsd:dateTime')
            if self.to_ is not None:
                date_filters.append(f'?x < "{self.to_}"^^xsd:dateTime')
            date_query_filter = ' && '.join(date_filters)
            if date_query_filter != '':
                date_query = f'FILTER ({date_query_filter}).'

        aggr = self.aggregator.get_aggregation_query()
        query = f"""
        {select}
        {date_query}
        {aggr}
        """
        if self.optional:
            return f"OPTIONAL {{ {query} }}"
        else:
            return query
