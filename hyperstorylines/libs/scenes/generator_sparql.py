import copy
import functools
import locale
import hyperstorylines.libs.hypergraph.transformer as hypergraph_transformer
from hyperstorylines.libs.scenes.generator import ScenesGenerator
from hyperstorylines.libs.sparql.query_builder import get_edges, get_nested, list_dimensions_literal, list_dimensions, \
    list_time_dimensions
from hyperstorylines.libs.sparql.data_builder import build_nodes_edges, build_dimensions, build_nested_empty


class ScenesGeneratorSPARQL(ScenesGenerator):
    def get_scenes(self, dataset_name, dim_x, dim_y, dim_z,
                   filtered_entities, terms_for_entities, terms_for_relationships,
                   aggr_x, aggr_y, aggr_z, aggr_type_x, aggr_type_y, aggr_type_z,
                   order_x, order_y, order_z,
                   optional_dims, edges_limit):

        self.time = dim_x

        # 1) LOAD THE DATA & COMPUTE BASIC STATS
        query_result = get_edges(dataset_name, dim_x, dim_y, dim_z, optional_dims,
                                 filtered_entities, terms_for_entities, terms_for_relationships)
        data = build_nodes_edges(query_result, dim_x, dim_y, dim_z, optional_dims, edges_limit)
        # TODO: this is kinda ugly
        # base_node = data['nodes'][0]

        # # 2) FILTER THE DATA
        # index = Index(dataset_name)
        # sources_ids = index.get_Sources_ids(terms_for_relationships)
        # sources_edges = self._compute_sources_edges(data)
        # self._filter_data(data, dim_x, dim_y, dim_z, filtered_entities, terms_for_entities,
        #                   terms_for_relationships, sources_ids)
        #
        # 3) COMPUTE AGGREGATION
        # self._compute_hypergraph(data, dim_x, dim_y, dim_z,
        #                          aggr_x, aggr_y, aggr_z, aggr_type_x, aggr_type_y, aggr_type_z,
        #                          order_x, order_y, order_z)
        self.original_hyp = copy.deepcopy(data)
        self.aggr_hyp = hypergraph_transformer.apply_aggregation(data, dim_x, aggr_x, aggr_type_x, dataset_name)

        self._compute_color_aggregation(data, dim_y, aggr_y, aggr_type_y, dataset_name)

        # # 4) ADD TERM NODES IF NECESSARY
        # # self._process_searched_terms_for_relationships(
        # #     terms_for_relationships, dim_y, base_node, sources_ids, sources_edges)
        #
        # # 5) RETURN COMPUTED NESTED SCENES
        return self._compute_scenes(dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z)

    def _compute_color_aggregation(self, data, dim_y, aggr_y, aggr_type_y, dataset_name):
        color_aggr = hypergraph_transformer.apply_aggregation(data, dim_y, aggr_y, aggr_type_y, dataset_name)
        aggregations = []
        for node_id in color_aggr['nodes']:
            node = color_aggr['nodes'][node_id]
            if len(node['aggregated_nodes_ids']) > 0:
                aggregations.append({'name': node['name'],
                                     'nodes_ids': node['aggregated_nodes_ids']})
        self.color_aggr = aggregations

    def _compute_scenes(self, dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                        scene_keynode_name=None):
        valid_edges = self.aggr_hyp['relations_matrix'][dim_x][dim_y]
        ori_valid_edges = self.original_hyp['relations_matrix'][dim_x][dim_y]
        nodes = self.aggr_hyp['nodes']
        edges = self.aggr_hyp['edges']

        # AUXILIARY DICTIONARY
        nodes_dict = {}
        edges_ori_dict = self.original_hyp['edges']
        nodes_ori_dict = self.original_hyp['nodes']

        # CONTAINS IDS ONLY
        for node_id in nodes:
            nodes_dict[node_id] = nodes[node_id]

        # CREATE ONE OR MORE SCENES PER EDGE
        scenes = []
        for edge_id in edges:
            edge = edges[edge_id]
            if edge_id not in valid_edges:
                continue
            chtrs = []
            y_dim_nodes = edge['node_types_ids'][dim_y]
            for node_id in y_dim_nodes:
                # if node_id in related_nodes_y:
                chtrs.append(node_id)
            term_nodes = edge['node_types_ids']['term']
            for node_id in term_nodes:
                chtrs.append(node_id)

            chtrs = sorted(chtrs)

            x_dim_ids = edge['node_types_ids'][dim_x]
            z_dim_ids = edge['node_types_ids'][dim_z]
            for node_id in x_dim_ids:
                if node_id not in nodes_dict:
                    continue
                node_x = nodes_dict[node_id]
                date = self._get_date_for_scene(edge, nodes_dict)

                if scene_keynode_name is not None:
                    for node_z_id in z_dim_ids:
                        if node_z_id not in nodes_dict:
                            continue
                        node_z = nodes_dict[node_z_id]
                        new_scene = self._create_scene(
                            chtrs, date, edge,
                            dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                            ori_valid_edges, edges_ori_dict, node_x, node_z)
                        new_scene['edge'] = edge
                        scenes.append(new_scene)
                else:
                    new_scene = self._create_scene(
                        chtrs, date, edge,
                        dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                        ori_valid_edges, edges_ori_dict, node_x)
                    new_scene['edge'] = edge
                    scenes.append(new_scene)

        # ADD ALL ORIGINAL NODES TO SHOW THEM WITH THE ARTICLES
        # for node_id, node in self.original_hyp['nodes'].items():
        #    if node_id not in nodes_dict:
        #        nodes_dict[node['id']] = node
        for node_id in nodes:
            node = nodes[node_id]
            if 'aggregated_nodes_ids' in node:
                for n_id in node['aggregated_nodes_ids']:
                    if n_id not in nodes_dict:
                        nodes_dict[n_id] = nodes_ori_dict[n_id]

        scenes = self._sort_scenes(scenes, order_x)

        return (scenes, nodes_dict, self.color_aggr)

    def _create_scene(self, chtrs, date, edge,
                      dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                      valid_edges, edges_dict, node_x, node_z=None):
        # ignored_levels = hypergraph_transformer.get_ignored_levels(None, dim_x)
        new_scene = {}
        new_scene['charactersIds'] = chtrs
        new_scene['key'] = node_x['name']
        new_scene['keyEntity'] = node_x
        if node_z is not None:
            new_scene['keyZ'] = node_z['name']
            new_scene['keyEntityZ'] = node_z
        new_scene['date'] = date
        new_scene['keyFirstAppearance'] = node_x['first_appearance']
        new_scene['id'] = (edge['id'] + '_' + node_x['id'])
        new_scene['edgeId'] = edge['id']
        new_scene['isOpen'] = False
        new_scene['allRelatedEntities'] = edge['nodes_ids']
        # new_scene['isFake'] = False

        # TODO: WHEN ADDING TERM ENTITIES
        # chtrs.forEach(n => {
        #     if (n != undefined) {
        #     if (n.isFake) {
        #         new_scene.isFake = true
        #     }
        #     }
        # })
        # IM ASSUMING THIS IS ALWAYS A NON NESTED SCENES
        edges_to_consider = []
        z_dim_to_consider = []
        for edge_id in edge['original_edges_ids']:
            if edge_id in valid_edges:
                edges_to_consider.append(edge_id)
        for edge_id in edges_to_consider:
            edge_to_consider = edges_dict[edge_id]
            if len(edge_to_consider['node_types_ids'][dim_y]) == 0:
                continue
            if len(edge_to_consider['node_types_ids'][dim_z]) == 0:
                pass
            else:
                z_dim_to_consider = z_dim_to_consider + \
                                    edge_to_consider['node_types_ids'][dim_z]
            z_dim_to_consider = list(set(z_dim_to_consider))
            new_scene['nNested'] = len(z_dim_to_consider)

        return new_scene

    def _get_date_for_scene(self, edge, nodes_dict):
        possible_dates = []
        for node_id in edge['node_types_ids'][self.time]:
            if node_id in nodes_dict:
                possible_dates.append(nodes_dict[node_id]['name'])
        possible_dates.sort()
        return possible_dates[0]

    def _sort_scenes(self, scenes, order):
        if len(scenes) == 0:
            return []

        def compare_time(a, b):
            if a['keyFirstAppearance'] == b['keyFirstAppearance']:
                if a['key'] == b['key']:
                    return locale.strcoll(a['date'], b['date'])
                else:
                    return locale.strcoll(a['key'], b['key'])
            else:
                return locale.strcoll(a['keyFirstAppearance'], b['keyFirstAppearance'])

        def compare(a, b):
            if a['key'] == b['key']:
                return locale.strcoll(a['date'], b['date'])
            else:
                return locale.strcoll(a['key'], b['key'])

        keynode_type = scenes[0]['keyEntity']['type']
        if order == 'time' and keynode_type != 'time':
            return sorted(scenes, key=functools.cmp_to_key(compare_time))
        else:
            return sorted(scenes, key=functools.cmp_to_key(compare))


class NestedScenesGeneratorSPARQL(ScenesGeneratorSPARQL):
    def get_scenes(self, dataset_name, dim_x, dim_y, dim_z,
                   filtered_entities, terms_for_entities, terms_for_relationships,
                   aggr_x, aggr_y, aggr_z, aggr_type_x, aggr_type_y, aggr_type_z,
                   order_x, order_y, order_z,
                   optional_dims, edges_limit,
                   scene_edges, scene_keynode_name):
        # 1) LOAD THE DATA
        # file_data = open(static('hyperstorylines/datasets/storylines/' + dataset_name))
        # data = json.load(file_data)
        self.time = dim_x

        query_result = get_nested(dataset_name, dim_x, dim_y, dim_z, optional_dims, scene_edges)
        data = build_nodes_edges(query_result, dim_x, dim_y, dim_z, optional_dims, edges_limit)
        data = build_nested_empty(data, dim_x, dim_y, dim_z, optional_dims)
        print(len(data['nodes']))
        print(len(data['edges']))

        dims_x = list_time_dimensions(dataset_name)
        dims_y = list_dimensions(dataset_name)
        dims_z = list_dimensions_literal(dataset_name)
        data['dimensions'] = build_dimensions(dims_x, dims_y, dims_z)

        # # TODO: this is kinda ugly
        # base_node = data['nodes'][0]

        # 2) FILTER THE DATA
        # index = Index(dataset_name[:-5])
        # sources_ids = index.get_Sources_ids(terms_for_relationships)
        # self._filter_data(data, dim_x, dim_y, dim_z, filtered_entities,
        #                   terms_for_entities, terms_for_relationships, sources_ids)

        # 3) COMPUTE AGGREGATION
        # self._compute_hypergraph(data, dim_x, dim_y, dim_z,
        #                          aggr_x, aggr_y, aggr_z,
        #                          order_x, order_y, order_z,
        #                          scene_edges)
        self.original_hyp = copy.deepcopy(data)
        self.aggr_hyp = hypergraph_transformer.apply_aggregation(data, dim_z, aggr_z, aggr_type_z, dataset_name)
        self._compute_color_aggregation(data, dim_y, aggr_y, aggr_type_y, dataset_name)

        # 4) ADD TERM NODES IF NECESSARY
        # self._process_searched_terms_for_relationships(
        #     terms_for_relationships, dim_y, base_node, sources_ids, {})

        # 5) RETURN COMPUTED NESTED SCENES
        # ignored_levels = hypergraph_transformer.get_ignored_levels(None, dim_x)
        # if aggr_x in ignored_levels:
        #     scene_keynode_name = None
        # print(self.aggr_hyp['nodes'])
        return self._compute_scenes(dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                                    scene_keynode_name)
