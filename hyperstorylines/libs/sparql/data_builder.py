import re
from urllib.parse import quote_plus, unquote_plus

from unidecode import unidecode

from hyperstorylines.libs.sparql.query_builder import get_barchart_entity_data


def short_name(iri):
    return unquote_plus(re.split(r'[#/]+', iri)[-1])


def build_base_types(types):
    result = {}
    for typ in types:
        result[typ[0]] = {'uri': typ[0], 'name': short_name(typ[1])}
    return result


def build_dimensions_default(dim_time, dim_nodes, dim_literals, dims_redundant, dims_skos_concepts,
                             dims_geonames_features):
    result = {}
    default = True
    for dim in sorted(dim_nodes):
        result[dim[0]] = {'available': ['y', 'z', 'coordinated-view', 'time-glyph'], 'default': 'y' if default else '',
                          'uri': dim[0], 'name': short_name(dim[1]), 'type': 'class'}
        default = False
    default = True
    for dim in sorted(dims_skos_concepts):
        result[dim[0]] = {'available': ['y', 'z', 'coordinated-view', 'time-glyph'], 'default': '' if default else '',
                          'uri': dim[0], 'name': short_name(dim[1]), 'type': 'property_skos'}
        default = False
    for dim in sorted(dims_geonames_features):
        result[dim[0]] = {'available': ['y', 'z', 'coordinated-view', 'time-glyph'],
                          'default': 'coordinated-view' if default else '',
                          'uri': dim[0], 'name': short_name(dim[1]), 'type': 'property_geonames'}
        default = False
    default = True
    for dim in sorted(dim_literals):
        result[dim[0]] = {'available': ['y', 'z', 'coordinated-view', 'time-glyph'], 'default': 'z' if default else '',
                          'uri': dim[0], 'name': short_name(dim[1]), 'type': 'literal'}
        if dim[
            0] == 'http://www.w3.org/2000/01/rdf-schema#label':  # If we found rdfs:label, set it as default and remove previous default
            for d in result:
                if result[d]['default'] == 'z':
                    result[d]['default'] = ''
            result[dim[0]]['default'] = 'z'
        default = False
    default = True
    for dim in sorted(dim_time):
        result[dim[0]] = {'available': ['x', 'z', 'coordinated-view', 'time-glyph'], 'default': 'x' if default else '',
                          'uri': dim[0], 'name': short_name(dim[1]), 'type': 'date'}
        default = False
    for dim in sorted(dims_redundant):
        if dim[0] not in result:
            result[dim[0]] = {'available': ['y', 'z', 'coordinated-view', 'time-glyph'], 'default': '',
                              'uri': dim[0], 'name': short_name(dim[1]), 'type': 'property'}
    return result


def create_id_uri(uri):
    # return re.sub(r'[ ~!@$%^&*()+=,./\';:"?><\[\]\\{}|`#]', '_', unidecode(uri))
    return uri


def create_id_literal(literal, datatype='', lang=''):
    if datatype == '':
        if lang == '':
            return quote_plus('"' + unidecode(literal).replace('\\', '\\\\').replace('"', '\\"') + '"')
        else:
            return quote_plus('"' + unidecode(literal).replace('\\', '\\\\').replace('"', '\\"') + '"@' + lang)
    else:
        return quote_plus(
            '"' + unidecode(literal).replace('\\', '\\\\').replace('"', '\\"') + '"^^' + datatype.replace(
                "http://www.w3.org/2001/XMLSchema#", 'xsd:'))


def build_nodes_edges(result_data, x, y, z, optional_dims,
                      manual_groups, manual_groups_map, hidden_entities,
                      display_limit):
    dim_x = x.uri
    dim_y = y.uri
    dim_z = z.uri
    aggr_y_dim = y.aggregator.get_aggregation_dim_string()
    map_z_dim = z.get_dim_map()

    # BUILD EMPTY DICT
    # WE USE SETS INSTEAD OF LISTS TO ENSURE NO DUPLICATE IDS
    visible_edges = set()
    visible_nodes = set()
    nodes = dict()
    edges = dict()
    matrix = {
        dim_x: {
            dim_x: set(),
            dim_y: set(),
            dim_z: set(),
            map_z_dim: set()
        },
        dim_y: {
            dim_x: set(),
            dim_y: set(),
            dim_z: set(),
            map_z_dim: set()
        },
        dim_z: {
            dim_x: set(),
            dim_y: set(),
            dim_z: set(),
            map_z_dim: set()
        },
        map_z_dim: {
            dim_x: set(),
            dim_y: set(),
            dim_z: set(),
            map_z_dim: set()
        },
        'term': {
            dim_x: set(),
            dim_y: set(),
            dim_z: set(),
            map_z_dim: set()
        },
    }
    colors = dict()
    for opt in optional_dims:
        opt_dim_map = opt.get_dim_map()

        matrix[dim_x][opt.uri] = set()
        matrix[dim_y][opt.uri] = set()
        matrix[dim_z][opt.uri] = set()
        matrix[opt.uri] = {
            dim_x: set(),
            dim_y: set(),
            dim_z: set()
        }
        if opt_dim_map is not None:
            matrix[opt_dim_map] = {
                dim_x: set(),
                dim_y: set(),
                dim_z: set(),
                opt.uri: set()
            }
            matrix[dim_x][opt_dim_map] = set()
            matrix[dim_y][opt_dim_map] = set()
            matrix[dim_z][opt_dim_map] = set()
        for opt_j in optional_dims:
            matrix[opt.uri][opt_j.uri] = set()
            if opt_j.get_dim_map() is not None:
                matrix[opt.uri][opt_j.get_dim_map()] = set()
                if opt_dim_map is not None:
                    matrix[opt_dim_map][opt_j.get_dim_map()] = set()

    hybrid = dict()

    # FOR EACH SPARQL RESULT LINE
    for binding in result_data['results']['bindings']:
        edge_id = create_id_uri(binding['n']['value'])
        aggr_edge = False

        # PROCESS IDS OF NODES AND ADD NON EXISTING TO DICT
        if binding['x']['type'] == 'uri':
            if binding['xLabel']['value'] != '':
                x_name = binding['xLabel']['value']
            else:
                x_name = binding['x']['value']
            x_id = create_id_uri(binding['x']['value'])
        else:
            x_name = binding['x']['value']
            x_id = 'literal_' + create_id_literal(binding['x']['value'], binding['x'].get('datatype', ''),
                                                  binding['x'].get('xml:lang', ''))
        if x_id not in nodes:
            nodes[x_id] = {
                'id': x_id,
                'name': x_name,
                'type': dim_x,
                'related_edges': set(),
                'aggregated_nodes_ids': set(),
                'first_appearance': x_name,
                'related_nodes': {
                    'term': set(),
                    dim_x: set(),
                    dim_y: set(),
                    dim_z: set()
                }
            }
            for opt in optional_dims:
                nodes[x_id]['related_nodes'][opt.uri] = set()
        # If node should be aggregated, process aggregation node
        if 'x_aggr' in binding:
            aggr_edge = True
            if binding['x_aggr']['type'] == 'uri':
                if 'x_aggrLabel' in binding:
                    x_aggr_name = binding['x_aggrLabel']['value']
                else:
                    x_aggr_name = binding['x_aggr']['value']
                x_aggr_id = binding['x_aggr']['value']
            else:
                x_aggr_name = binding['x_aggr']['value']
                x_aggr_id = 'literal_' + create_id_literal(binding['x_aggr']['value'],
                                                           binding['x_aggr'].get('datatype', ''),
                                                           binding['x_aggr'].get('xml:lang', ''))

            # Add aggregation node if not already created
            if x_aggr_id not in nodes:
                nodes[x_aggr_id] = {
                    'id': x_aggr_id,
                    'name': x_aggr_name,
                    'type': dim_x,
                    'aggr': True,
                    'related_edges': set(),
                    'aggregated_nodes_ids': set(),
                    'first_appearance': x_name,
                    'related_nodes': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set()
                    }
                }
                for opt in optional_dims:
                    nodes[x_aggr_id]['related_nodes'][opt.uri] = set()
            # Add current node to aggregation's list of aggregated_nodes
            nodes[x_aggr_id]['aggregated_nodes_ids'].add(x_id)
            # Make it so that everything that should be linked to X in the future is linked to the aggregated node instead
            x_id = x_aggr_id

        # CREATE NODE IN Y DIM
        if binding['y']['type'] == 'uri':
            y_name = binding['y']['value']
            if 'yLabel' in binding:
                y_name = binding['yLabel']['value']
            y_id = create_id_uri(binding['y']['value'])
        else:
            y_name = binding['y']['value']
            y_id = 'literal_' + create_id_literal(binding['y']['value'], binding['y'].get('datatype', ''),
                                                  binding['y'].get('xml:lang', ''))
        hybrid_y_id = ''
        if y_id not in nodes:
            nodes[y_id] = {
                'id': y_id,
                'name': y_name,
                'type': dim_y,
                'related_edges': set(),
                'aggregated_nodes_ids': set(),
                'first_appearance': x_name,
                'related_nodes': {
                    'term': set(),
                    dim_x: set(),
                    dim_y: set(),
                    dim_z: set()
                }
            }
            for opt in optional_dims:
                nodes[y_id]['related_nodes'][opt.uri] = set()
            # If node should be aggregated, process aggregation node
        if nodes[y_id]['type'] != dim_y:
            nodes[y_id]['type'] = dim_y
        if 'y_aggr' in binding:
            if binding['y_aggr']['type'] == 'uri':
                if 'y_aggrLabel' in binding:
                    y_aggr_name = binding['y_aggrLabel']['value']
                else:
                    y_aggr_name = binding['y_aggr']['value']
                y_aggr_id = create_id_uri(binding['y_aggr']['value'])
            else:
                y_aggr_name = binding['y_aggr']['value']
                y_aggr_id = 'literal_' + create_id_literal(binding['y_aggr']['value'],
                                                           binding['y_aggr'].get('datatype', ''),
                                                           binding['y_aggr'].get('xml:lang', ''))
            if y_aggr_id != y_id:
                # Add aggregation node if not already created
                if y_aggr_id not in nodes:
                    nodes[y_aggr_id] = {
                        'id': y_aggr_id,
                        'name': y_aggr_name,
                        'type': dim_y,
                        'aggr': True,
                        'aggr_line': dim_y + '>' + aggr_y_dim,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for opt in optional_dims:
                        nodes[y_aggr_id]['related_nodes'][opt.uri] = set()
                nodes[y_aggr_id]['aggr'] = True
                # Add current node to aggregation's list of aggregated_nodes
                nodes[y_aggr_id]['aggregated_nodes_ids'].add(y_id)
                # Store y_id for later
                hybrid_y_id = y_id
                # Make it so that everything that should be linked to Y in the future is linked to the aggregated node instead
                y_id = y_aggr_id
        group_chain = set()
        while y_id in manual_groups_map and y_id not in group_chain:
            group_chain.add(y_id)
            y_user_knowledge_id = manual_groups_map[y_id]
            y_user_knowledge_name = manual_groups[y_user_knowledge_id]
            if y_user_knowledge_id not in nodes:
                nodes[y_user_knowledge_id] = {
                    'id': y_user_knowledge_id,
                    'name': '🔗' + y_user_knowledge_name,
                    'type': dim_y,
                    'aggr': True,
                    'user_knowledge': True,
                    'related_edges': set(),
                    'aggregated_nodes_ids': set(),
                    'first_appearance': x_name,
                    'related_nodes': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set()
                    }
                }
                for opt in optional_dims:
                    nodes[y_user_knowledge_id]['related_nodes'][opt.uri] = set()
            # Add current node to aggregation's list of aggregated_nodes
            nodes[y_user_knowledge_id]['aggregated_nodes_ids'].add(y_id)
            # Make it so that everything that should be linked to Y in the future is linked to the aggregated node instead
            y_id = y_user_knowledge_id
        if hybrid_y_id != '':
            # If the node was non aggregated before this and now is, register its "entrance"
            # if y_id in visible_nodes: # If the node was visible as non-aggregated somewhere before
            if hybrid_y_id not in hybrid:
                hybrid[hybrid_y_id] = dict()
            if y_id not in hybrid[hybrid_y_id]:
                hybrid[hybrid_y_id][y_id] = dict()
            if hybrid[hybrid_y_id][y_id].get('last') != 'in':
                hybrid[hybrid_y_id][y_id]['last'] = 'in'
                hybrid[hybrid_y_id][y_id][edge_id] = 'enter'
            hybrid[hybrid_y_id][y_id]['last_in'] = edge_id
        else:
            if y_id in hybrid:
                for y_aggr_id in hybrid[y_id]:
                    if hybrid[y_id][y_aggr_id].get('last') == 'in':
                        hybrid[y_id][y_aggr_id][hybrid[y_id][y_aggr_id]['last_in']] = 'exit'
                        hybrid[y_id][y_aggr_id]['last'] = 'out'

        if y_id in hidden_entities:
            continue
        visible_nodes.add(y_id)

        # CREATE EDGE
        if edge_id not in edges:
            if len(visible_nodes) > display_limit or len(visible_edges) > display_limit * 5:
                # LIMIT THE NUMBER OF SCENES. CONTINUE TO FINISH PROCESSING ALL EDGES ALREADY PRESENT
                continue
            edges[edge_id] = {
                'id': edge_id,
                'nodes_ids': set(),
                'original_edges_ids': [edge_id],
                'node_types_ids': {
                    'term': set(),
                    dim_x: set(),
                    dim_y: set(),
                    dim_z: set(),
                }
            }
            if map_z_dim is not None:
                edges[edge_id]['node_types_ids'][map_z_dim] = set()
            for opt in optional_dims:
                edges[edge_id]['node_types_ids'][opt.uri] = set()
                if opt.get_dim_map() is not None:
                    edges[edge_id]['node_types_ids'][opt.get_dim_map()] = set()

        if aggr_edge:
            aggr_edge_id = 'aggr_' + x_id
            # CREATE EDGE
            if aggr_edge_id not in edges:
                if len(visible_nodes) > display_limit or len(visible_edges) > display_limit * 5:
                    # LIMIT THE NUMBER OF SCENES. CONTINUE TO FINISH PROCESSING ALL EDGES ALREADY PRESENT
                    continue
                edges[aggr_edge_id] = {
                    'id': aggr_edge_id,
                    'aggr': True,
                    'nodes_ids': set(),
                    'original_edges_ids': set(),
                    'node_types_ids': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set(),
                    }
                }
                if map_z_dim is not None:
                    edges[aggr_edge_id]['node_types_ids'][map_z_dim] = set()
                for opt in optional_dims:
                    edges[aggr_edge_id]['node_types_ids'][opt.uri] = set()
            edges[aggr_edge_id]['original_edges_ids'].add(edge_id)
            edge_id = aggr_edge_id
        visible_edges.add(edge_id)

        if 'y_color' in binding:
            if binding['y_color']['value'] != y_id:
                if binding['y_color']['type'] == 'uri':
                    if 'y_colorLabel' in binding:
                        y_color_name = binding['y_colorLabel']['value']
                    else:
                        y_color_name = binding['y_color']['value']
                    y_color_id = create_id_uri(binding['y_color']['value'])
                else:
                    y_color_name = binding['y_color']['value']
                    y_color_id = create_id_literal(binding['y_color']['value'], binding['y_color'].get('datatype', ''),
                                                   binding['y_color'].get('xml:lang', ''))
                # Add aggregation node if not already created
                if y_color_id not in colors:
                    colors[y_color_id] = {
                        'id': y_color_id,
                        'name': y_color_name,
                        'type': dim_y,
                        'aggr': True,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        },
                        'related_appearances': set()
                    }
                    for opt in optional_dims:
                        colors[y_color_id]['related_nodes'][opt.uri] = set()
                group_chain = set()
                while y_color_id in manual_groups_map and y_color_id not in group_chain:
                    group_chain.add(y_color_id)
                    y_color_user_knowledge_id = manual_groups_map[y_color_id]
                    y_user_knowledge_color_name = manual_groups[y_color_user_knowledge_id]
                    if y_color_user_knowledge_id not in colors:
                        colors[y_color_user_knowledge_id] = {
                            'id': y_color_user_knowledge_id,
                            'name': '🔗' + y_user_knowledge_color_name,
                            'type': dim_y,
                            'aggr': True,
                            'user_knowledge': True,
                            'related_edges': set(),
                            'aggregated_nodes_ids': set(),
                            'first_appearance': x_name,
                            'related_nodes': {
                                'term': set(),
                                dim_x: set(),
                                dim_y: set(),
                                dim_z: set()
                            },
                            'related_appearances': set()
                        }
                        for opt in optional_dims:
                            colors[y_color_user_knowledge_id]['related_nodes'][opt.uri] = set()
                    # Add current node to aggregation's list of aggregated_nodes
                    colors[y_color_user_knowledge_id]['aggregated_nodes_ids'].add(y_color_id)
                    colors[y_color_user_knowledge_id]['aggregated_nodes_ids'].update(
                        colors[y_color_id]['aggregated_nodes_ids'])
                    # Make it so that everything that should be linked to Y in the future is linked to the aggregated node instead
                    y_color_id = y_color_user_knowledge_id
                colors[y_color_id]['aggr'] = True
                # Add current node to aggregation's list of aggregated_nodes
                colors[y_color_id]['aggregated_nodes_ids'].add(y_id)
                colors[y_color_id]['related_appearances'].add(edge_id + '_' + y_id)

        # Link X node (aggregated or not) to edge
        edges[edge_id]['nodes_ids'].add(x_id)
        edges[edge_id]['node_types_ids'][dim_x].add(x_id)
        nodes[x_id]['related_edges'].add(edge_id)
        # Add reference in matrix
        matrix[dim_x][dim_y].add(edge_id)
        matrix[dim_x][dim_z].add(edge_id)

        # Link Y (aggregated or not) node to edge
        edges[edge_id]['nodes_ids'].add(y_id)
        edges[edge_id]['node_types_ids'][dim_y].add(y_id)
        # edges[edge_id]['node_types_ids']['term'].remove(y_id)
        nodes[y_id]['related_edges'].add(edge_id)
        # Add reference in matrix
        matrix[dim_y][dim_x].add(edge_id)
        matrix[dim_y][dim_z].add(edge_id)

        # LINK X AND Y NODES
        nodes[x_id]['related_nodes'][dim_y].add(y_id)
        nodes[y_id]['related_nodes'][dim_x].add(x_id)

        # SAME FOR OPTIONAL DIMENSIONS
        opt_nodes = []  # STORE NODES OF OPTIONAL DIMENSION TO LINK LATER
        if 'z' in binding:
            if binding['z']['type'] == 'uri':
                z_name = binding['z']['value']
                if 'zLabel' in binding:
                    z_name = binding['zLabel']['value']
                z_id = create_id_uri(binding['z']['value'])
            else:
                z_name = binding['z']['value']
                z_id = 'literal_' + create_id_literal(binding['z']['value'], binding['z'].get('datatype', ''),
                                                      binding['z'].get('xml:lang', ''))
            if z_id not in nodes:
                nodes[z_id] = {
                    'id': z_id,
                    'name': z_name,
                    'type': dim_z,
                    'related_edges': set(),
                    'aggregated_nodes_ids': set(),
                    'first_appearance': x_name,
                    'related_nodes': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set()
                    }
                }
                for opt in optional_dims:
                    nodes[z_id]['related_nodes'][opt.uri] = set()
            if 'z_aggr' in binding:
                if binding['z_aggr']['type'] == 'uri':
                    z_aggr_name = binding['z']['value']
                    if 'z_aggrLabel' in binding:
                        z_aggr_name = binding['z_aggrLabel']['value']
                    z_aggr_id = create_id_uri(binding['z_aggr']['value'])
                else:
                    z_aggr_name = binding['z_aggr']['value']
                    z_aggr_id = 'literal_' + create_id_literal(binding['z_aggr']['value'],
                                                               binding['z_aggr'].get('datatype', ''),
                                                               binding['z_aggr'].get('xml:lang', ''))
                # Add aggregation node if not already created
                if z_aggr_id not in nodes:
                    nodes[z_aggr_id] = {
                        'id': z_aggr_id,
                        'name': z_aggr_name,
                        'type': dim_z,
                        'aggr': True,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for opt in optional_dims:
                        nodes[z_aggr_id]['related_nodes'][opt.uri] = set()
                nodes[z_aggr_id]['aggr'] = True
                # Add current node to aggregation's list of aggregated_nodes
                nodes[z_aggr_id]['aggregated_nodes_ids'].add(z_id)
                # Make it so that everything that should be linked to Z in the future is linked to the aggregated node instead
                z_id = z_aggr_id
            if 'z_map' in binding:
                if binding['z_map']['type'] == 'uri':
                    z_map_name = binding['z']['value']
                    if 'z_mapLabel' in binding:
                        z_map_name = binding['z_mapLabel']['value']
                    z_map_id = create_id_uri(binding['z_map']['value'])
                else:
                    z_map_name = binding['z_map']['value']
                    z_map_id = 'literal_' + create_id_literal(binding['z_map']['value'],
                                                              binding['z_map'].get('datatype', ''),
                                                              binding['z_map'].get('xml:lang', ''))
                # Add aggregation node if not already created
                if z_map_id not in nodes:
                    nodes[z_map_id] = {
                        'id': z_map_id,
                        'name': z_map_name,
                        'type': map_z_dim,
                        'aggr': True,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for opt in optional_dims:
                        nodes[z_map_id]['related_nodes'][opt.uri] = set()
                nodes[z_map_id]['aggr'] = True
                # Add current node to aggregation's list of aggregated_nodes
                nodes[z_map_id]['aggregated_nodes_ids'].add(z_id)
                # Add map separately in edge
                edges[edge_id]['nodes_ids'].add(z_map_id)
                edges[edge_id]['node_types_ids'][map_z_dim].add(z_map_id)
            group_chain = set()
            while z_id in manual_groups_map and z_id not in group_chain:
                group_chain.add(z_id)
                z_user_knowledge_id = manual_groups_map[z_id]
                z_user_knowledge_name = manual_groups[z_user_knowledge_id]
                if z_user_knowledge_id not in nodes:
                    nodes[z_user_knowledge_id] = {
                        'id': z_user_knowledge_id,
                        'name': '🔗' + z_user_knowledge_name,
                        'type': dim_z,
                        'aggr': True,
                        'user_knowledge': True,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for opt in optional_dims:
                        nodes[z_user_knowledge_id]['related_nodes'][opt.uri] = set()
                # Add current node to aggregation's list of aggregated_nodes
                nodes[z_user_knowledge_id]['aggregated_nodes_ids'].add(z_id)
                # Make it so that everything that should be linked to Z in the future is linked to the aggregated node instead
                z_id = z_user_knowledge_id
            if z_id not in hidden_entities:
                edges[edge_id]['nodes_ids'].add(z_id)
                edges[edge_id]['node_types_ids'][dim_z].add(z_id)
                nodes[z_id]['related_edges'].add(edge_id)
                matrix[dim_z][dim_x].add(edge_id)
                matrix[dim_z][dim_y].add(edge_id)

                nodes[z_id]['related_nodes'][dim_x].add(x_id)
                nodes[z_id]['related_nodes'][dim_y].add(y_id)
                nodes[y_id]['related_nodes'][dim_z].add(z_id)
                nodes[x_id]['related_nodes'][dim_z].add(z_id)
                opt_nodes.append((z_id, dim_z))
        for idx, opt in enumerate(optional_dims):
            dim_opt = opt.uri
            dim_var = 'dim' + str(idx)
            if dim_var in binding:
                if binding[dim_var]['type'] == 'uri':
                    if binding[dim_var + 'Label']['value'] != '':
                        opt_name = binding[dim_var + 'Label']['value']
                    else:
                        opt_name = binding[dim_var]['value']
                    opt_id = create_id_uri(binding[dim_var]['value'])
                else:
                    opt_name = binding[dim_var]['value']
                    opt_id = 'literal_' + create_id_literal(binding[dim_var]['value'],
                                                            binding[dim_var].get('datatype', ''),
                                                            binding[dim_var].get('xml:lang', ''))

                if opt_id not in nodes:
                    nodes[opt_id] = {
                        'id': opt_id,
                        'name': opt_name,
                        'type': dim_opt,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for opt_j in optional_dims:
                        nodes[opt_id]['related_nodes'][opt_j.uri] = set()
                        if opt_j.get_dim_map() is not None:
                            nodes[opt_id]['related_nodes'][opt_j.get_dim_map()] = set()

                dim_aggr_var = dim_var + '_aggr'
                if dim_aggr_var in binding:
                    if binding[dim_aggr_var]['type'] == 'uri':
                        opt_aggr_name = binding[dim_var]['value']
                        if dim_aggr_var + 'Label' in binding:
                            opt_aggr_name = binding[dim_aggr_var + 'Label']['value']
                        opt_aggr_id = create_id_uri(binding[dim_aggr_var]['value'])
                    else:
                        opt_aggr_name = binding[dim_var]['value']
                        opt_aggr_id = 'literal_' + create_id_literal(binding[dim_var]['value'],
                                                                     binding[dim_var].get('datatype', ''),
                                                                     binding[dim_var].get('xml:lang', ''))
                    # Add aggregation node if not already created
                    if opt_aggr_id not in nodes:
                        nodes[opt_aggr_id] = {
                            'id': opt_aggr_id,
                            'name': opt_aggr_name,
                            'type': dim_opt,
                            'aggr': True,
                            'related_edges': set(),
                            'aggregated_nodes_ids': set(),
                            'first_appearance': x_name,
                            'related_nodes': {
                                'term': set(),
                                dim_x: set(),
                                dim_y: set(),
                                dim_z: set()
                            }
                        }
                        for opt_j in optional_dims:
                            nodes[opt_aggr_id]['related_nodes'][opt_j.uri] = set()
                            if opt_j.get_dim_map() is not None:
                                nodes[opt_aggr_id]['related_nodes'][opt_j.get_dim_map()] = set()
                    nodes[opt_aggr_id]['aggr'] = True
                    # Add current node to aggregation's list of aggregated_nodes
                    nodes[opt_aggr_id]['aggregated_nodes_ids'].add(opt_id)
                    # Make it so that everything that should be linked to OPT in the future is linked to the aggregated node instead
                    opt_id = opt_aggr_id

                dim_map_var = dim_var + '_map'
                if dim_map_var in binding:
                    if binding[dim_map_var]['type'] == 'uri':
                        opt_map_name = binding[dim_map_var]['value']
                        if dim_map_var + 'Label' in binding:
                            opt_map_name = binding[dim_map_var + 'Label']['value']
                        opt_map_id = create_id_uri(binding[dim_map_var]['value'])
                    else:
                        opt_map_name = binding[dim_map_var]['value']
                        opt_map_id = 'literal_' + create_id_literal(binding[dim_map_var]['value'],
                                                                    binding[dim_map_var].get('datatype', ''),
                                                                    binding[dim_map_var].get('xml:lang', ''))
                    # Add aggregation node if not already created
                    if opt_map_id not in nodes:
                        nodes[opt_map_id] = {
                            'id': opt_map_id,
                            'name': opt_map_name,
                            'type': opt.get_dim_map(),
                            'aggr': True,
                            'related_edges': set(),
                            'aggregated_nodes_ids': set(),
                            'first_appearance': x_name,
                            'related_nodes': {
                                'term': set(),
                                dim_x: set(),
                                dim_y: set(),
                                dim_z: set()
                            }
                        }
                        for opt in optional_dims:
                            nodes[opt_map_id]['related_nodes'][opt.uri] = set()
                            if opt.get_dim_map() is not None:
                                nodes[opt_map_id]['related_nodes'][opt.get_dim_map()] = set()
                    nodes[opt_map_id]['aggr'] = True
                    # Add current node to aggregation's list of aggregated_nodes
                    nodes[opt_map_id]['aggregated_nodes_ids'].add(opt_id)
                    # Add map separately in edge
                    edges[edge_id]['nodes_ids'].add(opt_map_id)
                    edges[edge_id]['node_types_ids'][opt.get_dim_map()].add(opt_map_id)

                edges[edge_id]['nodes_ids'].add(opt_id)
                edges[edge_id]['node_types_ids'][dim_opt].add(opt_id)
                nodes[opt_id]['related_edges'].add(edge_id)
                matrix[dim_opt][dim_x].add(edge_id)
                matrix[dim_opt][dim_y].add(edge_id)

                nodes[opt_id]['related_nodes'][dim_x].add(x_id)
                nodes[opt_id]['related_nodes'][dim_y].add(y_id)
                nodes[y_id]['related_nodes'][dim_opt].add(opt_id)
                nodes[x_id]['related_nodes'][dim_opt].add(opt_id)
                opt_nodes.append((opt_id, dim_opt))
        for n_i, dim_i in opt_nodes:
            for n_j, dim_j in opt_nodes:
                nodes[n_i]['related_nodes'][dim_j].add(n_j)
                matrix[dim_i][dim_j].add(edge_id)

        # ADD ADDITIONAL NODE FOR SEARCHED TERMS
        if 'term' in binding:
            term = binding['term']['value']
            extra_node_term_id = 'term_node' + term
            if extra_node_term_id not in nodes:
                nodes[extra_node_term_id] = {
                    'id': extra_node_term_id,
                    'name': term,
                    'type': 'term',
                    'related_edges': set(),
                    'aggregated_nodes_ids': set(),
                    'first_appearance': x_name,
                    'related_nodes': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set()
                    },
                    'isTerm': True,
                }
                for dim_opt in optional_dims:
                    nodes[extra_node_term_id]['related_nodes'][dim_opt] = set()
            edges[edge_id]['nodes_ids'].add(extra_node_term_id)
            edges[edge_id]['node_types_ids']['term'].add(extra_node_term_id)
            nodes[extra_node_term_id]['related_edges'].add(edge_id)

            nodes[extra_node_term_id]['related_nodes'][dim_x].add(x_id)
            nodes[extra_node_term_id]['related_nodes'][dim_y].add(y_id)

        if 'tracked' in binding:
            tracked_name = binding['tracked']['value']
            if binding.get('trackedType', {'value': ''})['value'] == 'uri' or 'trackedLabel' in binding:
                if 'trackedLabel' in binding:
                    tracked_name = binding['trackedLabel']['value']
                tracked_id = create_id_uri(binding['tracked']['value'])
            elif binding.get('trackedType', {'value': ''})['value'] == 'term':
                tracked_id = 'term_' + create_id_literal(binding['tracked']['value'])
            else:
                tracked_id = 'literal_' + create_id_literal(binding['tracked']['value'],
                                                            binding['tracked'].get('datatype', ''),
                                                            binding['tracked'].get('xml:lang', ''))
            if tracked_id not in nodes:
                nodes[tracked_id] = {
                    'id': tracked_id,
                    'name': tracked_name,
                    'type': 'term',
                    'related_edges': set(),
                    'aggregated_nodes_ids': set(),
                    'first_appearance': x_name,
                    'related_nodes': {
                        'term': set(),
                        dim_x: set(),
                        dim_y: set(),
                        dim_z: set()
                    },
                    'isTracked': True,
                }
                for dim_opt in optional_dims:
                    nodes[tracked_id]['related_nodes'][dim_opt] = set()
            group_chain = set()
            while tracked_id in manual_groups_map and tracked_id not in group_chain:
                group_chain.add(tracked_id)
                tracked_user_knowledge_id = manual_groups_map[tracked_id]
                tracked_user_knowledge_name = manual_groups[tracked_user_knowledge_id]
                if tracked_user_knowledge_id not in nodes:
                    nodes[tracked_user_knowledge_id] = {
                        'id': tracked_user_knowledge_id,
                        'name': '🔗' + tracked_user_knowledge_name,
                        'type': 'term',
                        'aggr': True,
                        'user_knowledge': True,
                        'isTracked': True,
                        'related_edges': set(),
                        'aggregated_nodes_ids': set(),
                        'first_appearance': x_name,
                        'related_nodes': {
                            'term': set(),
                            dim_x: set(),
                            dim_y: set(),
                            dim_z: set()
                        }
                    }
                    for dim_opt in optional_dims:
                        nodes[tracked_user_knowledge_id]['related_nodes'][dim_opt] = set()
                # Add current node to aggregation's list of aggregated_nodes
                nodes[tracked_user_knowledge_id]['aggregated_nodes_ids'].add(tracked_id)
                # Make it so that everything that should be linked to Tracked in the future is linked to the aggregated node instead
                tracked_id = tracked_user_knowledge_id
            if tracked_id not in edges[edge_id]['node_types_ids'][
                dim_y]:  # Do not add if it's also in Y dimension and not aggregated
                edges[edge_id]['nodes_ids'].add(tracked_id)
                edges[edge_id]['node_types_ids']['term'].add(tracked_id)
                nodes[tracked_id]['related_edges'].add(edge_id)

                nodes[tracked_id]['related_nodes'][dim_x].add(x_id)
                nodes[tracked_id]['related_nodes'][dim_y].add(y_id)
                nodes[y_id]['related_nodes']['term'].add(tracked_id)
                nodes[x_id]['related_nodes']['term'].add(tracked_id)
            nodes[tracked_id]['isTracked'] = True  # Re-add tracked boolean in case it's in another dim

    # Relink nodes to nodes of the same dimension linked by the same edge
    for node in nodes.values():
        for edge_id in node['related_edges']:
            edge = edges[edge_id]
            for n_id in edge['node_types_ids'][node['type']]:
                node['related_nodes'][node['type']].add(n_id)

    for id in hybrid:
        for agg_id in hybrid[id]:
            del hybrid[id][agg_id]['last']
            del hybrid[id][agg_id]['last_in']

    # CONVERT SETS TO LISTS FOR JSON SERIALIZATION
    for node in nodes.values():
        node['related_edges'] = list(node['related_edges'])
        node['original_edges_ids'] = node['related_edges']
        node['aggregated_nodes_ids'] = list(node['aggregated_nodes_ids'])
        for dim in node['related_nodes']:
            node['related_nodes'][dim] = list(node['related_nodes'][dim])
    for edge in edges.values():
        edge['nodes_ids'] = list(edge['nodes_ids'])
        edge['original_edges_ids'] = list(edge['original_edges_ids'])
        nodes_to_remove = set()
        for n_id in edge['node_types_ids']['term']:
            for n_y_id in edge['node_types_ids'][dim_y]:
                loop_lock = set()
                if n_id == n_y_id:
                    nodes_to_remove.add(n_id)
                    break
                elif n_id in build_all_aggregated_nodes_ids_recursive(n_y_id, nodes, loop_lock):
                    nodes_to_remove.add(n_id)
                    break
        edge['node_types_ids']['term'] = edge['node_types_ids']['term'].difference(nodes_to_remove)
        for dim in edge['node_types_ids']:
            edge['node_types_ids'][dim] = list(edge['node_types_ids'][dim])
    for dim_a in matrix:
        for dim_b in matrix[dim_a]:
            matrix[dim_a][dim_b] = list(matrix[dim_a][dim_b])
    for node in colors.values():
        node['related_edges'] = list(node['related_edges'])
        node['original_edges_ids'] = node['related_edges']
        node['aggregated_nodes_ids'] = list(node['aggregated_nodes_ids'])
        node['related_appearances'] = list(node['related_appearances'])
        for dim in node['related_nodes']:
            node['related_nodes'][dim] = list(node['related_nodes'][dim])

    data = {
        'nodes': nodes,
        'edges': edges,
        'relations_matrix': matrix,
        'colors': colors,
        'hybrid': hybrid
    }

    return data


def build_all_aggregated_nodes_ids_recursive(node_id, nodes_dict, loop_lock):
    res = set()
    res.add(node_id)
    if node_id not in loop_lock:
        loop_lock.add(node_id)
        for agg_id in nodes_dict[node_id]['aggregated_nodes_ids']:
            res.update(build_all_aggregated_nodes_ids_recursive(agg_id, nodes_dict, loop_lock))
    return res


def build_nested_empty(data, dim_x, dim_y, dim_z, optional_dims):
    for edge_id in data['edges']:
        edge = data['edges'][edge_id]
        if len(edge['node_types_ids'][dim_z]) == 0:
            if len(edge['node_types_ids'][dim_x]) != 0:
                extra_node_z_id = edge['id'] + 'no_' + short_name(dim_z)
                extra_node_z = {
                    'id': extra_node_z_id,
                    'name': 'no_' + short_name(dim_z),
                    'type': dim_z,
                    'related_edges': [],
                    'aggregated_nodes_ids': [],
                    'first_appearance': edge['node_types_ids'][dim_x][0],
                    'related_nodes': {
                        dim_x: edge['node_types_ids'][dim_x],
                        dim_y: edge['node_types_ids'][dim_y],
                        dim_z: []
                    },
                    'isEmptyEntityType': True
                }
                for dim_opt in optional_dims:
                    extra_node_z['related_nodes'][dim_opt] = []
                edge['nodes_ids'].append(extra_node_z_id)
                edge['node_types_ids'][dim_z].append(extra_node_z_id)
                data['nodes'][extra_node_z_id] = extra_node_z

    return data


def build_source(uri, data, data_statements):
    properties = {'uri': 'URI'}
    objects = {'uri': [{'id': uri, 'name': uri}]}

    bindings = data_statements['results']['bindings']
    for binding in bindings:
        if binding['p']['value'] not in properties:
            properties[binding['p']['value']] = short_name(binding['pLabel']['value'])
            objects[binding['p']['value']] = []

        o_name = binding['oLabel']['value']
        if binding['o']['type'] == 'uri':
            o_id = create_id_uri(binding['o']['value'])
        else:
            o_id = 'literal_' + create_id_literal(binding['o']['value'], binding['o'].get('datatype', ''),
                                                  binding['o'].get('xml:lang', ''))
        obj = {'id': o_id, 'name': o_name}
        if 'start' in binding:
            if binding['start']['value'] != '':
                obj['start'] = binding['start']['value']
        if 'end' in binding:
            if binding['end']['value'] != '':
                obj['end'] = binding['end']['value']
        objects[binding['p']['value']].append(obj)

    bindings = data['results']['bindings']
    for binding in bindings:
        if binding['p']['value'] not in properties:
            properties[binding['p']['value']] = short_name(binding['pLabel']['value'])
            objects[binding['p']['value']] = []

        o_name = binding['oLabel']['value']
        if binding['o']['type'] == 'uri':
            o_id = create_id_uri(binding['o']['value'])
        else:
            o_id = 'literal_' + create_id_literal(binding['o']['value'], binding['o'].get('datatype', ''),
                                                  binding['o'].get('xml:lang', ''))
        obj = {'id': o_id, 'name': o_name}
        objects[binding['p']['value']].append(obj)
    return {'properties': properties, 'objects': objects}


def build_barchart(data, base_type, dim, dataset_name, username):
    bindings = data['results']['bindings']
    res = {}

    # TODO querying for all entities creates performance chokepoint
    for i, binding in enumerate(bindings):
        if binding['var']['type'] == 'uri':
            i = create_id_uri(binding['var']['value'])
            all_edges = get_barchart_entity_data(base_type, '<' + binding['var']['value'] + '>', dataset_name, username)
        elif binding['var']['type'] == 'typed-literal':
            id = create_id_literal(binding['var']['value'], binding['var'].get('datatype', ''),
                                               binding['var'].get('xml:lang', ''))
            i = 'literal_' + id
            all_edges = get_barchart_entity_data(base_type, unquote_plus(id), dataset_name, username)
        else:
            id = create_id_literal(binding['var']['value'], '', binding['var'].get('xml:lang', ''))
            i = 'literal_' + id
            all_edges = get_barchart_entity_data(base_type, unquote_plus(id), dataset_name, username)

        edges = set()
        for edge_binding in all_edges['results']['bindings']:
            edges.add(create_id_uri(edge_binding['n']['value']))

        res[i] = {
            'id': i,
            'name': binding.get('varLabel', {'value': binding['var']})['value'],
            'original_edges_ids': list(edges),
            'aggregated_nodes_ids': [],
            'related_nodes': dict(),
            'type': dim
        }
    return res


def build_search_entities(data, data_manual_group=None, strings=False):
    res = []

    for binding in data['results']['bindings']:
        typ = binding['type']['value']
        if strings:
            id = 'literal_' + create_id_literal(binding['entity']['value'], binding['entity'].get('datatype', ''),
                                                binding['entity'].get('xml:lang', ''))
        else:
            id = binding['entity']['value']
        res.append({
            'id': id,
            'name': binding['entityLabel']['value'],
            'type': typ,
            'type_label': binding.get('typeLabel', {'value': short_name(typ)})['value'],
            'count': binding['countn']['value'],
            'related_edges': [],
            'original_edges_ids': [],
            'aggregated_nodes': [],
            'aggregated_nodes_ids': [],
        })

    if data_manual_group is not None:
        for binding in data_manual_group['results']['bindings']:
            typ = binding['type']['value']
            res.append({
                'id': binding['entity']['value'],
                'name': '🔗' + binding['entityLabel']['value'],
                'type': typ,
                'type_label': binding.get('typeLabel', {'value': short_name(typ)})['value'],
                'count': binding['countn']['value'],
                'related_edges': [],
                'original_edges_ids': [],
                'aggregated_nodes': [],
                'aggregated_nodes_ids': [],
                'user_knowledge': True,
                'aggr': True
            })

    return res


def build_search_entities_features(data):
    bindings = data['results']['bindings']
    res = []

    for binding in bindings:
        val_name = binding['value']['value']
        if binding['value']['type'] == 'uri':
            val_id = create_id_uri(binding['value']['value'])
            if 'valueLabel' in binding:
                val_name = binding['valueLabel']['value']
        else:
            val_id = 'literal_' + create_id_literal(binding['value']['value'], binding['value'].get('datatype', ''),
                                                    binding['value'].get('xml:lang', ''))
        res.append({
            'id': val_id,
            'name': val_name,
            'count_rel': binding['countn']['value'],
            'count_ent': binding['counte']['value'],
            'minx': binding['minx']['value'],
            'maxx': binding['maxx']['value'],
            'related_edges': [],
            'original_edges_ids': []
        })

    return res


def build_all_edges(data):
    edges = set()
    for edge_binding in data['results']['bindings']:
        edges.add(create_id_uri(edge_binding['n']['value']))

    return {'edges': list(edges)}
