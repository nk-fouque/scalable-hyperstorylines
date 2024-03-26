import json
from django.templatetags.static import static


def get_map(name):
    maps = {}

    with open(static('hyperstorylines/datasets/storylines/' + name)) as f:
        data = json.load(f)
    dimensions = data['dimensions']

    for dim in dimensions:
        map_name = dimensions[dim].get('mapName', None)
        if map_name is not None:
            with open(static('hyperstorylines/datasets/locations/' + map_name)) as map_f:
                map_geojson = json.load(map_f)
            maps[dim] = map_geojson

    return maps
