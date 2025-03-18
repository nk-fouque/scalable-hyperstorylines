import copy
import functools
import locale

from hyperstorylines.libs.hypergraph.dimension_sparql_query import HypergraphDimensionSPARQL
from hyperstorylines.libs.scenes.generator_abstract import ScenesGeneratorAbstract
from hyperstorylines.libs.sparql.data_builder import build_nodes_edges, build_nested_empty
from hyperstorylines.libs.sparql.query_builder import get_edges_generator, get_nested_generator


class ScenesGeneratorSPARQL(ScenesGeneratorAbstract):
    def __init__(self, config):
        super().__init__()

        try:
            self.username = config.get('username', None)
            self.dataset = config['dataset']

            self.base_type = config['baseType']
            dims = config['dims']
            self.dim_x = HypergraphDimensionSPARQL('x', dims['x'])
            self.dim_y = HypergraphDimensionSPARQL('y', dims['y'], user_knowledge=True)
            self.dim_z = HypergraphDimensionSPARQL('z', dims['z'])
            self.optional_dims = []
            for i, dim in enumerate(dims.get('optional', [])):
                self.optional_dims.append(HypergraphDimensionSPARQL('dim' + str(i), dim, optional=True))

            self.time = self.dim_x.uri

            self.filtered_entities = config['filtered'].get('entities', [])
            self.filtered_aggr_entities = []
            for i, filtered_aggr_entity in enumerate(config['filtered'].get('aggrEntities', [])):
                filtered_aggregator = filtered_aggr_entity['aggregator']
                filtered_selector = HypergraphDimensionSPARQL(f'f{i}', filtered_aggregator, optional=False)
                self.filtered_aggr_entities.append(filtered_selector)
            self.filtered_manual_groups = config['filtered'].get('manualGroups', [])
            self.terms_for_relationships = config['filtered'].get('termsForRelationships', [])

            self.tracked_entities = config['tracked'].get('entities', [])
            self.tracked_aggr_entities = []
            for i, tracked_aggr_entity in enumerate(config['tracked'].get('aggrEntities', [])):
                tracked_aggregator = tracked_aggr_entity['aggregator']
                tracked_selector = HypergraphDimensionSPARQL(f't{i}', tracked_aggregator, optional=True,
                                                             aggr_var='tracked')
                self.tracked_aggr_entities.append(tracked_selector)
            self.tracked_terms = config['tracked'].get('terms', [])

            self.manual_groups = config['userKnowledge']['manualGroups']
            self.manual_groups_map = config['userKnowledge']['manualGroupsMap']
            self.hidden_entities = config['userKnowledge']['hiddenEntities']

            # Hack to get all groups and their nested groups because transitive queries will not work here
            tracked_manual_groups = set(config['tracked'].get('manualGroups', []))
            l = 0
            while l != len(tracked_manual_groups):
                l = len(tracked_manual_groups)
                for g in self.manual_groups_map:
                    if self.manual_groups_map[g] in tracked_manual_groups:
                        tracked_manual_groups.add(g)
            self.tracked_manual_groups = tracked_manual_groups

            # Options need to have defaults defined here
            self.display_limit = config['options'].get('edgesLimit', 200)
            self.filter_combination_mode = config['options'].get('filterCombinationMode', 'OR')

        except KeyError as e:
            raise ValueError('Missing required parameter {}'.format(e))

    def get_scenes(self):

        # 1) LOAD THE DATA FROM DATABASE
        query_result, count_result = get_edges_generator(self)

        # 1.5) SAVE THE COUNT INFORMATION
        self.count_info = {i: count_result['results']['bindings'][0][i]['value'] for i in
                           count_result['results']['bindings'][0]}

        # 2) COMPUTE HYPERGRAPH
        data = build_nodes_edges(query_result, self.dim_x.uri, self.dim_y.uri, self.dim_z.uri,
                                 [opt.uri for opt in self.optional_dims],
                                 self.dim_x.aggregator.get_aggregation_dim_string(),
                                 self.dim_y.aggregator.get_aggregation_dim_string(),
                                 self.dim_z.aggregator.get_aggregation_dim_string(),
                                 self.manual_groups, self.manual_groups_map, self.hidden_entities,
                                 self.display_limit)
        self.original_hyp = copy.deepcopy(data)

        # 3) COMPUTE AGGREGATION
        self.aggr_hyp = copy.deepcopy(data)
        self.compute_relationship_matrix()
        self.color_aggr = data['colors']
        self.hybrid = data['hybrid']

        # 4) RETURN COMPUTED NESTED SCENES
        return self._compute_scenes(self.dim_x.uri, self.dim_y.uri, self.dim_z.uri,
                                    self.dim_x.aggregator.uri, self.dim_y.aggregator.uri, self.dim_z.aggregator.uri,
                                    self.dim_x.order, self.dim_y.order, self.dim_z.order)

    def get_count_info(self):
        return self.count_info

    def compute_relationship_matrix(self):
        ori_matrix = self.aggr_hyp['relations_matrix']
        self.aggr_hyp['relations_matrix'] = {}
        for dim1 in ori_matrix:
            self.aggr_hyp['relations_matrix'][dim1] = {}
            for dim2 in ori_matrix:
                self.aggr_hyp['relations_matrix'][dim1][dim2] = []
        for edge_id in self.aggr_hyp['edges']:
            edge = self.aggr_hyp['edges'][edge_id]
            for dim1 in edge['node_types_ids']:
                for dim2 in edge['node_types_ids']:
                    if len(edge['node_types_ids'][dim1]) > 0 and len(edge['node_types_ids'][dim2]) > 0:
                        self.aggr_hyp['relations_matrix'][dim1][dim2].append(edge_id)
                        self.aggr_hyp['relations_matrix'][dim2][dim1].append(edge_id)
        for dim1 in ori_matrix:
            for dim2 in ori_matrix:
                self.aggr_hyp['relations_matrix'][dim1][dim2] = list(
                    set(self.aggr_hyp['relations_matrix'][dim1][dim2]))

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
                        new_scene['nNested'] = len(set(edge['node_types_ids'][dim_z]))
                        scenes.append(new_scene)
                else:
                    new_scene = self._create_scene(
                        chtrs, date, edge,
                        dim_x, dim_y, dim_z, aggr_x, aggr_y, aggr_z, order_x, order_y, order_z,
                        ori_valid_edges, edges_ori_dict, node_x)
                    new_scene['edge'] = edge
                    new_scene['nNested'] = len(set(edge['node_types_ids'][dim_z]))
                    scenes.append(new_scene)

        # ADD ALL ORIGINAL NODES TO SHOW THEM WITH THE ARTICLES
        # for node_id, node in self.original_hyp['nodes'].items():
        #    if node_id not in nodes_dict:
        #        nodes_dict[node['id']] = node
        # for node_id in nodes:
        #     node = nodes[node_id]
        #     if 'aggregated_nodes_ids' in node:
        #         for n_id in node['aggregated_nodes_ids']:
        #             if n_id not in nodes_dict:
        #                 nodes_dict[n_id] = nodes_ori_dict[n_id]

        scenes = self._sort_scenes(scenes, order_x)

        return (scenes, nodes_dict, self.color_aggr, self.hybrid)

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
        new_scene['aggregatedCharactersIds'] = []
        # new_scene['isFake'] = False

        # TODO: WHEN ADDING TERM ENTITIES
        # chtrs.forEach(n => {
        #     if (n != undefined) {
        #     if (n.isFake) {
        #         new_scene.isFake = true
        #     }
        #     }
        # })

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
    def __init__(self, config):
        super().__init__(config)

        try:
            scene = config['scene']
            self.scene_x = scene['uri']
            self.scene_keynode_name = scene['keyEntityName']
            self.nested_scenes = scene['nestedEdges']

            config['dims']['x']['aggr'] = None
            self.dim_x = HypergraphDimensionSPARQL('x', config['dims']['x'])  # x_aggr is removed to disaggregate edges

        except KeyError as e:
            raise ValueError('Missing required parameter {}'.format(e))

    def get_scenes(self):
        # 1) LOAD THE DATA FROM DATABASE
        query_result, count_result = get_nested_generator(self)

        # 1.5) SAVE THE COUNT INFORMATION
        self.count_info = {i: count_result['results']['bindings'][0][i]['value'] for i in
                           count_result['results']['bindings'][0]}

        # Unsure why I needed that at some point, keep comments just in case
        # dim_time = list_time_dimensions(self.base_type, self.dataset, self.username)
        # dim_nodes = list_dimensions_classes(self.base_type, self.dataset, self.username)
        # dim_literals = list_dimensions_literal(self.base_type, self.dataset, self.username)
        # dims_redundant = list_dimensions_uri_properties(self.base_type, self.dataset, self.username)
        # dims_skos_concepts = list_dimensions_skos_concepts(self.base_type, self.dataset, self.username)

        # 2) COMPUTE HYPERGRAPH
        data = build_nodes_edges(query_result, self.dim_x.uri, self.dim_y.uri, self.dim_z.uri,
                                 [opt.uri for opt in self.optional_dims],
                                 self.dim_x.aggregator.get_aggregation_dim_string(),
                                 self.dim_y.aggregator.get_aggregation_dim_string(),
                                 self.dim_z.aggregator.get_aggregation_dim_string(),
                                 self.manual_groups, self.manual_groups_map, self.hidden_entities,
                                 self.display_limit)
        data = build_nested_empty(data, self.dim_x.uri, self.dim_y.uri, self.dim_z.uri,
                                  [opt.uri for opt in self.optional_dims])
        # data['dimensions'] = build_dimensions_default(dim_time, dim_nodes, dim_literals, dims_redundant,
        #                                               dims_skos_concepts)

        self.original_hyp = copy.deepcopy(data)

        # 3) COMPUTE AGGREGATION
        self.aggr_hyp = copy.deepcopy(data)
        self.compute_relationship_matrix()
        self.color_aggr = data['colors']
        self.hybrid = data['hybrid']

        # 4) RETURN COMPUTED NESTED SCENES
        return self._compute_scenes(self.dim_x.uri, self.dim_y.uri, self.dim_z.uri,
                                    self.dim_x.aggregator.uri, self.dim_y.aggregator.uri, self.dim_z.aggregator.uri,
                                    self.dim_x.order, self.dim_y.order, self.dim_z.order,
                                    self.scene_keynode_name)
