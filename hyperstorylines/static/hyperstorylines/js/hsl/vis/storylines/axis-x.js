import * as style from '../style/stories.js'
import {left} from "../style/constants.js";

export default function xAxis() {
    var axis = {}
    var _values = []
    var _height
    var _extraHeight
    var _divId
    axis.init = function () {
        _height = 100
        _extraHeight = 35
        return axis
    }

    axis.setDiv = function (divId) {
        _divId = divId
        return axis
    }

    axis.extraHeight = function () {
        return _extraHeight
    }

    axis.createContainers = function () {
        const div = d3.select('.' + _divId)
        // Create main x axis
        div
            .append('div')
            .attr('class', 'hsl-legend-x')
            .append('svg')
            .attr('id', 'hsl-legend-x-svg')
            .append('g')
            .attr('id', 'hsl-legend-x-g')
        // Create background in charts
        div.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-legend-x-g')
            .lower()
        div
            .selectAll('.hsl-legend-x-extra')
            .append('svg')
            .attr('id', 'hsl-legend-x-extra-svg')
            .append('g')
            .attr('id', 'hsl-legend-x-extra-g')
        return axis
    }

    axis.updateSize = function (chartWidth, left) {
        const div = d3.select('.' + _divId)
        div
            .selectAll('#hsl-legend-x-svg')
            .attr('width', '100%')
            .attr('height', _height)
        div
            .selectAll('#hsl-legend-x-extra-svg')
            .attr('width', chartWidth + 17)
            .attr('height', _extraHeight)
        return axis
    }

    axis.draw = function (
        narrative,
        chartHeight,
        entityInteractions,
        backgroundInteractions,
    ) {
        const div = d3.select('.' + _divId)
        div.selectAll('#hsl-legend-x-svg')
            .select('#hsl-legend-x-g')
            .attr('transform', 'translate(' + 0 + ',90)')
        computeValues(narrative)
        drawLines(backgroundInteractions, chartHeight)
        drawLabels(entityInteractions)
        return axis
    }

    axis.drawNoData = function () {
        d3.selectAll('.xDimLegend').remove()
    }

    axis.clean = function () {
        d3.select('.' + _divId).selectAll('#hsl-legend-x-g').selectAll('*').remove()
        return axis
    }

    axis.update = function (narrative, animationDuration) {
        computeValues(narrative)
        const promises = updateLines(animationDuration)
        const p_la = updateLabels(animationDuration)
        promises.push(p_la)
        return promises
    }

    axis.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.select('.' + _divId).select('#hsl-legend-x-svg')
            .selectAll('#hsl-legend-x-g')
            .selectAll('.xDimLegend')
            .selectAll('text')
            .style('fill', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity)
                const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                return style.getTextColor(isSelected, false, isProxySelected)
            })
            .style('font-weight', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity)
                const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                return style.getTextFontWeight(isSelected, isProxySelected)
            })
            .style('fill-opacity', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntity)
                const isRelatedSelected = data.isEntityRelatedSelected(d.keyEntity)
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
    }

    axis.transitionFilter = function (visibleEntities) {
        const selection = d3.select('.' + _divId)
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

        // Generate truncation indicator
        const countInfo = narrative.countInfo()
        const totalScenes = countInfo.countn
        const totalEntities = countInfo.county
        const minDate = countInfo.minx
        const maxDate = countInfo.maxx
        const narrativeTotalScenes = narrative.totalScenes()
        const narrativeTotalEntities = narrative.totalEntities()
        const narrativeMaxDate = narrative.maxDate()
        const relName = countInfo.relationshipName

        if (totalEntities > narrativeTotalEntities || totalEntities > narrativeTotalEntities || maxDate > narrativeMaxDate) {
            var explain, axis
            if (totalEntities > narrativeTotalEntities) {
                explain = `the maximum number of displayed entities was reached (showing ${narrativeTotalEntities} out of ${totalEntities})`
                axis = 'Y'
            } else {
                explain = `the maximum number of ${relName}(s) was reached.`
                axis = 'X'
            }

            const tooltip = `${totalScenes} ${relName}(s) corresponding to your selection (from ${minDate} to ${maxDate}), 
                Showing only ${narrativeTotalScenes} ${relName}(s) because ${explain} 
                To see more, you can refine your search, set an ulterior start date, or aggregate on the ${axis} axis.`
            _values.push({
                label: '⚠',
                ids: [],
                keyEntity: {
                    isFake: true,
                },
                tooltip: tooltip,
                xpos: scenes.map(aScene => aScene.x).reduce((max, current) => Math.max(max, current), 0) + 200
            })
        }
    }

    function drawLines(backgroundInteractions, height) {
        // LINES INSIDE THE VIS
        var legendGroups = d3.select('.' + _divId)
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
            .style('stroke-width', d => d.tooltip ? 10 : 5)
            .style('stroke', d => d.tooltip ? '#fff3cd' : '#fcfcfc')
            .style('stroke-dasharray', d => d.tooltip ? '50 10' : null)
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

        // GRAY LINES
        var legendGroupsGray = d3.select('.' + _divId)
            .selectAll('#hsl-legend-x-extra-g')
            .selectAll('.xDimLegend')
            .data(_values)
            .enter()
            .append('g')
            .attr('class', 'xDimLegend')
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        legendGroupsGray
            .append('line')
            .style('stroke-width', 5)
            .style('stroke', '#f0f0f0')
            .style("stroke-dasharray", ("4, 4"))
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
            .on('click', (d) => backgroundInteractions.click())
    }

    function drawLabels(entityInteractions) {
        console.log(_values)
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
                return 'translate(' + (d.xpos - left()) + ',' + 0 + ')'
            })

        legendGroupsLegend
            .append('text')
            .text(function (d, i) {
                return d.label
            })
            .attr('transform', function () {
                return 'rotate(-45)'
            })
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.tooltip ? d.tooltip : d.label))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))
            .on('click', (event, d) =>
                entityInteractions.click(event, 'chart', d.keyEntity, 'xDim', d.label),
            )

    }

    function updateLines(animationDuration) {
        var promises = []
        const transition = d3
            .select('.' + _divId)
            .selectAll('#hsl-main')
            .selectAll('.xDimLegend')
            .data(_values)
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }
        const transition2 = d3.select('.' + _divId)
            .selectAll('#hsl-legend-x-extra-g')
            .selectAll('.xDimLegend')
            .data(_values)
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d, i) {
                return 'translate(' + d.xpos + ',' + 0 + ')'
            })
        if (!transition2.empty()) {
            promises.push(transition2.end())
        }
        return promises
    }

    function updateLabels(animationDuration) {
        const transition = d3
            .select('.' + _divId)
            .select('#hsl-legend-x-svg')
            .select('g')
            .selectAll('.xDimLegend')
            .data(_values)
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d, i) {
                return 'translate(' + (d.xpos - left()) + ',' + 0 + ')'
            })
        if (!transition.empty()) {
            return transition.end()
        } else {
            return undefined
        }
    }

    return axis
}
