import functools
import locale
import hyperstorylines.libs.hypergraph.transformer as hypergraph_transformer
from hyperstorylines.libs.index import Index
from django.templatetags.static import static
import json
import copy
from hyperstorylines.libs.scenes.ids_cleaner import IdsCleaner
from hyperstorylines.libs.scenes.generator_abstract import ScenesGeneratorAbstract


class ScenesGenerator(ScenesGeneratorAbstract):

    def get_scenes(self, dataset_name, dim_x, dim_y, dim_z,
                   filtered_entities, terms_for_entities, terms_for_relationships,
                   aggr_x, order_x, aggr_y):
        # 1) LOAD THE DATA & COMPUTE BASIC STATS
        file_data = open(static('hyperstorylines/datasets/storylines/' + dataset_name))
        data = json.load(file_data)
        # TODO: this is kinda ugly
        base_node = data['nodes'][0]

        # 2) FILTER THE DATA
        index = Index(dataset_name[:-5])
        sources_ids = index.get_Sources_ids(terms_for_relationships)
        sources_edges = self._compute_sources_edges(data)
        self._filter_data(data, dim_x, dim_y, dim_z, filtered_entities, terms_for_entities,
                          terms_for_relationships, sources_ids)

        # 3) COMPUTE AGGREGATION
        self._compute_hypergraph(data, dim_x, aggr_x)

        self._compute_color_aggregation(data, dim_y, aggr_y)

        # 4) ADD TERM NODES IF NECESSARY
        self._process_searched_terms_for_relationships(
            terms_for_relationships, dim_y, base_node, sources_ids, sources_edges)

        # 5) RETURN COMPUTED NESTED SCENES
        return self._compute_scenes(dim_x, dim_y, dim_z, aggr_x, order_x, aggr_y)

    def _compute_hypergraph(self, data, dim_x, aggr_x):
        edges_ori_dict = {}
        for edge in data['edges']:
            edges_ori_dict[edge['id']] = edge

        nodes_ori_dict = {}
        for node in data['nodes']:
            nodes_ori_dict[node['id']] = node

        ori_hyp = {}
        ori_hyp['edges'] = edges_ori_dict
        ori_hyp['nodes'] = nodes_ori_dict
        ori_hyp['relations_matrix'] = data['relations_matrix']
        self.original_hyp = ori_hyp
        self.aggr_hyp = hypergraph_transformer.apply_aggregation(
            data, dim_x, aggr_x)

    def _compute_color_aggregation(self, data, dim_y, aggr_y):
        print(dim_y)
        print(aggr_y)
        color_aggr = hypergraph_transformer.apply_aggregation(data, dim_y, aggr_y)
        aggregations = []
        for node_id in color_aggr['nodes']:
            node = color_aggr['nodes'][node_id]
            if len(node['aggregated_nodes_ids']) > 0:
                aggregations.append({'name': node['name'],
                                     'nodes_ids': node['aggregated_nodes_ids']})
        self.color_aggr = aggregations

    def _compute_scenes(self, dim_x, dim_y, dim_z, aggr_x, order_x, aggr_y):
        valid_edges = self.aggr_hyp['relations_matrix'][dim_x][dim_y]
        ori_valid_edges = self.original_hyp['relations_matrix'][dim_x][dim_y]
        nodes = self.aggr_hyp['nodes']
        edges = self.aggr_hyp['edges']

        # AUXILIARY DICTIONARY
        nodes_dict = {}
        edges_ori_dict = self.original_hyp['edges']
        nodes_ori_dict = self.original_hyp['nodes']

        # CONTAINS IDS ONLY
        for node in nodes:
            nodes_dict[node['id']] = node

        # CREATE ONE OR MORE SCENES PER EDGE
        scenes = []
        for edge in edges:
            edge_id = edge['id']
            if edge_id not in valid_edges:
                continue
            chtrs = []
            y_dim_nodes = edge['node_types_ids'][dim_y]
            for node_id in y_dim_nodes:
                # if node_id in related_nodes_y:
                chtrs.append(node_id)

            chtrs = sorted(chtrs)

            x_dim_ids = edge['node_types_ids'][dim_x]
            for node_id in x_dim_ids:
                if node_id not in nodes_dict:
                    continue
                node = nodes_dict[node_id]
                date = self._get_date_for_scene(edge, nodes_dict)
                new_scene = self._create_scene(
                    chtrs, node, date, edge, dim_z, dim_y, ori_valid_edges, edges_ori_dict)
                new_scene['edge'] = edge
                scenes.append(new_scene)

        # ADD ALL ORIGINAL NODES TO SHOW THEM WITH THE ARTICLES
        # for node_id, node in self.original_hyp['nodes'].items():
        #    if node_id not in nodes_dict:
        #        nodes_dict[node['id']] = node
        for node in nodes:
            if 'aggregated_nodes_ids' in node:
                for n_id in node['aggregated_nodes_ids']:
                    if n_id not in nodes_dict:
                        nodes_dict[n_id] = nodes_ori_dict[n_id]

        scenes = self._sort_scenes(scenes, order_x)

        return (scenes, nodes_dict, self.color_aggr)

    def _create_scene(self, chtrs, node, date, edge, dim_z, dim_y, valid_edges, edges_dict):
        # ignored_levels = hypergraph_transformer.get_ignored_levels(None, dim_x)
        new_scene = {}
        new_scene['charactersIds'] = chtrs
        new_scene['key'] = node['name']
        new_scene['date'] = date
        new_scene['keyFirstAppearance'] = node['first_appearance']
        new_scene['keyEntity'] = node
        new_scene['id'] = (edge['id'] + '_' + node['id'])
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
