import stories from './stories.js'
import * as style from '../style/stories.js'
import {getChartDimensions, layout} from "../style/layout.js";
import yAxis from "./axis-y.js";

export default function chart() {
    var chart = {
        width: 1000,
        height: 1000,
        padding: 100,
        left: 195
    }
    var _stories
    var _yAxis
    var _divId

    chart.init = function () {
        _stories = stories()
        _yAxis = yAxis().init()
        return chart
    }

    chart.setDiv = function (divId) {
        _divId = divId
        _yAxis.setDiv(divId)
        return chart
    }

    chart.size = function (width, height) {
        chart.width = width
        chart.height = height
        return chart
    }

    chart.createContainers = function () {
        const main = d3.select('.' + _divId)
        const div = main
            .append('div')
            .attr('class','storylines-container')

        div.append('div').attr('class', 'hsl-legend-y')
        div.append('div').attr('class', 'hsl-scene')

        div.select('.hsl-scene')
            .append('svg')
            .attr('id', 'hsl-scene-svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .append('g')
            .attr('id', 'hsl-main')

        _yAxis.createContainers(_divId)
        _stories.createContainers()
        return chart
    }

    chart.updateSizeNarrative = function (narrative) {
        const scenes = narrative.scenes()
        const nScenes = scenes.length
        const chartDimensions = getChartDimensions(nScenes, narrative.getMode())
        chart.width = chartDimensions[0]
        chart.height = narrative.getGreatestYValue()
        chart.updateSize()
        return chart
    }

    chart.updateSizeShift = function (narrative, width, height) {
        chart.width += width
        chart.height += height
        chart.updateSize()
        return chart
    }

    chart.updateSize = function () {
        const height = $('.hsl-scene').height()
        chart.height = Math.max(chart.height, height)
        d3.select('.' + _divId)
            .select('#hsl-scene-svg')
            .attr('width', chart.width + chart.padding)
            .attr('height', chart.height + chart.padding)
        _yAxis.updateSize(chart.height + chart.padding, chart.left)
        return chart
    }

    chart.stories = function () {
        return _stories
    }

    chart.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        chart.clean()
        _yAxis.draw(narrative, chart.height + chart.padding, entityInteractions, backgroundInteractions)
        _stories.draw(narrative, entityInteractions, scenesInteractions, geometry)
        return chart
    }

    chart.update = function (narrative, animationDuration) {
        const promises_y = _yAxis.update(narrative, animationDuration)
        const promises_stories = _stories.update(narrative, animationDuration)
        return promises_stories.concat(promises_y)
    }

    chart.updateScroll = function (narrative, animationDuration, yLegendWidth, geometries) {
        _yAxis.updateScroll(narrative, animationDuration, yLegendWidth, geometries)
    }

    chart.clean = function () {
        _stories.clean()
        _yAxis.clean()
        d3.select('#hsl-main').select('.' + _divId).selectAll('.intro').remove()
        d3.select('#hsl-main').select('.' + _divId).selectAll('.no-data').remove()
        return chart
    }

    chart.updateSelected = function (data, selections) {
        _stories.updateSelected(data, selections)
        _yAxis.updateSelected(data, selections)
        return chart
    }

    chart.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        const div = d3.select('.' + _divId)
        filteredEntities.forEach(entityId => {
            var g = div.selectAll('#intro_' + entityId)
            if (!g.empty() && g.select('.filteredFrame').empty()) {
                const entityNode = g.selectAll('text').node()
                const bbox = entityNode.getBBox()
                const rect = g
                    .append('rect')
                    .attr('x', -bbox.width - 10)
                    .attr('y', -bbox.height / 2 - 2)
                    .attr('class', 'filteredFrame')
                    .attr('width', bbox.width + 4)
                    .attr('height', bbox.height + 4)
                    .style('fill', 'none')
                    .style('stroke-width', 2)
                    .style('stroke', style.getFilterRectColor(false))
                if (g.classed('introNested')) {
                    rect.attr('transform', 'rotate(135), translate(5, 0)')
                }
            }
            g = div.selectAll('#xaxis_' + entityId)
            if (!g.empty() && g.select('.filteredFrame').empty()) {
                const entityNode = g.selectAll('text').node()
                const bbox = entityNode.getBBox()
                const rect = g
                    .append('rect')
                    .attr('class', 'filteredFrame')
                    .attr('x', -bbox.width - 7)
                    .attr('y', -bbox.height / 2 + 5)
                    .attr('width', bbox.width + 4)
                    .attr('height', bbox.height + 4)
                    .style('fill', 'none')
                    .style('stroke-width', 2)
                    .style('stroke', style.getFilterRectColor(false))

                rect.attr('transform', 'rotate(135), translate(5, 0)')
            }
        })
        termsForRelationships.forEach(entityId => {
            var g = d3.selectAll('#intro_' + entityId)
            if (!g.empty() && g.select('.filteredFrame').empty()) {
                const entityNode = g.selectAll('text').node()
                const bbox = entityNode.getBBox()
                const rect = g
                    .append('rect')
                    .attr('x', -bbox.width - 10)
                    .attr('y', -bbox.height / 2 - 2)
                    .attr('class', 'filteredFrame')
                    .attr('width', bbox.width + 4)
                    .attr('height', bbox.height + 4)
                    .style('fill', 'none')
                    .style('stroke-width', 2)
                    .style('stroke', style.getFilterRectColor(true))
                if (g.classed('introNested')) {
                    rect.attr('transform', 'rotate(135), translate(5, 0)')
                }
            }
        })
        return chart
    }

    chart.transitionFilter = function (visibleEntities) {
        d3.select('.' + _divId).select('#hsl-scene-svg')
            .attr('width', 2000)
            .attr('height', 2000)
        d3.select('.' + _divId).select('#hsl-legend-y-svg')
            .attr('height', 2000)
        _yAxis.transitionFilter(visibleEntities)
        _stories.transitionFilter(visibleEntities)
        return chart
    }

    chart.updateShift = function (narrative, animationDuration, width, height) {
        chart.updateSizeShift(narrative, width, height)
        return chart.update(narrative, animationDuration)
    }

    chart.drawNoData = function (backgroundInteractions) {
        chart.clean()
        const scene = $('.' + _divId + ' .hsl-scene')
        const width = scene.width()
        const height = scene.height()
        const div = d3.select('.' + _divId)
        div.select('#hsl-main')
            .attr('transform', 'translate(' + (-chart.left) + ',25)')
        div.select('#hsl-scene-svg')
            .attr('width', width + chart.left)
            .attr('height', height)
        div.select('#hsl-legend-y-svg')
            .attr('width', chart.left)
            .attr('height', height)
        div.select('#scene_yLegend')
            .attr('width', chart.left)
        div.select('#scene_yLegend_noreal')
            .attr('width', chart.left)
        div
            .select('#hsl-main')
            .append('text')
            .text('No data')
            .attr('class', 'no-data')
            .attr('x', width / 2)
            .attr('y', height / 2)
            .style('font-size', '20px')
        _yAxis.drawNoData(chart.width, chart.height, backgroundInteractions)
    }

    // OPEN SCENES
    chart.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr) {
        return _stories.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr)
    }

    chart.collapseScene = function (scene, animationDuration, narrative, selections) {
        _stories.collapseScene(scene, animationDuration, narrative, selections)
    }

    chart.getShiftValuesExpandedScene = function (scene, direction) {
        return _stories.getShiftValuesExpandedScene(scene, direction)
    }

    chart.getAllExpandedScenes = function () {
        return _stories.getAllExpandedScenes()
    }

    chart.reorderExpandedScenes = function (data, selections) {
        _stories.reorderExpandedScenes(data, selections)
    }

    chart.dimensions = function (dimensions) {
        _stories.dimensions(dimensions)
    }

    chart.reset = function () {
        _stories.reset()
        return chart
    }

    return chart
}