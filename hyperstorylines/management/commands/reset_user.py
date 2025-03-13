import os

import environ
import pyodbc
from SPARQLWrapper import SPARQLWrapper2, JSON
from django.core.management.base import BaseCommand

env = environ.Env()
SPARQL_ENDPOINT = 'http://' + os.environ.get('VIRTUOSO_ENDPOINT') + ':' + os.environ.get(
    'VIRTUOSO_HTTP_PORT') + '/sparql/'
VIRTUOSO_USER = os.environ.get('VIRTUOSO_USER')
VIRTUOSO_PWD = os.environ.get('VIRTUOSO_PWD')
VIRTUOSO_ODBC_DRIVER = env('VIRTUOSO_ODBC_DRIVER')
VIRTUOSO_ENDPOINT = env('VIRTUOSO_ENDPOINT') + ':' + env('VIRTUOSO_ISQL_PORT')

CLASS_GRAPH = 'http://hyperstorylines.com/session/Graph'
CLASS_INFERENCE_GRAPH = 'http://hyperstorylines.com/session/InferenceGraph'
PROPERTY_DATASET = 'http://hyperstorylines.com/session/dataset'


def odbc_connection():
    try:
        c = pyodbc.connect(
            f'Driver={VIRTUOSO_ODBC_DRIVER};ADDRESS={VIRTUOSO_ENDPOINT};HOST={VIRTUOSO_ENDPOINT};UID={VIRTUOSO_USER};PWD={VIRTUOSO_PWD}')
        c.setdecoding(pyodbc.SQL_CHAR, encoding='utf-8')
        c.setdecoding(pyodbc.SQL_WCHAR, encoding='utf-8')
        c.setdecoding(pyodbc.SQL_WMETADATA, encoding='utf-8')
        return c
    except pyodbc.Error as ex:
        print(ex.args)
        exit(1)


def session_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username


def session_inference_graph_iri(username):
    return 'http://hyperstorylines.com/session/' + username + '/inference'


def clear_user(username):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setMethod('POST')
    sparql.setReturnFormat(JSON)

    sparql_query = f"CLEAR GRAPH <{session_graph_iri(username)}>"
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"CLEAR GRAPH <{session_inference_graph_iri(username)}>"
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"""INSERT DATA {{ GRAPH <{session_graph_iri(username)}> {{<{session_graph_iri(username)}> a <{CLASS_GRAPH}>}} }}"""
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"""INSERT DATA {{ GRAPH <{session_inference_graph_iri(username)}> {{<{session_inference_graph_iri(username)}> a <{CLASS_INFERENCE_GRAPH}>}} }}"""
    sparql.setQuery(sparql_query)
    sparql.query()


def get_dataset(username):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setMethod('POST')
    sparql.setReturnFormat(JSON)

    session_graph = session_graph_iri(username)
    sparql_query = f"""SELECT ?d WHERE {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> ?d}} }}"""
    print(sparql_query)
    sparql.setQuery(sparql_query)
    ret = sparql.queryAndConvert()
    if len(ret.getValues('d')) > 0:
        return ret.getValues('d')[0].value
    else:
        return None


def copy_dataset(username, dataset):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setMethod('POST')
    sparql.setReturnFormat(JSON)

    session_graph = session_graph_iri(username)
    inference_graph = session_inference_graph_iri(username)

    sparql_query = f"""DEFINE sql:log-enable 2 COPY GRAPH <{dataset}> TO GRAPH <{session_graph}>"""
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"""INSERT DATA {{ GRAPH <{session_graph}> {{<{session_graph}> <{PROPERTY_DATASET}> <{dataset}> }} }} """
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"""INSERT {{ GRAPH <{inference_graph}> {{?s ?p ?o. }} }}
    WHERE {{ GRAPH <{dataset}>  {{ VALUES ?p {{rdfs:subClassOf rdfs:subPropertyOf owl:sameAs rdf:type}} ?s ?p ?o. }} }}"""
    sparql.setQuery(sparql_query)
    sparql.query()

    with odbc_connection() as c:
        odbc_query = f"rdfs_rule_set ('user_{username}','{inference_graph}')"
        c.execute(odbc_query)


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument("users", nargs="+", type=str, help="Users to reset")
        parser.add_argument("dataset", nargs="?", type=str,
                            help="Dataset to use as base for the new session (if not set, will use the existing one)")

    def handle(self, *args, **options):
        for username in options["users"]:
            dataset = options.get('dataset', None)
            if dataset is None:
                dataset = get_dataset(username)
            print(dataset)
            clear_user(username)
            if dataset is not None:
                copy_dataset(username, dataset)
