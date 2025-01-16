export default function selectionEditingManager() {
    var selection = {}
    var _selectedEntities

    selection.init = function () {
        _selectedEntities = {}
        return selection
    }

    //////////////////////////////////////////////////////////////////////////////
    // SELECT BY ENTITY
    selection.toggleSelection = function (entity) {
        const eId = entity.id
        if (!_selectedEntities[eId]) {
            selectEntity(entity)
        } else {
            unselectEntity(entity)
        }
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
        delete _selectedEntities[eId]
    }

    selection.resetSelected = function () {
        for (let id in _selectedEntities) {
            _selectedEntities[id].entity.isSelected = false
        }
        _selectedEntities = {}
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

    // BY ENTITY
    selection.isEntitySelected = function (node) {
        return selection.isSelected(node.id)
    }

    selection.getSelection = function () {
        return _selectedEntities
    }

    return selection
}