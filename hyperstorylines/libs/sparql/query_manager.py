import os
from SPARQLWrapper import SPARQLWrapper, SPARQLWrapper2, JSON
from urllib.parse import unquote_plus, unquote

SPARQL_ENDPOINT = os.environ.get('VIRTUOSO_ENDPOINT',
                                 'http://scalable-storylines.irisa.fr:8890/') + 'sparql/'  # Default demo endpoint only accessible with inria VPN


def session_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username


def iri_or_literal(s):
    if s.startswith('literal_'):
        return unquote_plus(s[8:])
    else:
        return '<' + s + '>'


def dim_iri(dim):
    if dim is None:
        return None
    return '<' + unquote(dim) + '>'


def inference(username=None, same_as=False):
    res = ""
    if username is not None:
        res += f"""define input:inference 'user_{username}'
                """
    else:
        res += f"""define input:inference 'hyperstorylines'
                """
    if same_as:  # TODO Performance Issues
        res += """define input:same-as "yes" """
    return res


## TODO : Fix implementation with two queried graphs
# def default_graph(dataset=None, username=None):
#     res = ""
#     if dataset is not None:
#         res += f"""define input:default-graph-uri <{dataset}> """
#     if username is not None:
#         res += f"""define input:default-graph-uri <{session_graph_iri(username)}> """
#     return res

def default_graph(dataset=None, username=None):
    if username is not None:
        return f"""define input:default-graph-uri <{session_graph_iri(username)}> """
    elif dataset is not None:
        return f"""define input:default-graph-uri <{dataset}> """
    else:
        return ""


def query_endpoint_smart(query_string, dataset=None, username=None, same_as=False, method='GET'):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setMethod(method)
    sparql.setReturnFormat(JSON)
    query = inference(username, same_as) + default_graph(dataset, username) + query_string
    sparql.setQuery(query)
    if username is not None:
        print(query)
    return sparql.queryAndConvert()


def query_endpoint_base(query_string, dataset=None, username=None, same_as=False, method='GET'):
    sparql = SPARQLWrapper(SPARQL_ENDPOINT)
    sparql.setMethod(method)
    sparql.setReturnFormat(JSON)
    query = inference(username, same_as) + default_graph(dataset, username) + query_string
    sparql.setQuery(query)
    if username is not None:
        print(query)
    return sparql.queryAndConvert()
