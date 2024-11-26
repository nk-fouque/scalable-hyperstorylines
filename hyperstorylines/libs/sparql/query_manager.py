import os
from SPARQLWrapper import SPARQLWrapper, SPARQLWrapper2, JSON
from urllib.parse import unquote_plus, unquote

SPARQL_ENDPOINT = os.environ.get('SPARQL_ENDPOINT',
                                 'http://scalable-storylines.irisa.fr:8890/sparql/')  # Default demo endpoint only accessible with inria VPN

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


def session_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username


def inference(username=None):
    res = f"""define input:inference 'hyperstorylines'
            """
    return res


def query_endpoint_smart(query_string, dataset_name=None, username=None):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    if username is not None:
        print('username ' + username)
        sparql.addParameter("default-graph-uri", session_graph_iri(username))
    query = inference(username) + query_string
    sparql.setQuery(query)
    return sparql.queryAndConvert()


def query_endpoint_base(query_string, dataset_name=None, username=None):
    sparql = SPARQLWrapper(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    if username is not None:
        print('username ' + username)
        sparql.addParameter("default-graph-uri", session_graph_iri(username))
    query = inference(username) + query_string
    sparql.setQuery(query)
    return sparql.queryAndConvert()
