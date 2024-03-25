import json
from django.templatetags.static import static
def get_map(name):
    file_data = open(static('hyperstorylines/datasets/storylines/' + name))
    data = json.load(file_data)

    if 'mapName' in data:
        map_name = data['mapName']
        file_data = open(static('hyperstorylines/datasets/locations/' + map_name))
        return json.load(file_data)
    else:
        return {}