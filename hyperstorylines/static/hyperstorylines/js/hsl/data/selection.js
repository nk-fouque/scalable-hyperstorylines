export default function selectionManager() {
    var selection = {}
    var _selectedEntities
    var _relatedSelectedEntities

    selection.init = function () {
        _selectedEntities = {}
        _relatedSelectedEntities = []
        return selection
    }

    //////////////////////////////////////////////////////////////////////////////
    // SELECT BY ENTITY
    selection.toggleSelection = function (entity) {
        const eId = entity.id
        if (!_selectedEntities[eId]) {
            selectEntity(entity)
            // if (entity.isFake) {
            //     selection.toggleSeveralEntities(entity.name.substring(0, 7), true)
            // }
        } else {
            unselectEntity(entity)
            // if (entity.isFake) {
            //     selection.toggleSeveralEntities(entity.name.substring(0, 7), false)
            // }
        }
    }

    selection.toggleSeveralEntities = function (text, select) {
        for (let nodeId in _nodes) {
            const aNode = _nodes[nodeId]
            const aNodeName = aNode.name.toLowerCase()
            if (aNodeName.includes(text) && !aNode.isFake) {
                if (select) {
                    selectEntity(aNode)
                } else {
                    unselectEntity(aNode)
                }
            }
        }
        return data
    }

    function selectEntity(entity) {
        entity.isSelected = true
        const eId = entity.id
        if (_selectedEntities[eId]) {
            return
        }
        // CREATE NEW ITEM IF IT DOESN'T EXIST
        _selectedEntities[eId] = {}
        _selectedEntities[eId].entity = entity
        _selectedEntities[eId].entityRelated = []
        for (var entityType in entity.related_nodes) {
            entity.related_nodes[entityType].forEach(function (id) {
                _relatedSelectedEntities.push(id)
                _selectedEntities[eId].entityRelated.push(id)
            })
        }
    }

    function unselectEntity(entity) {
        entity.isSelected = false
        const eId = entity.id
        if (!(eId in _selectedEntities)) {
            return
        }
        _selectedEntities[eId].entityRelated.forEach(function (d) {
            const index = _relatedSelectedEntities.indexOf(d)
            if (index > -1) {
                _relatedSelectedEntities.splice(index, 1)
            }
        })
        delete _selectedEntities[eId]
    }

    selection.resetSelected = function () {
        for (let id in _selectedEntities) {
            _selectedEntities[id].entity.isSelected = false
        }
        _selectedEntities = {}
        _relatedSelectedEntities = []
    }

    //////////////////////////////////////////////////////////////////////////////
    // SELECTION QUERIES
    selection.isSelectionActive = function () {
        return Object.keys(_selectedEntities).length !== 0
    }

    // BASE
    selection.isSelected = function (entityId) {
        for (let eId in _selectedEntities) {
            if (eId === entityId) {
                return true
            }
        }
        return false
    }

    selection.isRelatedSelected = function (entityId) {
        if (_relatedSelectedEntities.indexOf(entityId) >= 0) {
            return true
        }
        return false
    }

    selection.isEntityInSelectedGroup = function (entityId) {
        for (let eId in _selectedEntities) {
            if (_selectedEntities[eId].entity.aggregated_nodes_ids.indexOf(entityId) !== -1) {
                return true
            }
        }
    }

    // BY ENTITY
    selection.isEntitySelected = function (node) {
        if (node === undefined) {
            console.warn("There shouldn't be an undefined node")
            return false
        }
        return selection.isSelected(node.id)
    }

    selection.isEntityRelatedSelected = function (node) {
        if (node.isFake) return false
        var flag = false
        if (selection.isSelected(node.id)) return true
        if (selection.isEntityAggregatedSelected(node)) return true
        for (let dim in node.related_nodes) {
            if (node.related_nodes[dim] !== undefined) {
                flag = flag || node.related_nodes[dim].some(n_id => selection.isSelected(n_id))
            }
            if (flag) return flag // To break out of the loop early if possible
        }
        return flag
    }

    selection.isEntityProxySelected = function (node) {
        if (node.isFake) return false
        return selection.isEntityInSelectedGroup(node.id) || selection.isEntityAggregatedSelected(node)
    }

    selection.isEntityAggregatedSelected = function (node) {
        return node.aggregated_nodes_ids.some((nId) => selection.isSelected(nId))
    }

    // BY SCENE
    selection.isSceneSelected = function (scene, selections) {
        var flag = false
        const yDim = selections.dim.y.uri
        flag = flag || scene.edge.nodes_ids.some(n => selection.isSelected(n))
        for (let n in _selectedEntities) {
            if (n.includes('No ')) {
                const t = n.substring(3)
                if (scene.edge.node_types_ids[t].length === 0) {
                    flag = true
                }
                if (scene.edge.original_edges) {
                    flag = flag || scene.edge.original_edges.some(e => (e.node_types_ids[t].length === 0))
                }
            }
        }
        return flag
    }

    selection.isSceneRelatedSelected = function (scene) {
        var flag = false
        flag = flag || scene.characters.some(function (element) {
            if (element === undefined) return false
            return selection.isRelatedSelected(element.id)
        })
        return flag
    }

    selection.isSceneProxySelected = function (scene, selections) {
        var flag = false
        // const yDim = selections.dim.y.uri
        // flag = flag || scene.edge.nodes_ids.some(n => selection.isSelected(n))
        // for (let n in _selectedEntities) {
        //     if (n.includes('No ')) {
        //         const t = n.substring(3)
        //         if (scene.edge.node_types_ids[t].length === 0) {
        //             flag = true
        //         }
        //         if (scene.edge.original_edges) {
        //             flag = flag || scene.edge.original_edges.some(e => (e.node_types_ids[t].length === 0))
        //         }
        //     }
        // }
        return flag
    }


    selection.getSelection = function () {
        return _selectedEntities
    }

    return selection
}