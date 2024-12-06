import * as sceneStyle from '../vis/style/scenes.js'
import aggregatorFactory from '../aggregators/factory.js'
import filterManager from './filter.js'
import selectionManager from './selection.js'
import colorManager from "./colors.js"

export default function data() {
    var data = {}

    // DATA NEW
    var _nodesDict
    var _activeDataset
    var _dimensions
    var _visibleEntities
    // TODO: IS THIS TOO UGLY? WHOULD IT BE IN FILTER?
    var _searchedEntities

    // NARRATIVES
    var _narrative

    // SELECT
    var _selection

    // FILTER
    var _filter

    // AGGREGATION
    var _aggregators = {}

    // GEO INFO
    var _geometry

    // COLORS
    var _coloring = {}

    /////////////////////////////////////////////////////////////////////////////
    // INIT
    /////////////////////////////////////////////////////////////////////////////
    data.init = function (dataset, dimensions, aggregations) {
        _activeDataset = dataset
        _dimensions = dimensions
        data.createAggregators(aggregations)
        _filter = filterManager().init()
        _selection = selectionManager().init()
        _coloring = colorManager().init()
        return data
    }

    data.constructScenes = function (raw_data, geometryDim) {
        const nodes = raw_data.nodes_dict
        const rawScenes = raw_data.scenes
        const firstKey = Object.keys(nodes)[0]
        const cluster = {}

        for (let nId in nodes) {
            const node = nodes[nId]
            nodes[nId].aggregated_nodes = []
            node.aggregated_nodes_ids.forEach(aggrId => {
                nodes[nId].aggregated_nodes.push(nodes[aggrId])
            })
            for (let dim in geometryDim) {
                if (nodes[nId].type === dim) {
                    cluster[node.name] = node
                }
            }
        }

        // 3) ASSOCIATE CHARACTERS IN EDGES TO REAL NODES
        rawScenes.forEach(e => {
            e.characters = []
            e.charactersIds.forEach(cId => {
                if (nodes[cId] !== undefined) {
                    const node = nodes[cId]
                    e.characters.push(node)
                }
            })
            e.keyEntity = nodes[e.keyEntity['id']]
            if (e.keyEntityZ) e.keyEntityZ = nodes[e.keyEntityZ['id']]
            for (let dim in geometryDim) {
                e[dim] = []
                e.edge.nodes_ids.forEach(nId => {
                    const node = nodes[nId]
                    if (node.type === dim) {
                        e[dim].push(node)
                    }
                })
            }
            e.edge.nodes_ids.forEach(cId => {
                if (nodes[cId] !== undefined) {
                    const node = nodes[cId]
                    if (node.related_edges.indexOf(e.edge.id) < 0) {
                        node.related_edges.push(e.edge.id)
                    }
                }
            })
        })

        for (let dim in geometryDim) {
            geometryDim[dim].content.features.forEach(f => {
                if (f.properties.name in cluster) {
                    f.properties.node = cluster[f.properties.name]
                } else {
                    const extraNode = JSON.parse(JSON.stringify(nodes[firstKey]))
                    extraNode.id = f.properties.name
                    extraNode.name = f.properties.name
                    extraNode.type = geometryDim[dim].name
                    extraNode.related_edges = []
                    for (let dim in extraNode.related_nodes) {
                        extraNode.related_nodes[dim] = []
                    }
                    extraNode.isFake = true
                    f.properties.node = extraNode
                }
            })
        }
        return nodes
    }

    data.updateEntitiesDict = function (nodes) {
        data.nodesDict(nodes)
    }

    // TODO: AS THIS FUNCTION IS CALLED AFTER construcScenes
    // I'M DOING A DOUBLE ITERATION IN NODES AND EDGES.
    // UNNECESARY BUT KETP TO AVOID ANY POSSIBLE CRASH WITH THE
    // CONSTRUCT OF NESTED SCENES + MORE CLEAN CODE
    data.getStats = function (raw_data) {
        _visibleEntities = []
        _searchedEntities = []

        // 1) INITIALIZE THE STATS DICTS
        const termsStats = {}
        termsStats['relationships'] = {}
        termsStats['entities'] = {}
        const termsEntities = data.searchedTermsForEntities()
        termsEntities.forEach(term => {
            termsStats['entities'][term] = {}
            termsStats['entities'][term]['all_relationships'] = []
            termsStats['entities'][term]['visible_relationships'] = []
        })


        // 2) MAKE A PASS OVER THE NODES DICTIONATY TO
        // COLLECT STATS ABOUT THE SEARCHED TERMS
        const nodes = _nodesDict
        for (let nId in nodes) {
            const node = nodes[nId]
            if (node.isTerm) {
                termsStats['relationships'][node.name] = {}
                termsStats['relationships'][node.name]['all_relationships'] = node.related_edges.length
                termsStats['relationships'][node.name]['visible_relationships'] = 0
            }
            termsEntities.forEach(term => {
                const name = node.name.toLowerCase()
                if (!node.isTerm && name.includes(term)) {
                    if (!(node.type in termsStats['entities'][term])) {
                        termsStats['entities'][term][node.type] = 0
                    }
                    termsStats['entities'][term][node.type] += 1
                    _searchedEntities.push(node.id)
                    termsStats['entities'][term]['all_relationships'] = termsStats['entities'][term]['all_relationships'].concat(node['original_edges_ids'])
                }
            })
        }


        // 3) ASSOCIATE CHARACTERS IN EDGES TO REAL NODES
        const rawScenes = raw_data.scenes
        rawScenes.forEach(e => {
            e.charactersIds.forEach(cId => {
                if (nodes[cId] !== undefined) {
                    _visibleEntities.push(cId)
                }
            })
            e.edge.nodes_ids.forEach(cId => {
                if (nodes[cId] !== undefined) {
                    const node = nodes[cId]
                    if (node.isTerm && node['name'] in termsStats['relationships']) {
                        termsStats['relationships'][node['name']]['visible_relationships'] += 1
                    }
                    const name = node['name'].toLowerCase()
                    termsEntities.forEach(term => {
                        if (!node.isTerm && name.includes(term)) {
                            termsStats['entities'][term]['visible_relationships'].push(e.edge.id)
                        }
                    })
                }
            })
        })
        for (let term in termsStats['entities']) {
            termsStats['entities'][term]['visible_relationships'] = Array.from(new Set(termsStats['entities'][term]['visible_relationships']))
            termsStats['entities'][term]['visible_relationships'] = termsStats['entities'][term]['visible_relationships'].length
            termsStats['entities'][term]['all_relationships'] = Array.from(new Set(termsStats['entities'][term]['all_relationships']))
            termsStats['entities'][term]['all_relationships'] = termsStats['entities'][term]['all_relationships'].length
        }

        _visibleEntities = Array.from(new Set(_visibleEntities))
        _searchedEntities = Array.from(new Set(_searchedEntities))
        return termsStats
    }

    /////////////////////////////////////////////////////////////////////////////
    // GETTERS ORIGINAL DATA
    /////////////////////////////////////////////////////////////////////////////
    data.getOriginalNode = function (id) {
        if (id in _nodesDict) {
            return _nodesDict[id]
        }
        return undefined
    }

    data.dataset = function () {
        return _activeDataset
    }

    data.nodesDict = function (aDict) {
        if (aDict === undefined) {
            return _nodesDict
        }
        _nodesDict = aDict
        return data
    }

    data.entitiesDictionary = function () {
        return _nodesDict
    }

    data.getNumberOfRelationships = function (entity) {
        const edges = data.getAllEdges()
        const visible_edges = Array.from(new Set(entity.related_edges.filter(e => edges.indexOf(e) >= 0)))
        return visible_edges.length
    }

    data.getNumberOfAllRelationships = function (entity) {
        return entity.original_edges_ids.length
    }

    data.getAllEntitiesNamesPerDimension = function (edge) {
        const entitiesNamesperDim = {}
        const dimNames = {}
        for (let dim in _dimensions) {
            dimNames[_dimensions[dim]['uri']] = dim
        }
        for (let dim in edge.node_types_ids) {
            const dimName = dimNames[dim]
            entitiesNamesperDim[dimName] = []
            edge.node_types_ids[dim].forEach(n => {
                const node = data.getOriginalNode(n)
                if (node !== undefined) {
                    entitiesNamesperDim[dimName].push(node.name)
                }
            })
        }
        return entitiesNamesperDim
    }

    data.getAllEdges = function () {
        const edges = _narrative.scenes()
            .map(s => s.edge.original_edges_ids)
            .reduce((total, current) => total.concat(current), [])
        return Array.from(new Set(edges))
    }

    data.isEdgeVisible = function (edge, yDim) {
        return edge.node_types_ids[yDim].length > 0 || edge.node_types_ids['term'].length > 0
    }

    /////////////////////////////////////////////////////////////////////////////
    // GETTERS FOR SELECTORS
    /////////////////////////////////////////////////////////////////////////////
    data.dimensions = function () {
        return _dimensions
    }

    data.dimensionsNames = function () {
        return Object.keys(_dimensions)
    }

    data.aggregations = function () {
        const r = {}
        for (let d in _dimensions) {
            const dim = _dimensions[d]
            r[dim.uri] = _aggregators[dim.uri]
        }
        return r
    }

    data.visibleEntities = function () {
        return _visibleEntities
    }

    /////////////////////////////////////////////////////////////////////////////
    // AGGREGATION
    /////////////////////////////////////////////////////////////////////////////
    data.createAggregators = function (aggregations) {
        for (let d in aggregations) {
            const dim = aggregations[d]
            _aggregators[dim.entity_type] = aggregatorFactory(_activeDataset.name, dim)
        }
    }

    data.isXDimAggregated = function (xDim, xAggr) {
        return _aggregators[xDim].ignoredLevels().indexOf(xAggr) < 0
    }

    /////////////////////////////////////////////////////////////////////////////
    // NARRATIVE
    /////////////////////////////////////////////////////////////////////////////
    data.narrative = function (newNarrative) {
        if (newNarrative === undefined) {
            return _narrative
        } else {
            _narrative = newNarrative
            return data
        }
    }
    data.createNarrative = function (newScenes, width, height, mode) {
        const narrative = d3
            .narrative()
            .init(mode)
            .scenes(newScenes)
            .size([width, height])
            .pathSpace(sceneStyle.pathSpace(mode))
            .groupMargin(sceneStyle.groupMargin(mode))
            .labelSize(sceneStyle.labelSize(mode))
            .scenePadding(sceneStyle.scenePadding(mode))
            .labelPosition('left')
            .layout()

        if (mode === 'cluster-glyph') {
            // Postprocessing for the y position
            narrative.scenes().forEach(e => {
                const n = sceneStyle.sceneHeight(mode) / (e.appearances.length + 1)
                const h = 25 * e.appearances.length
                const shift = sceneStyle.sceneWidth(mode) / 2 - h / 2
                e.appearances.forEach((a, i) => {
                    a.y = shift + (i + 1) * 25
                    a.x = 10
                })
            })
        }
        return narrative
    }

    data.updateNarrative = function (newScenes, width, height, mode) {
        _narrative = data.createNarrative(newScenes, width, height, mode)
        return _narrative
    }

    /////////////////////////////////////////////////////////////////////////////
    // SEARCH AND FILTERING COMMON
    /////////////////////////////////////////////////////////////////////////////
    data.resetFilterAndSearch = function () {
        _filter.resetFilterAndSearch()
    }

    data.filteredAndSearchedEntities = function () {
        const r = _searchedEntities.concat(data.allFilteredEntitiesIds())
        return Array.from(new Set(r))
    }

    /////////////////////////////////////////////////////////////////////////////
    // FILTERING
    /////////////////////////////////////////////////////////////////////////////
    data.isFilterActive = function () {
        return _filter.isFilterActive()
    }

    // FILTERING BY ENTITY
    data.filterByEntity = function (entity) {
        _filter.filterByEntity(data, entity)
        return data
    }

    data.filteredEntities = function () {
        return _filter.filteredEntities()
    }

    data.allFilteredEntitiesIds = function () {
        const filteredEntities = _filter.filteredEntities()
        var res = []
        for (let entityId in filteredEntities) {
            res.push(entityId)
        }
        return res
    }

    data.allFilteredEntitiesAggrIds = function () {
        const filteredAggrEntities = _filter.filteredAggrEntities()
        var res = []
        for (let entityId in filteredAggrEntities) {
            res.push(entityId)
        }
        return res
    }

    data.removeFilteredEntity = function (entityId) {
        return _filter.removeFilteredEntity(entityId)
    }
    /////////////////////////////////////////////////////////////////////////////
    // SEARCH BY TERM ENTITIES
    /////////////////////////////////////////////////////////////////////////////
    data.searchEntitiesByTerm = function (text) {
        return _filter.searchEntitiesByTerm(text)
    }

    data.removeTermForEntities = function (text) {
        _filter.removeTermForEntities(text)
        return data
    }

    data.searchedTermsForEntities = function () {
        return _filter.searchedTermsForEntities()
    }

    /////////////////////////////////////////////////////////////////////////////
    // SEARCH BY TERM RELATIONSHIPS
    /////////////////////////////////////////////////////////////////////////////
    data.searchRelationshipsByTerm = function (text) {
        return _filter.searchRelationshipsByTerm(text)
    }

    data.removeTermForRelationships = function (text) {
        _filter.removeTermForRelationships(text)
        return data
    }

    data.searchedTermsForRelationships = function () {
        return _filter.searchedTermsForRelationships()
    }

    data.termEntities = function () {
        const r = []
        for (let nId in _nodesDict) {
            const node = _nodesDict[nId]
            if (node.isTerm) {
                r.push(nId)
            }
        }
        return r
    }

    /////////////////////////////////////////////////////////////////////////////
    // SELECTION
    /////////////////////////////////////////////////////////////////////////////
    data.isSelectionActive = function () {
        return _selection.isSelectionActive()
    }

    data.toggleSelection = function (entity) {
        _selection.toggleSelection(entity)
        return data
    }

    data.toggleSeveralEntities = function (text, select) {
        _selection.toggleSeveralEntities(text, select)
        return data
    }

    data.resetSelected = function () {
        _selection.resetSelected()
    }

    data.isSceneSelected = function (scene, selections) {
        return _selection.isSceneSelected(scene, selections)
    }

    data.isSceneRelatedSelected = function (scene) {
        return _selection.isSceneRelatedSelected(scene)
    }

    data.isEntitySelected = function (node) {
        return _selection.isEntitySelected(node)
    }

    data.isEntityRelatedSelected = function (node, selections) {
        return _selection.isEntityRelatedSelected(node, selections)
    }

    data.isSelected = function (entityId) {
        return _selection.isSelected(entityId)
    }

    data.isRelatedSelected = function (entityId) {
        return _selection.isRelatedSelected(entityId)
    }

    /////////////////////////////////////////////////////////////////////////////
    // COLORS
    /////////////////////////////////////////////////////////////////////////////
    data.colorAggregation = function (raw_data) {
        let color_aggr = raw_data.color_aggr
        for (const nId_agg in color_aggr) {
            const node_agg = color_aggr[nId_agg]
            const group = []
            for (const nId of node_agg.aggregated_nodes_ids) {
                group.push(data.getOriginalNode(nId))
            }
            node_agg.aggregated_nodes = group
        }
        return _coloring.colorAggregation(color_aggr)
    }

    data.addColor = function (entity, color) {
        return _coloring.addColor(entity, color)
    }

    data.removeColor = function (entity) {
        return _coloring.removeColor(entity)
    }

    data.isEntityColored = function (entity) {
        return _coloring.isEntityColored(entity)
    }

    data.isAppearanceColored = function (appearance) {
        return _coloring.isAppearanceColored(appearance)
    }

    data.getColorAggName = function (appearance) {
        return _coloring.getColorAggName(appearance)
    }

    data.resetColors = function () {
        return _coloring.resetColors()
    }

    return data
}
