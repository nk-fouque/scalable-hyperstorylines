import axes from './axes.js'
import stories from './stories.js'
import scrollbars from './scrollbars.js'
import * as style from './style/stories.js'
import {getChartDimensions} from "./style/layout.js";
import splitView from "./split-view.js";

export default function chart() {
    var chart = {
        width: 1000,
        height: 1000,
        padding: 100,
        left: 195
    }
    var _axes
    var _stories
    var _scrollbars
    var _splitView
    // TODO: This is a bit ugly
    var _updateDelay = Date.now()

    chart.init = function () {
        _axes = axes()
        _stories = stories()
        _scrollbars = scrollbars().chart(chart)
        _splitView = splitView().init()
        return chart
    }

    chart.dataAndSelectors = function (data, uiSelectors) {
        _splitView.dataAndSelectors(data, uiSelectors)
    }

    chart.size = function (width, height) {
        chart.width = width
        chart.height = height
        _scrollbars
            .verticalDomain(chart.height + chart.padding)
            .horizontalDomain(chart.width + chart.padding)
        return chart
    }

    chart.createContainers = function () {
        d3.select('.hsl-scene')
            .append('svg')
            .attr('id', 'hsl-scene-svg')
            .attr('width', chart.width + chart.padding)
            .attr('height', chart.height + chart.padding)
            .append('g')
            .attr('id', 'hsl-main')
        d3
            .select('body')
            .append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
        _axes.createContainers()
        _stories.createContainers()
        _scrollbars.createContainers()
        _splitView.createContainers()

        d3.select('#hsl-scene-svg')
            .call(_scrollbars.drag)
        return chart
    }

    chart.updateSizeNarrative = function (narrative) {
        const scenes = narrative.scenes()
        const nScenes = scenes.length
        const chartDimensions = getChartDimensions(nScenes, narrative.getMode())
        chart.width = chartDimensions[0]
        chart.height = narrative.getGreatestYValue()
        chart.updateSize(chart.left)
        return chart
    }

    chart.updateSizeShift = function (narrative, width, height) {
        chart.width += width
        chart.height += height
        chart.updateSize(chart.left)
        return chart
    }

    chart.updateSize = function (left) {
        const height = $('.hsl-scene').height()
        chart.height = Math.max(chart.height, height)
        d3.select('#hsl-scene-svg')
            .attr('width', chart.width + chart.padding)
            .attr('height', chart.height + chart.padding)
        _axes.updateSize(chart.width, chart.height + chart.padding, left)
        _scrollbars.updateSize(chart.width + chart.padding, chart.height + chart.padding + 100, left)
        return chart
    }

    chart.stories = function () {
        return _stories
    }

    chart.axes = function () {
        return _axes
    }

    chart.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        chart.clean()
        d3
            .select('#hsl-main')
            .attr('transform', 'translate(' + (-195) + ',25)')
        d3
            .select('#hsl-scene-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))
        _axes.draw(narrative, chart.height + chart.padding, entityInteractions, backgroundInteractions)
        _splitView.draw(narrative, chart.height + chart.padding, entityInteractions, backgroundInteractions, geometry)
        _scrollbars.updateSize(chart.width + chart.padding, chart.height + chart.padding + 100, chart.left)
        _stories.draw(narrative, entityInteractions, scenesInteractions, geometry)
        return chart
    }

    chart.update = function (narrative, animationDuration) {
        const promises_stories = _stories.update(narrative, animationDuration)
        const promises_axes = _axes.update(narrative, animationDuration)
        return promises_stories.concat(promises_axes)
    }

    // TODO THIS IS A HOTFIX FOR PERFORMANCE ISSUES
    chart.updateScrollDelayed = function (narrative, animationDuration) {
        if (Date.now() - _updateDelay > 100) {
            _updateDelay = Date.now()
            chart.updateScroll(narrative, animationDuration)
        }
    }

    chart.updateScroll = function (narrative, animationDuration) {
        _splitView.updateScroll(_axes, narrative, animationDuration)
        return axes
    }

    chart.clean = function () {
        _stories.clean()
        _axes.clean()
        _splitView.clean()
        d3.select('#hsl-main').selectAll('.intro').remove()
        d3.select('#hsl-main').selectAll('.no-data').remove()
        return chart
    }

    chart.updateSelected = function (data, selections) {
        _stories.updateSelected(data, selections)
        _axes.updateSelected(data, selections)
        _scrollbars.updateSelected(data, selections)
        _splitView.updateSelected(data, selections)
        return chart
    }

    chart.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        filteredEntities.forEach(entityId => {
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
                    .style('stroke', style.getFilterRectColor(false))
                if (g.classed('introNested')) {
                    rect.attr('transform', 'rotate(135), translate(5, 0)')
                }
            }
            g = d3.selectAll('#xaxis_' + entityId)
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
        d3.select('#hsl-scene-svg')
            .attr('width', 2000)
            .attr('height', 2000)
        d3.select('#hsl-legend-y-svg')
            .attr('height', 2000)
        _stories.transitionFilter(visibleEntities)
        _axes.transitionFilter(visibleEntities)
        return chart
    }

    chart.updateShift = function (narrative, animationDuration, width, height) {
        chart.updateSizeShift(narrative, width, height)
        return chart.update(narrative, animationDuration)
    }

    chart.drawNoData = function (backgroundInteractions) {
        chart.clean()
        const width = $('.hsl-scene').width()
        const height = $('.hsl-scene').height()
        d3.select('#hsl-main')
            .attr('transform', 'translate(' + (-chart.left) + ',25)')
        d3.select('#hsl-scene-svg')
            .attr('width', width + chart.left)
            .attr('height', height)
        d3.select('#hsl-legend-y-svg')
            .attr('width', chart.left)
            .attr('height', height)
        d3.select('#scene_yLegend')
            .attr('width', chart.left)
        d3.select('#scene_yLegend_noreal')
            .attr('width', chart.left)
        _axes.drawNoData(width, height, chart.left, backgroundInteractions)
        d3
            .select('#hsl-main')
            .append('text')
            .text('No data')
            .attr('class', 'no-data')
            .attr('x', width / 2)
            .attr('y', height / 2)
            .style('font-size', '20px')

    }

    chart.resetScrollbars = function () {
        _scrollbars.reset()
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

    return chart.init()
}