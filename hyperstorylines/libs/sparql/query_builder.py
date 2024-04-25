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


def list_graphs():
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    query = "SELECT DISTINCT ?g  WHERE { GRAPH ?g {?s a ?o} }"
    sparql.setQuery(query)
    ret = sparql.queryAndConvert()
    graphs = [r.value for r in ret.getValues('g')]
    return valid_graphs(graphs)


def list_time_dimensions(dataset_name):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    sparql.addParameter("default-graph-uri", graph_iri(dataset_name))

    query = "SELECT DISTINCT ?p WHERE {[] ?p ?d. FILTER (datatype(?d) = xsd:date)}"
    sparql.setQuery(query)

    ret = sparql.queryAndConvert()
    dims = [r.value for r in ret.getValues('p')]
    return dims


def list_dimensions(dataset_name):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    sparql.addParameter("default-graph-uri", graph_iri(dataset_name))

    query = "SELECT DISTINCT ?c WHERE {[] a ?c}"
    sparql.setQuery(query)

    ret = sparql.queryAndConvert()
    dims = [r.value for r in ret.getValues('c')]
    return dims


def list_dimensions_literal(dataset_name):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    sparql.addParameter("default-graph-uri", graph_iri(dataset_name))

    query = "SELECT DISTINCT ?p WHERE {[] ?p ?l. FILTER (isLiteral(?l))}"
    sparql.setQuery(query)

    ret = sparql.queryAndConvert()
    dims = [r.value for r in ret.getValues('p')]
    return dims


def get_nodes(dataset_name, dim_x, dim_y, dim_z):
    sparql = SPARQLWrapper(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    sparql.addParameter("default-graph-uri", graph_iri(dataset_name))

    select_x = """
    {{ ?n [] ?x. ?x a {x_query}. }}
    UNION
    {{ ?n {x_query} ?x }}
    OPTIONAL {{ ?x rdfs:label ?xLabelOp.}}
    BIND (IF (bound(?xLabelOp), ?xLabelOp, "") AS ?xLabel)
    """.format(x_query=dim_iri(dim_x))
    optional_z = """
    {{ ?n [] ?z. 
    ?z a {z_query}. }}
    UNION
    {{ ?n {z_query} ?z }}
    OPTIONAL {{ ?z rdfs:label ?zLabelOp.}}
    BIND (IF (bound(?zLabelOp), ?zLabelOp, "") AS ?zLabel)
    """.format(z_query=dim_iri(dim_z))

    iri = graph_iri(dataset_name)
    query = """
    SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel
    WHERE {{
    ?n [] ?y.
    ?y a {y_class}.
    OPTIONAL {{ ?y rdfs:label ?yLabelOp.}}
    BIND (IF (bound(?yLabelOp), ?yLabelOp, "") AS ?yLabel)
    {x_select}
    {z_select}
    }}
    """.format(iri=iri, y_class=dim_iri(dim_y), x_select=select_x, z_select=optional_z)
    sparql.setQuery(query)
    print(query)
    ret = sparql.queryAndConvert()
    return ret
