import os
import pyodbc
from dotenv import load_dotenv

import environ

env = environ.Env()

from .query_manager import query_endpoint_smart, session_graph_iri, graph_iri

# DBA_PWD = os.environ['VIRTUOSO_DBA_PWD']
DBA_PWD = env('VIRTUOSO_DBA_PWD')


def odbcConnection():
    c = pyodbc.connect(f'DSN=Local Virtuoso;UID=dba;PWD={DBA_PWD}')
    return c


def check_exist_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""SELECT DISTINCT ?s WHERE {{ GRAPH <{graph_name}> {{?s ?p ?o}} }} LIMIT 1"""
    ret = query_endpoint_smart(query)
    res = [r.value for r in ret.getValues('s')]
    return len(res) > 0


def create_session_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""INSERT DATA {{ GRAPH <{graph_name}> {{<{graph_name}> a <http://hyperstorylines.com/session/Graph>}} }}"""
    ret = query_endpoint_smart(query, method='POST')
    c = odbcConnection()
    odbc_query = f"rdfs_rule_set ('{graph_name}','{graph_name}')"
    c.execute(odbc_query)


def change_dataset(username, dataset):
    graph_name = session_graph_iri(username)
    query = f"""SELECT ?d WHERE {{ GRAPH <{graph_name}> {{<{graph_name}> <http://hyperstorylines.com/session/dataset> ?d}} }}"""
    ret = query_endpoint_smart(query)
    if len(ret.getValues('d')) > 0:
        old_dataset_uri = ret.getValues('d')[0].value
        query = f"""DELETE DATA {{ GRAPH <{graph_name}> {{<{graph_name}> <http://hyperstorylines.com/session/dataset> <{old_dataset_uri}> }} }} """
        query_endpoint_smart(query, method='POST')
    else:
        old_dataset_uri = None
    new_dataset_uri = graph_iri(dataset)
    query = f"""INSERT DATA {{ GRAPH <{graph_name}> {{<{graph_name}> <http://hyperstorylines.com/session/dataset> <{new_dataset_uri}> }} }} """
    query_endpoint_smart(query, method='POST')
    change_dataset_inference(username, new_dataset_uri, old_dataset_uri)
    return ret


def change_dataset_inference(username, new_dataset_name, old_dataset_name=None):
    c = odbcConnection()
    if old_dataset_name is not None:
        odbc_query = f"rdfs_rule_set ('user_{username}','{old_dataset_name}', 1)"
        c.execute(odbc_query)
    odbc_query = f"rdfs_rule_set ('user_{username}','{new_dataset_name}')"
    c.execute(odbc_query)


def valid_username(name):
    if name is None:
        return False
    else:
        return name.isalnum() and len(name) > 0
