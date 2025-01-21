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


def delete_user(username):
    with odbc_connection() as c:
        odbc_query = f"select RS_URI from SYS_RDF_SCHEMA where RS_NAME = 'user_{username}'"
        ret = c.execute(odbc_query)
        for row in ret.fetchall():
            odbc_query = f"rdfs_rule_set('user_{username}','{row[0]}',1)"
            print(odbc_query)
            c.execute(odbc_query)

    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setMethod('POST')
    sparql.setReturnFormat(JSON)

    sparql_query = f"DROP SILENT GRAPH <{session_graph_iri(username)}>"
    sparql.setQuery(sparql_query)
    sparql.query()

    sparql_query = f"DROP SILENT GRAPH <{session_inference_graph_iri(username)}>"
    sparql.setQuery(sparql_query)
    sparql.query()


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument("users", nargs="+", type=str, help="Users to delete")

    def handle(self, *args, **options):
        for username in options["users"]:
            delete_user(username)
