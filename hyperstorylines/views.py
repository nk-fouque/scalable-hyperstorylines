import http

from django.http import HttpResponse
from .index import Index
import json
from django.templatetags.static import static
from hyperstorylines.libs.scenes.geometry import get_geometry
from hyperstorylines.libs.sparql.data_builder import build_dimensions_default, build_source, build_barchart, \
    build_base_types, build_search_entities, build_all_edges
from hyperstorylines.libs.sparql.query_builder import list_graphs, list_dimensions_classes, list_time_dimensions, \
    list_dimensions_literal, get_source_data, get_barchart_data, list_dimensions_uri_properties, list_base_types, \
    get_search_entity_data, get_all_relationships, get_search_literal_data
from hyperstorylines.libs.scenes.generator_sparql import ScenesGeneratorSPARQL, NestedScenesGeneratorSPARQL
from hyperstorylines.libs.hypergraph.aggregator_sparql_factory import aggregator_get_serialize
from .libs.hypergraph.aggregator_sparql_query import HypergraphAggregatorSPARQL
from .libs.sparql.session_management import check_exist_graph, create_session_graph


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
    try:
        graphs = list_graphs()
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
        name = request.GET.get('q', None)
        if name is not None:
            try:
                types = list_base_types(name)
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
        name = request.GET.get('q', None)
        typ = request.GET.get('type', None)
        if name is not None:
            try:
                dim_time = list_time_dimensions(name, typ)
                dim_nodes = list_dimensions_classes(name, typ)
                dim_literals = list_dimensions_literal(name, typ)
                dims_redundant = list_dimensions_uri_properties(name, typ)
                dimensions = build_dimensions_default(dim_time, dim_nodes, dim_literals, dims_redundant)

                aggregations = dict()
                try:
                    for dim in dimensions:
                        aggregations[dim] = aggregator_get_serialize(name, [dim],
                                                                     [dimensions[dim]['type']])
                except Exception as e:
                    print("NO AGGR")
                    print(type(e), e)

                data = {
                    'dimensions': dimensions,
                    'aggregations': aggregations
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
    if request.method == 'GET':
        name = request.GET.get('q', None)
        agg_dim = request.GET.get('aggDim', None)
        if agg_dim is not None:
            agg_dim = agg_dim.split('>')
        agg_dim_type = request.GET.get('dimType', None)
        if agg_dim_type is not None:
            agg_dim_type = agg_dim_type.split('>')

        if name is not None:
            try:
                aggregations = dict()
                try:
                    aggregator = aggregator_get_serialize(name, agg_dim, agg_dim_type)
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
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_source(request):
    if request.method == 'GET':
        name = request.GET.get('q', None)
        dataset_name = request.GET.get('i', None)  # Dataset name
        if dataset_name is not None and name is not None:
            if name.startswith('aggr_'):
                name = name[5:]
            try:
                data_rdf = get_source_data(dataset_name, name)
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
        dataset_name = request.GET.get('name', None)  # Dataset name
        base_type = request.GET.get('type', None)
        dim = request.GET.get('dim', None)
        if dataset_name is not None and dim is not None:
            try:
                data_rdf = get_barchart_data(dataset_name, dim)
                data = build_barchart(data_rdf, dataset_name, base_type, dim)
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
        dataset_name = request.GET.get('name', None)
        base_type = request.GET.get('base', None)
        search_input = request.GET.get('search', None)
        search_strings = request.GET.get('strings', None)
        if dataset_name is not None and base_type is not None and search_input is not None:
            try:
                data_rdf = get_search_entity_data(dataset_name, base_type, search_input)
                data = build_search_entities(data_rdf)

                if search_strings == 'true':
                    data_rdf = get_search_literal_data(dataset_name, base_type, search_input)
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
        dataset_name = request.GET.get('name', None)
        base_type = request.GET.get('base', None)
        entity_input = request.GET.get('entity', None)
        if dataset_name is not None and base_type is not None and entity_input is not None:
            try:
                data_rdf = get_all_relationships(dataset_name, base_type, entity_input)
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
    if request.method == 'GET':
        name = request.GET.get('name', None)
        typ = request.GET.get('type', None)
        dim_x = request.GET.get('xDim', None)
        dim_y = request.GET.get('yDim', None)
        dim_z = request.GET.get('zDim', None)
        dim_type_x = request.GET.get('xDimType', None)
        dim_type_y = request.GET.get('yDimType', None)
        dim_type_z = request.GET.get('zDimType', None)
        order_x = request.GET.get('xDimOrder', None)
        order_y = request.GET.get('yDimOrder', None)
        order_z = request.GET.get('zDimOrder', None)

        x_from = request.GET.get('xFrom', None)
        x_to = request.GET.get('xTo', None)

        aggr_x = request.GET.get('xAggr', None)
        aggr_type_x = request.GET.get('xAggrType', None)
        if aggr_x is not None and aggr_type_x is not None:
            aggregator_x = HypergraphAggregatorSPARQL('x', 'x_aggr', aggr_x.split('>'), aggr_type_x.split('>'))
        else:
            aggregator_x = None

        aggr_y = request.GET.get('yAggr', None)
        aggr_type_y = request.GET.get('yAggrType', None)
        if aggr_y is not None and aggr_type_y is not None:
            aggregator_y = HypergraphAggregatorSPARQL('y', 'y_aggr', aggr_y.split('>'), aggr_type_y.split('>'))
        else:
            aggregator_y = None

        aggr_z = request.GET.get('zAggr', None)
        aggr_type_z = request.GET.get('zAggrType', None)
        if aggr_z is not None and aggr_type_z is not None:
            aggregator_z = HypergraphAggregatorSPARQL('z', 'z_aggr', aggr_z.split('>'), aggr_type_z.split('>'))
        else:
            aggregator_z = None

        color_y = request.GET.get('yColors', None)
        aggr_type_color = request.GET.get('colorAggrType', None)
        if color_y is not None and aggr_type_color is not None:
            if aggregator_y is None:
                aggregator_color = HypergraphAggregatorSPARQL('y', 'yColor', [color_y], [aggr_type_color])
            else:
                aggregator_color = HypergraphAggregatorSPARQL('y_aggr', 'yColor', [color_y], [aggr_type_color])
        else:
            aggregator_color = None

        filtered_entities = request.GET.get('filteredEntities', None)
        if filtered_entities is not None:
            filtered_entities = filtered_entities.split(' ')
        else:
            filtered_entities = []

        filtered_aggr_entities = request.GET.get('filteredAggrEntities', None)
        if filtered_aggr_entities is not None:
            filtered_aggr_entities = filtered_aggr_entities.split(' ')
        else:
            filtered_aggr_entities = []

        terms_for_entities = request.GET.get('termsForEntities', "")

        terms_for_relationships = request.GET.get(
            'termsForRelationships', None)
        if terms_for_relationships is not None:
            terms_for_relationships = terms_for_relationships.split(' ')
        else:
            terms_for_relationships = []

        optional_dims = request.GET.get('optDims', None)
        if optional_dims is not None:
            optional_dims = optional_dims.split(' ')
        else:
            optional_dims = []

        display_limit = request.GET.get('edgesLimit', 200)

        if name is not None:
            try:
                scenes, nodes_dict, color_aggr = ScenesGeneratorSPARQL().get_scenes(
                    name, typ, dim_x, dim_y, dim_z,
                    dim_type_x, dim_type_y, dim_type_z,
                    filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships,
                    aggr_x, aggr_y, aggr_z,
                    aggregator_x, aggregator_y, aggregator_z,
                    order_x, order_y, order_z,
                    color_y, aggregator_color, x_from, x_to,
                    optional_dims, display_limit)
                # geometry = get_geometry(name)
                return HttpResponse(json.dumps({
                    'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': [], 'color_aggr': color_aggr
                }), content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_nested_scenes(request):
    if request.method == 'GET':
        name = request.GET.get('name', None)
        typ = request.GET.get('type', None)
        dim_x = request.GET.get('xDim', None)
        dim_y = request.GET.get('yDim', None)
        dim_z = request.GET.get('zDim', None)
        dim_type_x = request.GET.get('xDimType', None)
        dim_type_y = request.GET.get('yDimType', None)
        dim_type_z = request.GET.get('zDimType', None)
        order_x = request.GET.get('xDimOrder', None)
        order_y = request.GET.get('yDimOrder', None)
        order_z = request.GET.get('zDimOrder', None)
        scene_x = request.GET.get('scene_to_expand', None)
        scene_keynode_name = request.GET.get('keyEntityName', None)

        aggr_x = request.GET.get('xAggr', None)
        aggr_type_x = request.GET.get('xAggrType', None)
        if aggr_x is not None and aggr_type_x is not None:
            aggregator_x = HypergraphAggregatorSPARQL('x', 'x_nest', aggr_x.split('>'), aggr_type_x.split('>'))
        else:
            aggregator_x = None

        aggr_y = request.GET.get('yAggr', None)
        aggr_type_y = request.GET.get('yAggrType', None)
        if aggr_y is not None and aggr_type_y is not None:
            aggregator_y = HypergraphAggregatorSPARQL('y', 'y_aggr', aggr_y.split('>'), aggr_type_y.split('>'))
        else:
            aggregator_y = None

        aggr_z = request.GET.get('zAggr', None)
        aggr_type_z = request.GET.get('zAggrType', None)
        if aggr_z is not None and aggr_type_z is not None:
            aggregator_z = HypergraphAggregatorSPARQL('z', 'z_aggr', aggr_z.split('>'), aggr_type_z.split('>'))
        else:
            aggregator_z = None

        color_y = request.GET.get('yColors', None)
        aggr_type_color = request.GET.get('colorAggrType', None)
        if color_y is not None and aggr_type_color is not None:
            if aggregator_y is None:
                aggregator_color = HypergraphAggregatorSPARQL('y', 'yColor', [color_y], [aggr_type_color])
            else:
                aggregator_color = HypergraphAggregatorSPARQL('y_aggr', 'yColor', [color_y], [aggr_type_color])
        else:
            aggregator_color = None

        filtered_entities = request.GET.get('filteredEntities', None)
        if filtered_entities is not None:
            filtered_entities = filtered_entities.split(' ')
        else:
            filtered_entities = []

        filtered_aggr_entities = request.GET.get('filteredAggrEntities', None)
        if filtered_aggr_entities is not None:
            filtered_aggr_entities = filtered_aggr_entities.split(' ')
        else:
            filtered_aggr_entities = []

        terms_for_entities = request.GET.get('termsForEntities', "")

        terms_for_relationships = request.GET.get(
            'termsForRelationships', None)
        if terms_for_relationships is not None:
            terms_for_relationships = terms_for_relationships.split(' ')
        else:
            terms_for_relationships = []

        optional_dims = request.GET.get('optDims', None)
        if optional_dims is not None:
            optional_dims = optional_dims.split(' ')
        else:
            optional_dims = []

        display_limit = request.GET.get('edgesLimit', 100)

        if name is not None:
            try:
                scenes, nodes_dict, _ = NestedScenesGeneratorSPARQL().get_scenes(
                    name, typ, dim_x, dim_y, dim_z, dim_type_x, dim_type_y, dim_type_z,
                    filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships,
                    aggr_x, aggr_y, aggr_z, aggregator_x, aggregator_y, aggregator_z,
                    order_x, order_y, order_z,
                    color_y, aggregator_color,
                    optional_dims, display_limit,
                    scene_x, scene_keynode_name)
                # geometry = get_geometry(name)
                # TODO: Reimplement this:
                # scenes, nodes_dict = IdsCleaner.clean(scenes, nodes_dict)
                return HttpResponse(json.dumps({'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': []}),
                                    content_type='application/json')
            except Exception as e:
                print(type(e), e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def login(request):
    if request.method == 'POST':
        body_unicode = request.body.decode('utf-8')
        body = json.loads(body_unicode)
        username = body['username']
        session_exists = check_exist_graph(username)
        if session_exists:
            create_session_graph(username)
            return HttpResponse(json.dumps({'status': 'existing'}), content_type='application/json',
                                status=http.HTTPStatus.OK)
        else:
            create_session_graph(username)
            return HttpResponse(json.dumps({'status': 'existing'}), content_type='application/json',
                                status=http.HTTPStatus.OK)
    else:
        return HttpResponse('Not POST Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)
