import re
from SPARQLWrapper import SPARQLWrapper, SPARQLWrapper2, JSON, TURTLE
from urllib.parse import unquote, unquote_plus

from .query_keyword_parser import parse_keywords, generate_search_in_entities

SPARQL_ENDPOINT = 'http://localhost:8890/sparql/'


def iri_or_literal(s):
    if s.startswith('literal_'):
        return unquote_plus(s[8:])
    else:
        return '<' + s + '>'


def dim_iri(dim):
    if dim is None:
        return None
    return '<' + unquote(dim) + '>'


def graph_iri(name):
    return 'http://localhost:8890/' + name


def valid_graphs(graphs):
    return [re.split('/', g)[-1] for g in graphs if 'localhost' in g]


def query_endpoint_smart(query_string, dataset_name=None):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    sparql.setQuery(query_string)
    return sparql.queryAndConvert()


def query_endpoint_base(query_string, dataset_name=None):
    sparql = SPARQLWrapper(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    sparql.setQuery(query_string)
    return sparql.queryAndConvert()


def list_graphs():
    query = "SELECT DISTINCT ?g  WHERE { GRAPH ?g {?s a ?o} }"
    ret = query_endpoint_smart(query)
    graphs = [r.value for r in ret.getValues('g')]
    return valid_graphs(graphs)


def list_time_dimensions(dataset_name):
    query = "SELECT DISTINCT ?p WHERE {[] ?p ?d. FILTER (datatype(?d) = xsd:date)}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('p')]
    return dims


def list_dimensions_classes(dataset_name):
    query = "SELECT DISTINCT ?c WHERE {[] a ?c}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c')]
    return dims


def list_dimensions_uri_properties(dataset_name):
    query = "SELECT DISTINCT ?p WHERE {[] ?p ?l. FILTER (isURI(?l))}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c')]
    return dims


def list_dimensions_literal(dataset_name):
    query = "SELECT DISTINCT ?p WHERE {[] ?p ?l. FILTER (isLiteral(?l))}"
    ret = query_endpoint_smart(query, dataset_name)

    dims = [r.value for r in ret.getValues('p')]
    return dims


def list_dimensions_next_node_classes(dataset_name, agg_dim):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {{[] {iri_or_literal(agg_dim)} ?n}} UNION {{?n a {iri_or_literal(agg_dim)}}}
    ?n ?d ?o.
    ?o a [].
    }}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('d')]
    return dims


def list_dimensions_next_node_literal(dataset_name, agg_dim):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {{[] {iri_or_literal(agg_dim)} ?n}} UNION {{?n a {iri_or_literal(agg_dim)}}}
    ?n ?d ?l.
    FILTER (isLiteral(?l))
    }}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('d')]
    return dims


def list_aggr_class(dataset_name, dimension):
    query = f"""SELECT DISTINCT ?p 
    WHERE {{
    ?s a <{dimension}>. ?s ?p [].
    }}"""
    # print(query)
    ret = query_endpoint_smart(query, dataset_name)

    aggrs = [r.value for r in ret.getValues('p')]
    return aggrs


def list_aggr_property(dataset_name, dimension):
    query = f"""SELECT DISTINCT ?p 
    WHERE {{
    ?s <{dimension}> ?o. 
    ?o ?p [].
    }}"""
    # print(query)
    ret = query_endpoint_smart(query, dataset_name)

    aggrs = [r.value for r in ret.getValues('p')]
    return aggrs


def get_aggregation_node(dataset_name, entity, aggr_property):
    query = f"""SELECT DISTINCT ?oLabel
    WHERE {{  
    BIND (IRI("{entity}") AS ?q).
    BIND (IRI("{aggr_property}") AS ?p).
    ?q ?p ?o.
    OPTIONAL {{ ?o rdfs:label ?oLabelOp }}
    BIND ( COALESCE(?oLabelOp, ?o) AS ?oLabel).
    }}
    """
    # print(query)

    ret = query_endpoint_smart(query, dataset_name)

    aggrs = [r.value for r in ret.getValues('oLabel')]
    return aggrs


def select_variable(var, dim):
    query = dim_iri(dim)
    query_part = f"""
    {{ ?n a {query}. BIND(?n AS ?{var}) }}
    UNION
    {{ ?n [] ?{var}. ?{var} a {query}. }}
    UNION
    {{ ?n {query} ?{var} }}
    OPTIONAL {{ ?{var} rdfs:label ?{var}LabelOp.}}
    BIND ( COALESCE(?{var}LabelOp, ?{var}) AS ?{var}Label)
    """
    return query_part


def filter_entity(entity):
    query = iri_or_literal(entity)
    query_part = f"""
    {{ BIND({query} AS ?n) }}
    UNION
    {{ ?n [] {query} }}
    """
    return query_part

def filter_entity_aggr(entity_query, index):
    entity_query_split = entity_query.split('>')
    dim = iri_or_literal(entity_query_split[1])
    aggr_dim = iri_or_literal(entity_query_split[2])
    entity = iri_or_literal(entity_query_split[3])
    query_part = f"""
    {{
    {{?n [] ?f{index}. ?f{index} a {dim}.}}  UNION {{ ?n {dim} ?f{index}. }}
    ?f{index} {aggr_dim} {entity}.
    }}
    """
    return query_part

def filter_term_entities(term, dim_x, dim_y, dim_z):
    # TODO might be overspec'ed if it's not necessary for the entity to be on one of the selected axes
    select_x = select_variable('x2', dim_x)
    select_y = select_variable('y2', dim_y)
    select_z = select_variable('z2', dim_z)

    query_part = f"""
    {{
    {select_x} {select_y} {select_z}
    FILTER (
    CONTAINS(LCASE(STR(?x2Label)), "{str.lower(term)}") ||
    CONTAINS(LCASE(STR(?y2Label)), "{str.lower(term)}") ||
    CONTAINS(LCASE(STR(?z2Label)), "{str.lower(term)}")
    )}}
    """
    return query_part


def filter_term_sources(term):
    query_part = f"""
    {{?n [] ?s. BIND ("{str.lower(term)}" AS ?term). FILTER (DATATYPE(?s) = xsd:string && CONTAINS(LCASE(STR(?s)), ?term))}}
    """
    return query_part


def get_edges_query(dim_x, dim_y, dim_z, optional_dims,
                    aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
                    color_y,
                    filtered_entities, filtered_aggr_entities,
                    terms_for_entities, terms_for_relationships):
    select_x = select_variable('x', dim_x)
    select_y = select_variable('y', dim_y)
    select_z = select_variable('z', dim_z)

    aggr_var_y = aggregator_y.aggregation_var(aggr_y, 'y')
    aggr_variables = [
        aggregator_x.aggregation_var(aggr_x, 'x'),
        aggr_var_y,
        aggregator_z.aggregation_var(aggr_z, 'z'),
    ]
    if aggr_var_y != '':
        var_color = aggr_var_y if aggr_var_y != '' else 'y'
        aggr_variables += [aggregator_y.aggregation_var(color_y, var_color, 'yColor')]
        aggr_y_query = aggregator_y.aggregation_query_part(aggr_y, 'y',
                                                           add_query=aggregator_y.aggregation_query_part(color_y, var_color, 'yColor'))
    else:
        aggr_y_query = aggregator_y.aggregation_query_part(color_y, 'y', 'yColor')
    aggr_variables_q = ' '.join(f"?{var} ?{var}Label" for var in aggr_variables if var != '')

    # Create a variable and selection query for each optional dimension
    variable_optional = ""
    select_optional = ""
    if optional_dims is not None:
        for idx, dim in enumerate(optional_dims):
            var = 'dim' + str(idx)
            variable_optional += f"?{var} ?{var}Label"
            select_optional += "OPTIONAL {" + select_variable(var, dim) + "}"

    # Create a line querying for specific entity in any dimension
    entity_queries = [filter_entity(entity) for entity in filtered_entities]
    filtered_entities_query = "UNION".join(entity_queries)

    aggr_entity_queries = [filter_entity_aggr(entity, i) for i, entity in enumerate(filtered_aggr_entities)]
    filtered_aggr_entities_query = "UNION".join(aggr_entity_queries)

    # Create a line querying for term in the label of entities in any dimension
    # terms_queries = [filter_term_entities(term, dim_x, dim_y, dim_z) for term in terms_for_entities]
    # filtered_terms_query = "UNION".join(terms_queries)
    terms_entities_query = parse_keywords(terms_for_entities)
    # print(terms_entities_query)
    if len(terms_entities_query) > 0:
        filtered_terms_query = generate_search_in_entities(terms_entities_query, 0)
    else:
        filtered_terms_query = ""

    # Create a line querying for term in the properties that lead to strings
    varTerm = ""
    if terms_for_relationships is not None:
        if len(terms_for_relationships) > 0:
            varTerm = "?term"
    terms_queries_relationships = [filter_term_sources(term) for term in terms_for_relationships]
    filtered_terms_sources_query = "UNION".join(terms_queries_relationships)

    # ASSEMBLING ALL QUERY PARTS IN ORDER
    query = f"""
        SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel {variable_optional} {varTerm}  {aggr_variables_q}
        WHERE {{
            {filtered_terms_query}
            {filtered_terms_sources_query}
            {select_y}
            {filtered_aggr_entities_query}
            {filtered_entities_query}
            {aggr_y_query}
            {select_x}
            {aggregator_x.aggregation_query_part(aggr_x, 'x')}
            OPTIONAL {{ {select_z} {aggregator_z.aggregation_query_part(aggr_z, 'z')} }}
            {select_optional}
            }} ORDER BY ?x
        """
    return query


def forced_edge_query(query):
    return f"""{{ BIND(IRI("{query}") AS ?n) }}"""


def get_nested_query(dim_x, dim_y, dim_z,
                     aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
                     color_y, optional_dims, scene_x):
    select_x = select_variable('x', dim_x)
    select_y = select_variable('y', dim_y)
    select_z = select_variable('z', dim_z)

    aggr_var_y = aggregator_y.aggregation_var(aggr_y, 'y')
    aggr_variables = [
        aggr_var_y,
        aggregator_z.aggregation_var(aggr_z, 'z'),
    ]
    if aggr_var_y != '':
        var_color = aggr_var_y if aggr_var_y != '' else 'y'
        aggr_variables += [aggregator_y.aggregation_var(color_y, var_color, 'yColor')]
        aggr_y_query = aggregator_y.aggregation_query_part(aggr_y, 'y',
                                                           add_query=aggregator_y.aggregation_query_part(color_y, 'y', 'yColor'))
    else:
        aggr_y_query = aggregator_y.aggregation_query_part(color_y, 'y', 'yColor')
    aggr_variables_q = ' '.join(f"?{var} ?{var}Label" for var in aggr_variables if var != '')

    variable_optional = ""
    select_optional = ""
    if optional_dims is not None:
        for idx, dim in enumerate(optional_dims):
            var = 'dim' + str(idx)
            variable_optional += f"?{var} ?{var}Label"
            select_optional += "OPTIONAL {" + select_variable(var, dim) + "}"

    aggr_x_var = aggregator_x.aggregation_var(aggr_x, 'x')
    if aggr_x_var != "":
        x_aggr_value = iri_or_literal(scene_x)
        if x_aggr_value.startswith('aggr_'):
            x_aggr_value = x_aggr_value[5:]
        aggr_x_query_part = aggregator_x.aggregation_query_part(aggr_x, 'x')
        aggr_x_scene_select = select_x + aggr_x_query_part + f""" FILTER(?x_aggr = {x_aggr_value}) """
    else:
        aggr_x_scene_select = f""" BIND({iri_or_literal(scene_x)} AS ?n) """ + select_x

    query = f"""
        SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel {variable_optional} {aggr_variables_q}
        WHERE {{
            {aggr_x_scene_select}
            {select_y}
            {aggr_y_query}
            OPTIONAL {{ {select_z} {aggregator_z.aggregation_query_part(aggr_z, 'z')} }}
            {select_optional}
        }}
    """
    return query


def get_source_query(edge):
    query = f"""
    SELECT DISTINCT ?p ?o
    WHERE {{
    BIND (IRI("{edge}") AS ?n)
    ?n ?pTemp ?oTemp
    OPTIONAL {{ ?pTemp rdfs:label ?pLabelOp.}}
    BIND (COALESCE(?pLabelOp, ?pTemp) AS ?p)
    OPTIONAL {{ ?oTemp rdfs:label ?oLabelOp.}}
    BIND (COALESCE(?oLabelOp, ?oTemp) AS ?o)
    }}
    """
    return query


def get_barchart_query(dim):
    select = select_variable('var', dim)
    query = f"""SELECT DISTINCT (COUNT(DISTINCT ?n) as ?countn) ?var ?varLabel
    WHERE {{
    {select}
    }}
    """
    return query


def get_barchart_entity_query(entity):
    query = f"""SELECT DISTINCT ?n
    WHERE {{
    {{?n [] {entity} }}
    UNION
    {{{entity} a []. BIND ({entity} AS ?n) }}
    }}
    """
    return query


def get_edges(dataset_name, dim_x, dim_y, dim_z, optional_dims,
              aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
              color_y,
              filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships):
    query = get_edges_query(dim_x, dim_y, dim_z, optional_dims,
                            aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
                            color_y,
                            filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_nested(dataset_name, dim_x, dim_y, dim_z,
               aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
               color_y, optional_dims, scene_x):
    query = get_nested_query(dim_x, dim_y, dim_z,
                             aggr_x, aggregator_x, aggr_y, aggregator_y, aggr_z, aggregator_z,
                             color_y, optional_dims, scene_x)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_source_data(dataset_name, edge):
    query = get_source_query(edge)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_barchart_data(dataset_name, dim):
    query = get_barchart_query(dim)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_barchart_entity_data(dataset_name, entity):
    query = get_barchart_entity_query(entity)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret
