import re
from SPARQLWrapper import SPARQLWrapper, SPARQLWrapper2, JSON, TURTLE
from urllib.parse import unquote

SPARQL_ENDPOINT = 'http://localhost:8890/sparql/'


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


def list_dimensions(dataset_name):
    query = "SELECT DISTINCT ?c WHERE {[] a ?c}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c')]
    return dims


def list_dimensions_literal(dataset_name):
    query = "SELECT DISTINCT ?p WHERE {[] ?p ?l. FILTER (isLiteral(?l))}"
    ret = query_endpoint_smart(query, dataset_name)

    dims = [r.value for r in ret.getValues('p')]
    return dims


def select_variable(var, dim):
    query_part = """
    {{ ?n [] ?{var}. ?{var} a {query}. }}
    UNION
    {{ ?n {query} ?{var} }}
    OPTIONAL {{ ?{var} rdfs:label ?{var}LabelOp.}}
    BIND (IF (bound(?{var}LabelOp), ?{var}LabelOp, "") AS ?{var}Label)
    """.format(var=var, query=dim_iri(dim))
    return query_part


def get_edges_query(dim_x, dim_y, dim_z, optional_dims=None):
    select_x = select_variable('x', dim_x)
    select_y = select_variable('y', dim_y)
    select_z = select_variable('z', dim_z)
    variable_optional = ""
    select_optional = ""
    if optional_dims is not None:
        for idx, dim in enumerate(optional_dims):
            var = 'dim' + str(idx)
            variable_optional += "?{var} ?{var}Label".format(var=var)
            select_optional += "OPTIONAL {" + select_variable(var, dim) + "}"

    query = """
    SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel {optVar}
    WHERE {{
    {y_select}
    {x_select}
    OPTIONAL {{ {z_select} }}
    {opt_select}
    }} ORDER BY ?x
    """.format(y_select=select_y, x_select=select_x, z_select=select_z,
               optVar=variable_optional, opt_select=select_optional)
    return query


def get_nested_query(dim_x, dim_y, dim_z, scene_edges):
    select_x = select_variable('x', dim_x)
    select_y = select_variable('y', dim_y)
    select_z = select_variable('z', dim_z)

    edge = scene_edges[0]

    query = """
    SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel
    WHERE {{
    BIND (IRI("{edge}") AS ?n)
    {y_select}
    {x_select}
    {z_select}
    }}
    """.format(edge=edge, y_select=select_y, x_select=select_x, z_select=select_z)
    return query


def get_source_query(edge):
    query = """
    SELECT DISTINCT ?p ?o
    WHERE {{
    BIND (IRI("{edge}") AS ?n)
    ?n ?pTemp ?oTemp
    OPTIONAL {{ ?pTemp rdfs:label ?pLabelOp.}}
    BIND (IF (bound(?pLabelOp), ?pLabelOp, ?pTemp) AS ?p)
    OPTIONAL {{ ?oTemp rdfs:label ?oLabelOp.}}
    BIND (IF (bound(?oLabelOp), ?oLabelOp, ?oTemp) AS ?o)
    }}
    """.format(edge=edge)
    return query


def get_edges(dataset_name, dim_x, dim_y, dim_z, optional_dims):
    query = get_edges_query(dim_x, dim_y, dim_z, optional_dims)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_nested(dataset_name, dim_x, dim_y, dim_z, edge):
    query = get_nested_query(dim_x, dim_y, dim_z, edge)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_source_data(dataset_name, edge):
    query = get_source_query(edge)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret
