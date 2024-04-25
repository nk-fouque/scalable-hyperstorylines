from hyperstorylines.libs.scenes.generator import ScenesGenerator
from hyperstorylines.libs.sparql.query_builder import get_nodes
from hyperstorylines.libs.sparql.data_builder import build_nodes_edges


class ScenesGeneratorSPARQL(ScenesGenerator):
    def get_scenes(self, dataset_name, dim_x, dim_y, dim_z,
                   filtered_entities, terms_for_entities, terms_for_relationships,
                   aggr_x, order_x, aggr_y):

        self.time = dim_x

        # 1) LOAD THE DATA & COMPUTE BASIC STATS
        query_result = get_nodes(dataset_name, dim_x, dim_y, dim_z)
        nodes, edges, relations_matrix = build_nodes_edges(query_result, dim_x, dim_y, dim_z)
        data = {
            'nodes': nodes,
            'edges': edges,
            'relations_matrix': relations_matrix
        }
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
        self._compute_hypergraph(data, dim_x, aggr_x)

        self._compute_color_aggregation(data, dim_y, aggr_y)

        # # 4) ADD TERM NODES IF NECESSARY
        # # self._process_searched_terms_for_relationships(
        # #     terms_for_relationships, dim_y, base_node, sources_ids, sources_edges)
        #
        # # 5) RETURN COMPUTED NESTED SCENES
        return self._compute_scenes(dim_x, dim_y, dim_z, aggr_x, order_x, aggr_y)
        # return ([], [], [])

    def _get_date_for_scene(self, edge, nodes_dict):
        # Assuming each edge has only one date, this might not be generalizable
        # TODO: MODIFY WHEN INCLUDING THE FILTERED WORDS
        # if edge['isFake']:
        # if False:
        #    return edge['id']
        # else:
        possible_dates = []
        for node_id in edge['node_types_ids'][self.time]:
            if node_id in nodes_dict:
                possible_dates.append(nodes_dict[node_id]['name'])
        possible_dates.sort()
        return possible_dates[0]
