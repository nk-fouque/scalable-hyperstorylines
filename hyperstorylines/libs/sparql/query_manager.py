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
