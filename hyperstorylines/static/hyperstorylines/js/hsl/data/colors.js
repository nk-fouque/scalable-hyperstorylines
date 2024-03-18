export default function colorManager() {
    var coloring = {}
    var _coloredEntities
    var _coloredAggregations

    coloring.init = function () {
        _coloredEntities = {}
        _coloredAggregations = {}
        return coloring
    }

    coloring.addColor = function (entity, color) {
        if (_coloredEntities[entity.id]) {
            coloring.removeColor(entity)
        }
        entity.isColored = true
        entity.addedColor = color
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

    coloring.random_color = function () {
        let r = Math.floor(Math.random() * 256); // Random between 0-255
        let g = Math.floor(Math.random() * 256); // Random between 0-255
        let b = Math.floor(Math.random() * 256); // Random between 0-255
        return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    coloring.create_palette = function (size) {
        if (size <= 10) {
            return d3.schemeCategory10
        } else {
            let result = Array(size)
            for (let i of result.keys()) {
                let idx = (1.0 / size) * i
                result[i] = d3.interpolateRainbow(idx)
            }
            return result
        }

    }

    coloring.colorAggregation = function (aggregations) {
        coloring.resetColors()
        let palette = coloring.create_palette(aggregations.length)
        let i = 0
        for (let agg_node of aggregations) {
            let color = palette[i]
            _coloredAggregations[agg_node.name] = color
            for (let node of agg_node.nodes) {
                coloring.addColor(node, color)
            }
            i++
        }
        console.log(_coloredAggregations)
    }

    return coloring
}