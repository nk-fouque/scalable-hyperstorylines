import environ
import pyodbc

from .query_manager import query_endpoint_smart, session_graph_iri
from .user_knowledge import get_manual_groups

env = environ.Env()

VIRTUOSO_USER = env('VIRTUOSO_USER')
VIRTUOSO_PWD = env('VIRTUOSO_PWD')
VIRTUOSO_ODBC_DRIVER = env('VIRTUOSO_ODBC_DRIVER')
VIRTUOSO_ENDPOINT = env('VIRTUOSO_ENDPOINT') + ':' + env('VIRTUOSO_ISQL_PORT')

CLASS_GRAPH = 'http://hyperstorylines.com/session/Graph'
CLASS_INFERENCE_GRAPH = 'http://hyperstorylines.com/session/InferenceGraph'
PROPERTY_DATASET = 'http://hyperstorylines.com/session/dataset'
PROPERTY_BASETYPE = 'http://hyperstorylines.com/session/baseType'


def odbc_connection():
    try:
        c = pyodbc.connect(
            f'Driver={VIRTUOSO_ODBC_DRIVER};ADDRESS={VIRTUOSO_ENDPOINT};HOST={VIRTUOSO_ENDPOINT};UID={VIRTUOSO_USER};PWD={VIRTUOSO_PWD}')
    except pyodbc.Error as ex:
        print(ex.args)
        exit(1)
    return c


def session_inference_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username + '/inference'


def valid_username(name):
    if name is None:
        return False
    else:
        return name.isalnum() and len(name) > 0


def check_exist_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""SELECT DISTINCT ?s WHERE {{ GRAPH <{graph_name}> {{?s ?p ?o}} }} LIMIT 1"""
    ret = query_endpoint_smart(query)
    res = [r.value for r in ret.getValues('s')]
    return len(res) > 0


def get_session(username):
    if not check_exist_graph(username):
        create_session_graph(username)
        return {'status': 'created'}
    else:
        res = {'status': 'existing'}
        dataset = get_dataset(username)
        if dataset is not None:
            res['dataset'] = dataset
        base_type = get_base_type(username)
        if base_type is not None:
            res['base_type'] = base_type
        manual_groups = get_manual_groups(username)
        if manual_groups is not None:
            res['manual_groups'] = manual_groups['groups']
            res['manual_groups_map'] = manual_groups['groups_map']
        return res


def create_session_graph(username):
    session_graph = session_graph_iri(username)
    query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> a <{CLASS_GRAPH}>}} }}"""
    ret = query_endpoint_smart(query, method='POST')

    # inference_graph = session_inference_graph_iri(username)
    # query = f"""INSERT DATA {{ GRAPH <{inference_graph}> {{<{inference_graph}> a <{CLASS_INFERENCE_GRAPH}>}} }}"""
    # ret = query_endpoint_smart(query, method='POST')

    inference_graph = session_inference_graph_iri(username)
    c = odbc_connection()
    odbc_query = f"rdfs_rule_set ('user_{username}','{inference_graph}')"
    c.execute(odbc_query)


def get_dataset(username):
    session_graph = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        return ret.getValues('d')[0].value
    else:
        return None


def set_dataset(session_graph, new_dataset_uri):
    query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> <{new_dataset_uri}> }} }} """
    query_endpoint_smart(query, method='POST')


def reset_dataset(session_graph):
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d }} }} """
    query_endpoint_smart(query, method='POST')


def change_dataset_inference(username, new_dataset, old_dataset=None):
    c = odbc_connection()
    if old_dataset is not None:
        odbc_query = f"rdfs_rule_set ('user_{username}','{old_dataset}', 1)"
        c.execute(odbc_query)
    odbc_query = f"rdfs_rule_set ('user_{username}','{new_dataset}')"
    c.execute(odbc_query)


def get_base_type(username):
    session_graph = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_BASETYPE}> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        return ret.getValues('d')[0].value
    else:
        return None


def change_base_type(username, new_base_type_uri):
    session_graph = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_BASETYPE}> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        old_base_type_uri = ret.getValues('d')[0].value
        if new_base_type_uri == old_base_type_uri:
            return get_session(username)
        reset_base_type(session_graph)
    set_base_type(session_graph, new_base_type_uri)
    return get_session(username)


def set_base_type(session_graph, new_base_type_uri):
    query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_BASETYPE}> <{new_base_type_uri}> }} }} """
    query_endpoint_smart(query, method='POST')


def reset_base_type(session_graph):
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_BASETYPE}> ?d }} }} """
    query_endpoint_smart(query, method='POST')


### TODO : Fix two graph implementation
# def change_dataset(username, new_dataset_uri):
#     session_graph = session_graph_iri(username)
#     query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""
#     ret = query_endpoint_smart(query)
#     if len(ret.getValues('d')) > 0:
#         old_dataset_uri = ret.getValues('d')[0].value
#         if new_dataset_uri == old_dataset_uri:
#             return get_session(username)
#         reset_dataset(session_graph)
#         reset_base_type(session_graph)
#     else:
#         old_dataset_uri = None
#     set_dataset(session_graph, new_dataset_uri)
#     change_dataset_inference(username, new_dataset_uri, old_dataset_uri)
#     return get_session(username)
###
# Band aid version of the user session graph to handle the problem of not being able to use multiple FROM and inference
# See : https://github.com/openlink/virtuoso-opensource/issues/1333
# In this version, changing dataset means creating a copy of the dataset in a user graph where all modifications will be stored
# The inference graph is also a copy of the dataset graph but only contains rdfs:subClassOf, rdfs:subPropertyOf and owl:sameAs triples
###
def change_dataset(username, new_dataset_uri):
    session_graph = session_graph_iri(username)
    inference_graph = session_inference_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""

    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        old_dataset_uri = ret.getValues('d')[0].value
        if new_dataset_uri == old_dataset_uri:
            return get_session(username)
        else:
            query = f"CLEAR GRAPH <{session_graph}>"
            ret = query_endpoint_smart(query, method='POST')
            query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> a <{CLASS_GRAPH}>}} }}"""
            ret = query_endpoint_smart(query, method='POST')

            query = f"CLEAR GRAPH <{inference_graph}>"
            ret = query_endpoint_smart(query, method='POST')
            query = f"""INSERT DATA {{ GRAPH <{inference_graph}> {{<{inference_graph}> a <{CLASS_INFERENCE_GRAPH}>}} }}"""
            ret = query_endpoint_smart(query, method='POST')

            pass

    query = f"""DEFINE sql:log-enable 2 COPY GRAPH <{new_dataset_uri}> TO GRAPH <{session_graph}>"""
    ret = query_endpoint_smart(query, method='POST')
    set_dataset(session_graph, new_dataset_uri)  # INSERT session graph triple

    query = f"""DEFINE sql:log-enable 2 INSERT {{ GRAPH <{inference_graph}> {{?s ?p ?o. }} }}
    WHERE {{ GRAPH <{new_dataset_uri}>  {{ VALUES ?p {{rdfs:subClassOf rdfs:subPropertyOf owl:sameAs rdf:type}} ?s ?p ?o. }} }}"""
    ret = query_endpoint_smart(query, method='POST')

    change_dataset_inference(username, inference_graph)

    return get_session(username)
