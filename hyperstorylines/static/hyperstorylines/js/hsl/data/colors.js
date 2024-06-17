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
        d3.select('.hsl-legend-color').selectAll('svg').remove()
    }

    coloring.randomColor = function () {
        let r = Math.floor(Math.random() * 256); // Random between 0-255
        let g = Math.floor(Math.random() * 256); // Random between 0-255
        let b = Math.floor(Math.random() * 256); // Random between 0-255
        return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    coloring.createPalette = function (size) {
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
        _coloredAggregations = {}
        const size = Object.keys(aggregations).length
        if (size > 0) {
            let palette = coloring.createPalette(size)
            let i = 0
            for (let agg_node_id in aggregations) {
                let color = palette[i]
                const agg_node = aggregations[agg_node_id]
                _coloredAggregations[agg_node.name] = color
                for (let node of agg_node.aggregated_nodes) {
                    coloring.addColor(node, color)
                }
                i++
            }
            coloring.createLegend(aggregations)
        }
    }

    coloring.createLegend = function (aggregations) {
        const legend = d3.select('.hsl-legend-color')
            .append('svg')
            .attr('height', 20 + Object.keys(aggregations).length * 25)
            .attr('width', '100%')
        legend.selectAll('svg')
            .data(Object.keys(_coloredAggregations))
            .enter()
            .append('circle')
            .attr("cx", '2rem')
            .attr("cy", function (d, i) {
                return 20 + i * 25
            }) // 20 is where the first dot appears. 25 is the distance between dots
            .attr("r", 6)
            .style("fill", function (d) {
                return _coloredAggregations[d]
            })
        legend.selectAll('svg')
            .data(Object.keys(_coloredAggregations))
            .enter()
            .append("text")
            .attr("x", '3rem')
            .attr("y", function (d, i) {
                return 25 + i * 25
            }) // 25 is where the first text appears. 25 is the distance between dots
            .style("fill", function (d) {
                return _coloredAggregations[d]
            })
            .text(function (d) {
                return d
            })
            .attr("text-anchor", "left")
            .attr("alignment-baseline", "middle")
    }

    return coloring
}