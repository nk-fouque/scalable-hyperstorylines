import json

from django.templatetags.static import static


def get_geometry(name):
    geometries = {}

    with open(static('hyperstorylines/datasets/storylines/' + name)) as f:
        data = json.load(f)
    dimensions = data['dimensions']

    for dim in dimensions:
        geometry = dimensions[dim].get('geometry', None)
        if geometry is not None:
            with open(static('hyperstorylines/datasets/locations/' + geometry['file'])) as map_f:
                geometry['content'] = json.load(map_f)
            geometries[dim] = geometry
    return geometries
