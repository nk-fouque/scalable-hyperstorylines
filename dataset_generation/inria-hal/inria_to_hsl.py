################################################################################
# 1.- Dimensions
# Create dimensions for the header of the file
# key: name of the dimension
# available: in which dimension will be possible to accesss it
# default: when loading the vis for the first time, in which dimension will it appear

dataset_name = 'inria-hal-articles'

dims = {
    'time': {
        'available': ['x', 'z'],
        'default': 'x'
    },
    'authFullName_s': {
        'available': ['x', 'y', 'z'],
        'default': 'y'
    },
    'title_s': {
        'available': ['x', 'y', 'z'],
        'default': 'z'
    },
    'locations': {
        'available': ['x', 'y', 'z'],
        'default': ''
    },
    'keyword_s': {
        'available': ['x', 'y', 'z'],
        'default': ''
    },
}

time_field = 'submittedDate_s'
index_field = 'label_s'

################################################################################
# 2.- Create graph and index in Elasticsearch
import sys

sys.path.append('../')
from lib.hypergraph import Hypergraph
from lib.index import Index
import os, shutil

g = Hypergraph(dims, dataset_name)
index = Index(dataset_name)
index.delete()
index.create()

################################################################################
# 3.- Create directory to store the sources of the relationships
path = os.path.dirname(
    os.path.dirname(os.getcwd())) + '/hyperstorylines/static/hyperstorylines/datasets/sources/' + dataset_name + '/'

print(path)

try:
    # os.rmdir(path)
    shutil.rmtree(path)
except OSError:
    print('Cannot delete non existing directory')

try:
    os.mkdir(path)
except OSError:
    print('Cannot create new directory')

################################################################################
# 4.- Load DBLP elements and add them to the graph
# This is the part to modify depending on your dataset

from pathlib import Path
import json

txt_folder = Path('./' + dataset_name).rglob('*.json')
files = [x for x in txt_folder]

node_id = 0
edge_id = 0
existing_names = {}
for t in g.node_types:
    existing_names[t] = []

for f in files:
    with open(f, encoding='utf-8') as F:
        hal_e = json.loads(F.read())

    shutil.copy(f, path)
    if hal_e[index_field] is not None and hal_e[index_field] != '':
        index.insert(f.name, hal_e[index_field])

    # A) change correct key for 'time'. Rename all fields
    # Also all values of nodes must be strings
    hal_e['time'] = str(hal_e[time_field])[:10]
    del hal_e[time_field]

    source_id = f.name
    # B) Create new empty edge
    edge = g.get_empty_edge(edge_id)

    # C) Ensure more than one entity besides year
    n_entities = 0
    for t in g.node_types:
        if t == 'time':
            continue
        if t not in hal_e:
            hal_e[t] = []
        if isinstance(hal_e[t], list):
            n_entities += len(hal_e[t])
        elif hal_e[t] is not None and hal_e[t] != '':
            n_entities += 1
    if n_entities <= 1:
        continue

    # D) Create new node or lookup for existing one
    # and add it to the edge    
    for k in hal_e:
        if k not in g.node_types or hal_e[k] is None:
            continue

        d = hal_e[k]
        if not isinstance(d, list):
            d = [d]
        for element in d:
            if element not in existing_names[k]:
                node = g.get_empty_node(node_id, element, k)
                node.first_appearance = hal_e['time']
                g.add_new_node(node)
                existing_names[k].append(element)
                node_id += 1
            else:
                node = g.get_node_name(element)
            edge.add_node(node)

    # E) Add new ede or update if it already existed
    edge_existed = g.add_or_update_new_edge(edge, source_id)
    if not edge_existed:
        edge_id += 1

# 5.- Filter if desired and add relationship matrix$
# g.filter_nodes keeps n randomly selected nodes in the graph, and doesn't keep nodes that have too dense relationships
# filter_exceptions defines types of nodes that are low priority for the filtering but are kept if a related node is kept
filter_exceptions = ['time', 'label_s', 'keyword_s', 'locations', 'title_s']
g.filter_nodes(150, filter_exceptions, 200)
g.filter_small_relationships(2, ['authFullName_s'])
g.update_nodes_edges()
g.build_relation_matrix()

# 6.- Export to file
g.export_to_json('../data/' + dataset_name + '.json')

# 7.- Copy to the Django app
shutil.copy('../data/' + dataset_name + '.json', '../../hyperstorylines/static/hyperstorylines/datasets/storylines/')
