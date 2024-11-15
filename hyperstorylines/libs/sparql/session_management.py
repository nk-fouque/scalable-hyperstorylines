import os
import pyodbc
from dotenv import load_dotenv

import environ

env = environ.Env()

from .query_manager import query_endpoint_smart

# DBA_PWD = os.environ['VIRTUOSO_DBA_PWD']
DBA_PWD = env('VIRTUOSO_DBA_PWD')


def odbcConnection():
    c = pyodbc.connect(f'DSN=Local Virtuoso;UID=dba;PWD={DBA_PWD}')
    return c


def session_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username


def check_exist_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""SELECT DISTINCT ?s WHERE {{ GRAPH <{graph_name}> {{?s ?p ?o}} }} LIMIT 1"""
    ret = query_endpoint_smart(query)
    res = [r.value for r in ret.getValues('s')]
    return len(res) > 0


def create_session_graph(username):
    graph_name = session_graph_iri(username)
    query = f"""INSERT DATA {{ GRAPH <{graph_name}> {{<{graph_name}> a <http://hyperstorylines.com/session/Graph>}} }}"""
    ret = query_endpoint_smart(query)
    c = odbcConnection()
    odbc_query = f"rdfs_rule_set ('{graph_name}','{graph_name}')"
    c.execute(odbc_query)
    return ret
