import http
import json
import traceback
from urllib.error import URLError

from SPARQLWrapper.SPARQLExceptions import EndPointInternalError
from django.http import HttpResponse

from .index import Index
from .libs.hypergraph.aggregator_sparql_factory import aggregator_get_serialize
from .libs.hypergraph.dimension_sparql_query import HypergraphDimensionSPARQL
from .libs.scenes.generator_sparql import ScenesGeneratorSPARQL, NestedScenesGeneratorSPARQL
from .libs.scenes.geometry import get_geometry
from .libs.sparql.data_builder import build_dimensions_default, build_source, build_barchart, \
    build_base_types, build_search_entities, build_all_edges, build_search_entities_features
from .libs.sparql.query_builder import list_graphs, list_dimensions_classes, list_time_dimensions, \
    list_dimensions_literal, get_source_data, get_barchart_data, list_dimensions_uri_properties, list_base_types, \
    get_search_entity_data, get_all_relationships, get_search_literal_data, list_dimensions_skos_concepts, \
    get_default_entity_selector, get_source_statements_data, get_search_entity_feature_data, \
    get_manual_group_entity_selector, get_search_entity_group_data, list_dimensions_geonames_features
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
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        if 'Errno 111' in str(e):
            return HttpResponse('Data server : Connection refused', content_type='application/json',
                                status=http.HTTPStatus.BAD_GATEWAY)
        else:
            return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_base_types(request):
    if request.method != 'GET':
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)
    dataset = request.GET.get('dataset', None)
    username = request.GET.get('username', None)
    if dataset is not None:
        try:
            types = list_base_types(dataset, username)
            data = {"types": build_base_types(types)}
            return HttpResponse(json.dumps(data), content_type='application/json')
        except URLError as e:
            return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                                status=http.HTTPStatus.NOT_FOUND)
        except EndPointInternalError as e:
            print(type(e), e)
            if "Virtuoso 42000 Error" in str(e):
                return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                    content_type='application/json',
                                    status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
            elif "ANYTIME timeout" in str(e):
                return HttpResponse(f'Query Timed Out',
                                    content_type='application/json',
                                    status=http.HTTPStatus.GATEWAY_TIMEOUT)
            else:
                return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                    status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        except Exception as e:
            print(type(e), e)
            return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    else:
        return HttpResponse('No dataset specified', content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)


def get_dimensions(request):
    if request.method != 'GET':
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        dataset = request.GET['dataset']
        username = request.GET['username']
        typ = request.GET['type']
    except KeyError as e:
        return HttpResponse(f'Missing non-optional parameter : {str(e)}', content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    try:
        dim_time = list_time_dimensions(typ, dataset, username)
        dim_nodes = list_dimensions_classes(typ, dataset, username)
        dim_literals = list_dimensions_literal(typ, dataset, username)
        dims_redundant = list_dimensions_uri_properties(typ, dataset, username)
        dims_skos_concepts = list_dimensions_skos_concepts(typ, dataset, username)
        dims_geonames_features = list_dimensions_geonames_features(typ, dataset, username)
        dimensions = build_dimensions_default(dim_time, dim_nodes, dim_literals, dims_redundant,
                                              dims_skos_concepts, dims_geonames_features)

        data = {
            'dimensions': dimensions,
        }

        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_dimensions_after_agg(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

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
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_source(request):
    if request.method != 'GET':
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        uri = request.GET['q']
        dataset = request.GET['dataset']
        username = request.GET.get('username', None)
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if uri.startswith('aggr_'):
        uri = uri[5:]
    try:
        source_data = get_source_data(uri, dataset, username)
        source_statements = get_source_statements_data(uri, dataset, username)
        data = build_source(uri, source_data, source_statements)
        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_barchart(request):
    if request.method != 'GET':
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        dim = request.GET['dim']
        dataset = request.GET['dataset']
        base_type = request.GET.get('type', None)
        username = request.GET.get('username', None)
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    try:
        data_rdf = get_barchart_data(dim, dataset=dataset, username=username)
        data = build_barchart(data_rdf, base_type, dim, dataset, username)
        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        print(type(e), e)
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_search_entity(request):
    if request.method != 'GET':
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        dataset = request.GET['dataset']
        base_type = request.GET['base']
        search_input = request.GET['search']
        username = request.GET.get('username', None)
        search_strings = request.GET.get('strings', None)
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    try:
        data_rdf = get_search_entity_data(base_type, search_input, dataset, username)
        data_manual_group = get_search_entity_group_data(base_type, search_input, dataset, username)
        data = build_search_entities(data_rdf, data_manual_group)

        if search_strings == 'true':
            data_rdf = get_search_literal_data(base_type, search_input, dataset, username)
            data += build_search_entities(data_rdf, strings=True)
            pass

        data.sort(key=lambda x: int(x['count']), reverse=True)
        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_search_entities_feature(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)

    try:
        username = body.get('username', None)
        dataset = body['dataset']
        base_type = body['baseType']
        time_dim = body['timeDim']
        entity_dim = body['entityDim']

    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    try:

        x_select = HypergraphDimensionSPARQL('x', time_dim, aggr_var='value').get_select_query(no_label=True)
        dim_selector = HypergraphDimensionSPARQL('entity', entity_dim, aggr_var='value').get_select_query(
            x_select=x_select, no_label=True)
        data_rdf = get_search_entity_feature_data(base_type, dim_selector, x_select, dataset, username)
        data = build_search_entities_features(data_rdf)
        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_entity_relationships(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)

    try:
        username = body.get('username', None)
        dataset = body['dataset']
        base_type = body['baseType']
        entity_query = body.get('entityQuery', None)
        entity_input = body['entity']
        manual_groups = body['userKnowledge']['manualGroups']

    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    try:
        if entity_input in manual_groups:
            entity_selector = get_manual_group_entity_selector(entity_input)
        else:
            if entity_query is not None:
                entity_selector = HypergraphDimensionSPARQL('entity', entity_query).get_select_query()
            else:
                entity_selector = get_default_entity_selector(entity_input)
        data_rdf = get_all_relationships(base_type, entity_selector, dataset, username)
        data = build_all_edges(data_rdf)
        return HttpResponse(json.dumps(data), content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out : Maybe add some filters to make the query more efficient',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_scenes(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)
    geometry = body.get('geometry', {})
    try:
        geometry = get_geometry(geometry)
        try:
            scenes_generator = ScenesGeneratorSPARQL(body)
        except (ValueError, KeyError) as e:
            return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)

        scenes, nodes_dict, color_aggr, hybrid = scenes_generator.get_scenes()
        count_info = scenes_generator.get_count_info()
        return HttpResponse(
            json.dumps({'scenes': scenes, 'nodes_dict': nodes_dict, 'color_aggr': color_aggr,
                        'hybrid': hybrid, 'geometry': geometry, 'count_info': count_info}),
            content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out : Maybe add some filters to make the query more efficient',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_nested_scenes(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)
    try:
        try:
            scenes_generator = NestedScenesGeneratorSPARQL(body)
        except (ValueError, KeyError) as e:
            return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)

        scenes, nodes_dict, color_aggr, hybrid = scenes_generator.get_scenes()
        count_info = scenes_generator.get_count_info()
        # geometry = get_geometry(name)
        # TODO: Reimplement this:
        # scenes, nodes_dict = IdsCleaner.clean(scenes, nodes_dict)
        return HttpResponse(
            json.dumps({'scenes': scenes, 'nodes_dict': nodes_dict, 'color_aggr': color_aggr,
                        'hybrid': hybrid, 'geometry': [], 'count_info': count_info}),
            content_type='application/json')
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out : Maybe add some filters to make the query more efficient',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def login(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)
    username = body.get('username', None)
    if not valid_username(username):
        return HttpResponse('Not a valid username', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        session = get_session(username)
        return HttpResponse(json.dumps(session), content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def set_current_dataset(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)

    try:
        username = body.get('username', None)
        dataset = body['dataset']
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        res = change_dataset(username, dataset)
        return HttpResponse(json.dumps(res), content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def set_current_base_type(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        base_type = body['baseType']
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        res = change_base_type(username, base_type)
        return HttpResponse(json.dumps(res), content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def add_group_same_as(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        uris = body['uris']
        keep = body.get('keep', [])
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        res = insert_same_as(username, uris, keep)
        return HttpResponse(json.dumps(res), content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def add_group_manual(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        uris = body['uris']
        group = body['group'].strip()
        if group == '':
            group = 'unnamed_group'
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        created = insert_new_group(username, group, uris)
        groups = get_manual_groups(username)
        return HttpResponse(json.dumps(
            {'created': created, 'groups': groups['groups'], 'groups_map': groups['groups_map']}),
            content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def delete_manual_groups(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
        group_uri = body['group']
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        deleted = delete_group(username, group_uri)
        groups = get_manual_groups(username)
        return HttpResponse(json.dumps(
            {'deleted': deleted, 'groups': groups['groups'], 'groups_map': groups['groups_map']}),
            content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def reset_manual_groups(request):
    if request.method != 'POST':
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)

    try:
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)

        username = body.get('username', None)
    except (ValueError, KeyError) as e:
        return HttpResponse('Missing non-optional parameter : {}'.format(e), content_type='application/json',
                            status=http.HTTPStatus.BAD_REQUEST)

    if not valid_username(username):
        return HttpResponse('Invalid username', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

    try:
        session_exists = check_exist_graph(username)
        if not session_exists:
            return HttpResponse('Not logged in', content_type='application/json', status=http.HTTPStatus.UNAUTHORIZED)

        res = clear_manual_groups(username)
        return HttpResponse(json.dumps(res), content_type='application/json', status=http.HTTPStatus.OK)
    except URLError as e:
        return HttpResponse(f'Impossible to connect to RDF Store : {e}', content_type='application/json',
                            status=http.HTTPStatus.NOT_FOUND)
    except EndPointInternalError as e:
        print(type(e), e)
        if "Virtuoso 42000 Error" in str(e):
            return HttpResponse(f'Query refused by RDF Store : Estimated execution time exceeds the limit',
                                content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        elif "ANYTIME timeout" in str(e):
            return HttpResponse(f'Query Timed Out',
                                content_type='application/json',
                                status=http.HTTPStatus.GATEWAY_TIMEOUT)
        else:
            return HttpResponse(f'RDF Store Internal Error', content_type='application/json',
                                status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
    except Exception as e:
        print(type(e), e)
        traceback.print_exc()
        return HttpResponse(str(e).split('\n', 1)[0], content_type='application/json',
                            status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
