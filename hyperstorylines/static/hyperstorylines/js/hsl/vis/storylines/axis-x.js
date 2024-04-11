import * as style from '../style/stories.js'

export default function xAxis() {
    var axis = {}
    var _values = []
    var _height
    var _divId
    axis.init = function () {
        _height = 100
        return axis
    }

    axis.setDiv = function (divId) {
        _divId = divId
        return axis
    }

    axis.createContainers = function () {
        // Create main x axis
        d3
            .select('.'+_divId)
            .append('div')
            .attr('class', 'hsl-legend-x')
            .append('svg')
            .attr('id', 'hsl-legend-x-svg')
            .append('g')
            .attr('id', 'hsl-legend-x-g')
        // Create background in charts
        d3.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-legend-x-g')
            .lower()
        return axis
    }

    axis.updateSize = function (chartWidth, left) {
        d3.selectAll('#hsl-legend-x-svg')
            .attr('width', chartWidth + 17)
            .attr('height', _height)
        return axis
    }

    axis.draw = function (
        narrative,
        chartHeight,
        entityInteractions,
        backgroundInteractions,
    ) {
        d3.selectAll('#hsl-legend-x-svg')
            .select('#hsl-legend-x-g')
            .attr('transform', 'translate(' + 0 + ',90)')
        computeValues(narrative)
        drawLines(backgroundInteractions, chartHeight)
        drawLabels(entityInteractions)
        return axis
    }

    axis.clean = function () {
        d3.selectAll('#hsl-legend-x-g').selectAll('*').remove()
        return axis
    }

    axis.update = function (narrative, animationDuration) {
        computeValues(narrative)
        const promises = []
        const p_li = updateLines(animationDuration)
        promises.push(p_li)
        const p_la = updateLabels(animationDuration)
        promises.push(p_la)
        return promises
    }

    axis.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.select('#hsl-legend-x-svg')
            .selectAll('#hsl-legend-x-g')
            .selectAll('.xDimLegend')
            .selectAll('text')
            .style('fill', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity, selections)
                return style.getTextColor(isSelected)
            })
            .style('font-weight', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity, selections)
                return style.getTextFontWeight(isSelected)
            })
            .style('fill-opacity', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.keyEntity,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
    }

    axis.transitionFilter = function (visibleEntities) {
        const selection = d3
            .selectAll('#hsl-main')
            .selectAll('.intro')
            .filter(function (d) {
                return visibleEntities.indexOf(d.character.id) < 0
            })
        selection.selectAll('text').style('fill-opacity', 0)
        selection.selectAll('rect').style('fill-opacity', 0)

    }

    function computeValues(narrative) {
        const scenes = narrative.scenes()
        _values = []
        var listXDict = {}
        for (var index in scenes) {
            var aScene = scenes[index]
            if (aScene.key in listXDict) {
                listXDict[aScene.key]['ids'].push(aScene.id)
                if (aScene.x < 0) {
                    continue
                }
                if (listXDict[aScene.key]['xpos'] < 0 && aScene.x > 0) {
                    listXDict[aScene.key]['xpos'] = aScene.x
                } else if (listXDict[aScene.key]['xpos'] > aScene.x) {
                    listXDict[aScene.key]['xpos'] = aScene.x
                }
            } else {
                listXDict[aScene.key] = {xpos: aScene.x}
                listXDict[aScene.key]['ids'] = [aScene.id]
                listXDict[aScene.key]['keyEntity'] = aScene.keyEntity
            }
        }
        for (var key in listXDict) {
            var elto = listXDict[key]
            if (elto.keyEntity.isFake) {
                elto['label'] = key.substring(0, 7)
            } else {
                elto['label'] = key
            }
            _values.push(elto)
        }
    }

    function drawLines(backgroundInteractions, height) {
        // LINES INSIDE THE VIS
        var legendGroups = d3
            .selectAll('#hsl-main')
            .selectAll('#hsl-legend-x-g')
            .selectAll('.xDimLegend')
            .data(_values)
            .enter()
            .append('g')
            .attr('class', 'xDimLegend')
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        legendGroups
            .append('line')
            .style('stroke-width', 5)
            .style('stroke', '#fcfcfc')
            .attr('x1', function (d) {
                return 0
            })
            .attr('x2', function (d) {
                return 0
            })
            .attr('y1', function (d) {
                return -300
            })
            .attr('y2', function (d) {
                return 20000 //height
            })
            .on('click', (event) => backgroundInteractions.click(event))
    }

    function drawLabels(entityInteractions) {
        // TEXT IN THE UPPER DIV FOR X AXIS
        var legendGroupsLegend = d3
            .select('#hsl-legend-x-svg')
            .select('#hsl-legend-x-g')
            .selectAll('.xDimLegend')
            .data(_values)
            .enter()
            .append('g')
            .attr('class', 'xDimLegend')
            .attr('id', (d) => 'xaxis_' + d.keyEntity.id)
            .attr('transform', function (d, i) {
                return 'translate(' + (d.xpos - 195) + ',' + 0 + ')'
            })

        legendGroupsLegend
            .append('text')
            .text(function (d, i) {
                return d.label
            })
            .attr('transform', function () {
                return 'rotate(-45)'
            })
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d))
            .on('mouseout', () => entityInteractions.mouseOut())
            .on('click', (event, d) =>
                entityInteractions.click(event, 'chart', d.keyEntity, 'xDim', d.label),
            )
    }

    function updateLines(animationDuration) {
        const transition = d3
            .select('#hsl-main')
            .selectAll('.xDimLegend')
            .data(_values)
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        if (!transition.empty()) {
            return transition.end()
        } else {
            return undefined
        }
    }

    function updateLabels(animationDuration) {
        const transition = d3
            .select('#hsl-legend-x-svg')
            .select('g')
            .selectAll('.xDimLegend')
            .data(_values)
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        if (!transition.empty()) {
            return transition.end()
        } else {
            return undefined
        }
    }

    return axis
}
