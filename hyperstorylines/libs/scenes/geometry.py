import json
import os

from django.templatetags.static import static


# def get_geometry(name):
#     geometries = {}
#
#     with open(static('hyperstorylines/datasets/storylines/' + name)) as f:
#         data = json.load(f)
#     dimensions = data['dimensions']
#
#     for dim in dimensions:
#         geometry = dimensions[dim].get('geometry', None)
#         if geometry is not None:
#             with open(static('hyperstorylines/datasets/locations/' + geometry['file'])) as map_f:
#                 geometry['content'] = json.load(map_f)
#             geometries[dim] = geometry
#     return geometries

def get_geometry(dimensions):
    geometries = {}

    for dim in dimensions:
        geojson_filename = dimensions[dim]['file']
        geojson_id = dimensions[dim]['id']
        geometry = {
            "type": "geojson",
            "rotation": 0
        }
        with open(os.path.join(static('hyperstorylines/datasets/locations/'), geojson_filename), 'r') as geojson:
            geometry['content'] = json.load(geojson)
        geometries[geojson_id] = geometry
    return geometries