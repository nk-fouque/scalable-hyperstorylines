import http

from django.http import HttpResponse
from .index import Index
import json
from django.templatetags.static import static
from hyperstorylines.libs.scenes.geometry import get_geometry
from hyperstorylines.libs.sparql.data_builder import build_dimensions_default, build_source, build_barchart, \
    build_dimension, build_dimension_hidden
from hyperstorylines.libs.sparql.query_builder import list_graphs, list_dimensions_classes, list_time_dimensions, \
    list_dimensions_literal, list_dimensions_next_node_classes, list_dimensions_next_node_literal, get_source_data, \
    get_barchart_data, list_dimensions_uri_properties
from hyperstorylines.libs.scenes.generator_sparql import ScenesGeneratorSPARQL, NestedScenesGeneratorSPARQL
from hyperstorylines.libs.hypergraph.aggregator_sparql_factory import aggregator_factory
from hyperstorylines.libs.hypergraph.aggregator_sparql_factory import aggregator_factory_serialize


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
        print(e)
        return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)


def get_dimensions(request):
    if request.method == 'GET':
        name = request.GET.get('q', None)
        if name is not None:
            try:
                dims_x = list_time_dimensions(name)
                dims_y = list_dimensions_classes(name)
                dims_z = list_dimensions_literal(name)
                dimensions = build_dimensions_default(dims_x, dims_y, dims_z)

                dims_hidden = list_dimensions_uri_properties(name)
                dimensions_hidden = build_dimension_hidden(dims_hidden)
                aggregations = dict()
                try:
                    for dim in dimensions:
                        aggregations[dim] = aggregator_factory_serialize(name, dimensions[dim])
                    for dim in dimensions_hidden:
                        if dim not in aggregations:
                            aggregations[dim] = aggregator_factory_serialize(name, dimensions_hidden[dim])
                except Exception as e:
                    print("NO AGGR")
                    print(e)

                data = {
                    'dimensions': dimensions,
                    'aggregations': aggregations
                }

                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(e)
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
        if name is not None:
            try:
                dims_agg_classes = list_dimensions_next_node_classes(name, agg_dim)
                dims_agg_literals = list_dimensions_next_node_literal(name, agg_dim)
                dimensions = build_dimension(dims_agg_classes, dims_agg_literals)
                aggregations = dict()
                try:
                    for dim in dimensions:
                        aggregations[dim] = aggregator_factory_serialize(name, dimensions[dim])

                    print(aggregations)
                except Exception as e:
                    print("NO AGGR")
                    print(e)

                data = {
                    'aggregations': aggregations
                }

                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(e)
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
                print(e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_barchart(request):
    if request.method == 'GET':
        dataset_name = request.GET.get('name', None)  # Dataset name
        dim = request.GET.get('dim', None)
        if dataset_name is not None and dim is not None:
            try:
                print(dim)
                data_rdf = get_barchart_data(dataset_name, dim)
                data = build_barchart(data_rdf, dataset_name, dim)
                return HttpResponse(json.dumps(data), content_type='application/json')
            except Exception as e:
                print(e)
                return HttpResponse('', content_type='application/json', status=http.HTTPStatus.INTERNAL_SERVER_ERROR)
        else:
            return HttpResponse('No dataset or scene specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_scenes(request):
    if request.method == 'GET':
        name = request.GET.get('name', None)
        dim_x = request.GET.get('xDim', None)
        dim_y = request.GET.get('yDim', None)
        dim_z = request.GET.get('zDim', None)
        aggr_x = request.GET.get('xAggr', None)
        aggr_y = request.GET.get('yAggr', None)
        aggr_z = request.GET.get('zAggr', None)
        aggr_type_x = request.GET.get('xAggrType', None)
        aggr_type_y = request.GET.get('yAggrType', None)
        aggr_type_z = request.GET.get('zAggrType', None)
        order_x = request.GET.get('xDimOrder', None)
        order_y = request.GET.get('yDimOrder', None)
        order_z = request.GET.get('zDimOrder', None)
        color_y = request.GET.get('yColors', None)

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

        aggregator_x = aggregator_factory(None, name, dim_x, aggr_type_x)
        aggregator_y = aggregator_factory(None, name, dim_y, aggr_type_y)
        aggregator_z = aggregator_factory(None, name, dim_z, aggr_type_z)

        if name is not None:
            scenes, nodes_dict, color_aggr = ScenesGeneratorSPARQL().get_scenes(
                name, dim_x, dim_y, dim_z,
                filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships,
                aggr_x, aggr_y, aggr_z,
                aggregator_x, aggregator_y, aggregator_z,
                order_x, order_y, order_z,
                color_y, optional_dims, display_limit)
            # geometry = get_geometry(name)
            return HttpResponse(json.dumps({
                'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': [], 'color_aggr': color_aggr
            }), content_type='application/json')
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)


def get_nested_scenes(request):
    if request.method == 'GET':
        name = request.GET.get('name', None)
        dim_x = request.GET.get('xDim', None)
        dim_y = request.GET.get('yDim', None)
        dim_z = request.GET.get('zDim', None)
        aggr_x = request.GET.get('xAggr', None)
        aggr_y = request.GET.get('yAggr', None)
        aggr_z = request.GET.get('zAggr', None)
        aggr_type_x = request.GET.get('xAggrType', None)
        aggr_type_y = request.GET.get('yAggrType', None)
        aggr_type_z = request.GET.get('zAggrType', None)
        order_x = request.GET.get('xDimOrder', None)
        order_y = request.GET.get('yDimOrder', None)
        order_z = request.GET.get('zDimOrder', None)
        color_y = request.GET.get('yColors', None)
        scene_x = request.GET.get('scene_to_expand', None)
        scene_keynode_name = request.GET.get('keyEntityName', None)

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

        aggregator_x = aggregator_factory(None, name, dim_x, aggr_type_x)
        aggregator_y = aggregator_factory(None, name, dim_y, aggr_type_y)
        aggregator_z = aggregator_factory(None, name, dim_z, aggr_type_z)

        if name is not None:
            scenes, nodes_dict, _ = NestedScenesGeneratorSPARQL().get_scenes(
                name, dim_x, dim_y, dim_z,
                filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships,
                aggr_x, aggr_y, aggr_z, aggregator_x, aggregator_y, aggregator_z,
                order_x, order_y, order_z,
                color_y, optional_dims, display_limit,
                scene_x, scene_keynode_name)
            # geometry = get_geometry(name)
            # TODO: TEST THIS:
            # scenes, nodes_dict = IdsCleaner.clean(scenes, nodes_dict)
            return HttpResponse(json.dumps({'scenes': scenes, 'nodes_dict': nodes_dict, 'geometry': []}),
                                content_type='application/json')
        else:
            return HttpResponse('No dataset specified', content_type='application/json',
                                status=http.HTTPStatus.BAD_REQUEST)
    else:
        return HttpResponse('Not GET Request', content_type='application/json', status=http.HTTPStatus.BAD_REQUEST)
