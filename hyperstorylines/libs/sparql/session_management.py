import environ
import pyodbc
from .query_manager import query_endpoint_smart

env = environ.Env()

VIRTUOSO_USER = env('VIRTUOSO_USER')
VIRTUOSO_PWD = env('VIRTUOSO_PWD')

CLASS_GRAPH = 'http://hyperstorylines.com/session/Graph'
PROPERTY_DATASET = 'http://hyperstorylines.com/session/dataset'
PROPERTY_BASETYPE = 'http://hyperstorylines.com/session/baseType'


def odbcConnection():
    c = pyodbc.connect(f'DSN=Local Virtuoso;UID={VIRTUOSO_USER};PWD={VIRTUOSO_PWD}')
    return c


def session_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username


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
        return res


def create_session_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""INSERT DATA {{ GRAPH <{graph_name}> {{<{graph_name}> a <{CLASS_GRAPH}>}} }}"""
    ret = query_endpoint_smart(query, method='POST')
    c = odbcConnection()
    odbc_query = f"rdfs_rule_set ('{graph_name}','{graph_name}')"
    c.execute(odbc_query)


def get_dataset(username):
    session_graph = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        return ret.getValues('d')[0].value
    else:
        return None


def change_dataset(username, new_dataset_uri):
    session_graph = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        old_dataset_uri = ret.getValues('d')[0].value
        if new_dataset_uri == old_dataset_uri:
            return get_session(username)
        reset_dataset(session_graph)
        reset_base_type(session_graph)
    else:
        old_dataset_uri = None
    set_dataset(session_graph, new_dataset_uri)
    change_dataset_inference(username, new_dataset_uri, old_dataset_uri)
    return get_session(username)


def set_dataset(session_graph, new_dataset_uri):
    query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> <{new_dataset_uri}> }} }} """
    query_endpoint_smart(query, method='POST')


def reset_dataset(session_graph):
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d }} }} """
    query_endpoint_smart(query, method='POST')


def change_dataset_inference(username, new_dataset, old_dataset=None):
    c = odbcConnection()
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
