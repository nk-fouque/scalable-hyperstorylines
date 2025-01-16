import http
import traceback

from django.http import HttpResponse

from .index import Index
import json
from django.templatetags.static import static
from hyperstorylines.libs.scenes.geometry import get_geometry
from hyperstorylines.libs.sparql.data_builder import build_dimensions_default, build_source, build_barchart, \
    build_base_types, build_search_entities, build_all_edges
from hyperstorylines.libs.sparql.query_builder import list_graphs, list_dimensions_classes, list_time_dimensions, \
    list_dimensions_literal, get_source_data, get_barchart_data, list_dimensions_uri_properties, list_base_types, \
    get_search_entity_data, get_all_relationships, get_search_literal_data, list_dimensions_skos_concepts
from hyperstorylines.libs.scenes.generator_sparql import ScenesGeneratorSPARQL, NestedScenesGeneratorSPARQL
from hyperstorylines.libs.hypergraph.aggregator_sparql_factory import aggregator_get_serialize
from .libs.sparql.session_management import check_exist_graph, change_dataset, valid_username, get_session, \
    change_base_type
from .libs.sparql.user_knowledge import insert_same_as, insert_new_group, clear_manual_groups, get_manual_groups, \
    delete_group


def search(request):
    if request.method == 'GET':
        query = request.GET.get('q', None)
        index_name = request.GET.get('i', None)
        if query is not None and index_name is not None:
            i = Index(index_name.lower())
            sources_ids = i.search(query)
            sources_ids = list(set(sources_ids))
            data = {'sources_ids': sources_ids}
            return HttpResponse(json.dumps(data), content_type='application/json')


def get_available_datasets(request):
    username = request.GET.get('username', None)
    try:
        graphs = list_graphs(username)
        return HttpResponse(json.dumps({"datasets": graphs}), content_type='application/json')
    except Exception as e:
        print(type(e), e)
        if 'Errno 111' in str(e):
            return HttpResponse('Data server : Connection refused', content_type='application/json',
                                status=http.HTTPStatus.BAD_GATEWAY)
        else:
            return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_base_types(request):
    if request.method == 'GET':
        dataset = request.GET.get('dataset', None)
        username = request.GET.get('username', None)
        if dataset is not None:
            try:
                types = list_base_types(dataset, username)
                data = {"types": build_base_types(types)}
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_dimensions(request):
    if request.method == 'GET':
        dataset = request.GET.get('dataset', None)
        username = request.GET.get('username', None)
        typ = request.GET.get('type', None)
        if dataset is not None:
            try:
                dim_time = list_time_dimensions(typ, dataset, username)
                dim_nodes = list_dimensions_classes(typ, dataset, username)
                dim_literals = list_dimensions_literal(typ, dataset, username)
                dims_redundant = list_dimensions_uri_properties(typ, dataset, username)
                dims_skos_concepts = list_dimensions_skos_concepts(typ, dataset, username)
                dimensions = build_dimensions_default(dim_time, dim_nodes, dim_literals, dims_redundant,
                                                      dims_skos_concepts)

                data = {
                    'dimensions': dimensions,
                }

                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_dimensions_after_agg(request):
    if request.method == 'POST':

        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        try:
            username = body.get('username', None)
            dataset = body['dataset']
            dim = body['dim']
        except KeyError as e:
            return HttpResponse(f'Missing non-optional parameter : {str(e)}', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)

        try:
            aggregations = dict()
            try:
                aggregator = aggregator_get_serialize(dim, dataset, username)
                aggregations = aggregator['aggregations']
            except Exception as e:
                print("NO AGGR")
                print(type(e), e)

            data = {
                'aggregations': aggregations
            }

            return HttpResponse(json.dumps(data), content_type='application/json')
        except Exception as e:
            print(type(e), e)
            return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_source(request):
    if request.method == 'GET':
        name = request.GET.get('q', None)
        dataset = request.GET.get('dataset', None)  # Dataset name
        username = request.GET.get('username', None)
        if dataset is not None and name is not None:
            if name.startswith('aggr_'):
                name = name[5:]
            try:
                data_rdf = get_source_data(name, dataset, username)
                data = build_source(data_rdf)
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_barchart(request):
    if request.method == 'GET':
        dataset = request.GET.get('dataset', None)  # Dataset name
        base_type = request.GET.get('type', None)
        username = request.GET.get('username', None)
        dim = request.GET.get('dim', None)
        if dataset is not None and dim is not None:
            try:
                data_rdf = get_barchart_data(dim, dataset, username)
                data = build_barchart(data_rdf, dataset, base_type, dim)
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_search_entity(request):
    if request.method == 'GET':
        dataset = request.GET.get('dataset', None)
        base_type = request.GET.get('base', None)
        username = request.GET.get('username', None)
        search_input = request.GET.get('search', None)
        search_strings = request.GET.get('strings', None)
        if dataset is not None and base_type is not None and search_input is not None:
            try:
                data_rdf = get_search_entity_data(base_type, search_input, dataset, username)
                data = build_search_entities(data_rdf)

                if search_strings == 'true':
                    data_rdf = get_search_literal_data(base_type, search_input, dataset, username)
                    data += build_search_entities(data_rdf)
                    pass

                data.sort(key=lambda x: int(x['count']), reverse=True)
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_entity_relationships(request):
    if request.method == 'GET':
        dataset = request.GET.get('dataset', None)
        username = request.GET.get('username', None)
        base_type = request.GET.get('base', None)
        entity_input = request.GET.get('entity', None)
        if dataset is not None and base_type is not None and entity_input is not None:
            try:
                data_rdf = get_all_relationships(base_type, entity_input, dataset, username)
                data = build_all_edges(data_rdf)
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_scenes(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)
        try:
            try:
                scenes_generator = ScenesGeneratorSPARQL(body)
            except (ValueError, KeyError) as e:
                return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                                    status=http.HTTPStatus.BAD_REQUEST)

            scenes, nodes_dict, color_aggr = scenes_generator.get_scenes()
            # geometry = get_geometry(name)
            return HttpResponse(json.dumps({
                'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': [], 'color_aggr': color_aggr
            }), content_type='application/json')
        except Exception as e:
            print(type(e), e)
            traceback.print_exc()
            return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)

    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_nested_scenes(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)
        try:
            try:
                scenes_generator = NestedScenesGeneratorSPARQL(body)
            except (ValueError, KeyError) as e:
                return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                                    status=http.HTTPStatus.BAD_REQUEST)

            scenes, nodes_dict, _ = scenes_generator.get_scenes()
            # geometry = get_geometry(name)
            # TODO: Reimplement this:
            # scenes, nodes_dict = IdsCleaner.clean(scenes, nodes_dict)
            return HttpResponse(json.dumps({'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': []}),
                                content_type='application/json')
        except Exception as e:
            print(type(e), e)
            traceback.print_exc()
            return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def login(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)
        username = body.get('username', None)
        if valid_username(username):
            try:
                session = get_session(username)
                return HttpResponse(json.dumps(session), content_type='application/json', status=http.HTTPStatus.OK)
            except Exception as e:
                print(type(e), e)
                traceback.print_exc()
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('Empty username', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def set_current_dataset(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        dataset = body['dataset']
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    res = change_dataset(username, dataset)
                    return HttpResponse(json.dumps(res), content_type='application/json',
                                        status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def set_current_base_type(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        base_type = body['baseType']
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    res = change_base_type(username, base_type)
                    return HttpResponse(json.dumps(res), content_type='application/json',
                                        status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def add_group_same_as(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        uris = body['uris']
        keep = body.get('keep', [])
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    res = insert_same_as(username, uris, keep)
                    return HttpResponse(json.dumps(res), content_type='application/json',
                                        status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def add_group_manual(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        uris = body['uris']
        group = body['group'].lower()
        if group == '':
            group = 'unnamed_group'
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    created = insert_new_group(username, group, uris)
                    groups = get_manual_groups(username)

                    return HttpResponse(json.dumps(
                        {'created': created, 'groups': groups['groups'], 'groups_map': groups['groups_map']}),
                        content_type='application/json', status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def delete_manual_groups(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        group_uri = body['group']
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    deleted = delete_group(username, group_uri)
                    groups = get_manual_groups(username)
                    return HttpResponse(json.dumps(
                        {'deleted': deleted, 'groups': groups['groups'], 'groups_map': groups['groups_map']}),
                        content_type='application/json', status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def reset_manual_groups(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        if valid_username(username):
            session_exists = check_exist_graph(username)
            if session_exists:
                try:
                    res = clear_manual_groups(username)
                    return HttpResponse(json.dumps(res), content_type='application/json',
                                        status=http.HTTPStatus.OK)
                except Exception as e:
                    print(type(e), e)
                    traceback.print_exc()
                    return HttpResponse('', content_type='application/json',
                                        status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            else:
                return HttpResponse('Invalid username', content_type='application/json',
                                    status=http.HTTPStatus.UNAUTHORIZED)
        else:
            return HttpResponse('Not logged in', content_type='application/json',
                                status=http.HTTPStatus.UNAUTHORIZED)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)
