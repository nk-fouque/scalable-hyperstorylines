import os
import requests
from django.core.management.base import BaseCommand
from requests.auth import HTTPDigestAuth

DATASETS = [
    ('dataset_generation/inria-hal/inria_hal.ttl', 'inria-hal'),
    ('dataset_generation/inria-hal/inria_hal.ttl', 'inria-hal-expand'),
    ('dataset_generation/inria-hal/inria_hal_expand.ttl', 'inria-hal-expand'),
    ('dataset_generation/inria-hal-aurehal/inria_hal_xml.ttl', 'inria-hal-aurehal'),
]

VIRTUOSO_ENDPOINT = os.environ.get('VIRTUOSO_ENDPOINT')


def graph_iri(name):
    return 'http://localhost:8890/' + name


def upload_graph(dataset_file, dataset_name):
    graph_name = graph_iri(dataset_name)
    print(f'Uploading {dataset_file} into {graph_name}...')
    username = os.environ.get('VIRTUOSO_USER')
    password = os.environ.get('VIRTUOSO_PWD')
    url = VIRTUOSO_ENDPOINT + 'sparql-graph-crud-auth?graph=' + graph_name
    with open(dataset_file, 'rb') as f:
        data = f.read()
    r = requests.post(url=url, auth=HTTPDigestAuth(username, password), data=data)
    if r.status_code != 200:
        print('ERROR')
        print(r.status_code)
        print(r.headers)
        print(r.content)
    else:
        print('DONE')


def populate_virtuoso():
    for dataset_file, dataset_name in DATASETS:
        upload_graph(dataset_file, dataset_name)


class Command(BaseCommand):
    def handle(self, **options):
        populate_virtuoso()
