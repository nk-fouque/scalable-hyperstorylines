import {lineColor} from "../vis/style/constants.js";

export default function colorManager() {
    var coloring = {}
    var _coloredEntitiesManual
    var _coloredEntitiesAgg
    var _coloredAppearancesAgg
    var _coloredAggregations
    var _agg_nodes

    coloring.init = function () {
        _coloredEntitiesManual = {}
        _coloredAggregations = {}
        return coloring
    }

    coloring.addColor = function (entity, color) {
        _coloredEntitiesManual[entity.id] = color
    }

    coloring.removeColor = function (entity) {
        if (_coloredEntitiesManual[entity.id] === undefined) return
        delete _coloredEntitiesManual[entity.id]
    }

    coloring.isEntityColored = function (entity) {
        if (_coloredEntitiesManual[entity.id]) {
            return _coloredEntitiesManual[entity.id]
        } else {
            if (_coloredEntitiesAgg[entity.id]) {
                return _coloredAggregations[_coloredEntitiesAgg[entity.id]]
            } else {
                return false
            }
        }
    }

    coloring.isAppearanceColored = function (appearance) {
        var scene = appearance.scene ? appearance.scene : appearance.sceneData
        if (scene === undefined) {
            console.warn(appearance)
            return undefined
        }
        const appearance_id = scene.edge.id + '_' + appearance.character.id
        if (_coloredEntitiesManual[appearance.character.id]) {
            return _coloredEntitiesManual[appearance.character.id]
        } else {
            if (_coloredAppearancesAgg[appearance_id]) {
                return _coloredAggregations[_coloredAppearancesAgg[appearance_id]]
            } else {
                return false
            }
        }
    }

    coloring.getColorAggName = function (appearance) {
        var scene = appearance.scene ? appearance.scene : appearance.sceneData
        if (scene === undefined) {
            console.warn(appearance)
            return ''
        }
        const appearance_id = scene.edge.id + '_' + appearance.character.id
        if (_coloredAppearancesAgg[appearance_id]) {
            return _agg_nodes[_coloredAppearancesAgg[appearance_id]].name
        } else {
            return ''
        }
    }

    coloring.resetColors = function () {
        _coloredEntitiesManual = {}
    }

    coloring.randomColor = function () {
        let r = Math.floor(Math.random() * 256); // Random between 0-255
        let g = Math.floor(Math.random() * 256); // Random between 0-255
        let b = Math.floor(Math.random() * 256); // Random between 0-255
        return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function defaultPalette() {
        return d3.schemeCategory10.slice(2, 7).concat(d3.schemeCategory10.slice(8)).concat(d3.schemeDark2.slice(2, 7)).concat(d3.schemeCategory10.slice(0, 1))
    }

    coloring.createPalette = function (size) {
        if (size <= defaultPalette().length) {
            return defaultPalette()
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
        d3.select('.hsl-legend-color').selectAll('svg').remove()

        _coloredAggregations = {}
        _coloredEntitiesAgg = {}
        _coloredAppearancesAgg = {}
        _agg_nodes = aggregations
        const size = Object.keys(aggregations).filter(aKey => aggregations[aKey].aggregated_nodes.length > 0).length
        _agg_nodes[''] = {name: 'No Information', aggregated_nodes: []}
        if (size > 0) {
            let palette = coloring.createPalette(size)
            let i = 0
            for (let agg_node_id in aggregations) {
                const agg_node = aggregations[agg_node_id]
                if (agg_node.aggregated_nodes.length === 0) continue

                var color
                color = palette[i]
                i++
                _coloredAggregations[agg_node_id] = color
                for (let node of agg_node.aggregated_nodes) {
                    _coloredEntitiesAgg[node.id] = agg_node_id
                }
                for (let appearance of agg_node.related_appearances) {
                    _coloredAppearancesAgg[appearance] = agg_node_id
                }
            }
            _coloredAggregations[''] = lineColor()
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
                return _agg_nodes[d].name
            })
            .attr("text-anchor", "left")
            .attr("alignment-baseline", "middle")
    }

    return coloring
}