################################################################
# Class to index text
# 2021 Vanessa Pena-Araya
################################################################
import os
from datetime import datetime
from elasticsearch import Elasticsearch


class Index:
    def __init__(self, index_name):
        ELASTIC_PASSWORD = os.environ.get('ELASTIC_PWD')
        self.es = Elasticsearch("https://localhost:9200",
                                ca_certs="/etc/elasticsearch/certs/http_ca.crt",
                                verify_certs=False,
                                basic_auth=("elastic", ELASTIC_PASSWORD)
                                )
        self.index_name = index_name

    def create(self):
        self.es.indices.create(index=self.index_name, ignore=400)

    def delete(self):
        self.es.indices.delete(index=self.index_name, ignore=[400, 404])

    def insert(self, source_id, text):
        doc = {}
        doc['source_id'] = source_id
        doc['text'] = text
        self.es.index(index=self.index_name, body=doc)

    def search(self, term):
        sources_ids = []
        body = {}
        body['query'] = {'match': {'text': {'query': term}}}
        res = self.es.search(index=self.index_name, body=body, size=10000)
        for hit in res['hits']['hits']:
            sources_ids.append(hit['_source']['source_id'])
        return sources_ids

    def get_Sources_ids(self, filtered_terms):
        to_return = {}
        for term in filtered_terms:
            to_search = term.lower()
            result = self.search(to_search)
            to_return[term] = result
        return to_return
