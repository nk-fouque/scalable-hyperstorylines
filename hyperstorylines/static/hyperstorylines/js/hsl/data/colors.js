export default function colorManager() {
    var coloring = {}
    var _coloredEntities

    coloring.init = function () {
        _coloredEntities = {}
        return coloring
    }

    coloring.addColor = function (entity, color) {
        entity.isColored = true
        entity.addedColor = color
        if (_coloredEntities[entity.id]) {
            return
        }
        // CREATE NEW ITEM IF IT DOESN'T EXIST
        _coloredEntities[entity.id] = {}
        _coloredEntities[entity.id].entity = entity
    }

    coloring.removeColor = function (entity) {
        entity.isColored = false
        entity.addedColor = false
        if (!(entity.id in _coloredEntities)) {
            return
        }
        delete _coloredEntities[entity.id]
    }

    coloring.isEntityColored = function (entity) {
        if (_coloredEntities[entity.id]) {
            return _coloredEntities[entity.id].entity.addedColor
        } else {
            return false
        }

    }

    coloring.resetColors = function () {
        for (let id in _coloredEntities) {
            _coloredEntities[id].entity.isColored = false
            _coloredEntities[id].entity.addedColor = false
        }
        _coloredEntities = {}
    }

    return coloring
}