import xAxis from "../storylines/axis-x.js";
import scrollbars from "./scrollbars.js";

export default function storylinesPanel() {
    var panel = {}

    var _divId

    var _parent

    var _chart
    var _xAxis
    var _scrollbars

    panel.init = function (chart, parent) {
        _parent = parent
        _chart = chart.init()
        _xAxis = xAxis().init()
        _scrollbars = scrollbars().chart(panel)
        return panel
    }

    panel.setDiv = function (divId) {
        _divId = divId
        _chart.setDiv(divId)
        _xAxis.setDiv(divId)
        return panel
    }

    panel.charts = function () {
        return [_chart]
    }

    panel.size = function (width, height) {
        _chart.size(width, height)
        _scrollbars
            .verticalDomain(panel.height() + panel.padding())
            .horizontalDomain(panel.width() + panel.padding())
        return panel
    }

    panel.width = function () {
        return _chart.width
    }

    panel.height = function () {
        return _chart.height
    }

    panel.padding = function () {
        return _chart.padding
    }

    panel.left = function () {
        return _chart.padding
    }

    panel.createContainers = function () {
        const div = d3.select('.'+_divId)
            .append('div')
            .attr('class', 'hsl-storylines')
        div.call(_scrollbars.drag)

        _scrollbars.createContainers()
        _chart.createContainers(div)
        _xAxis.createContainers()
        return panel
    }

    panel.updateSizeNarrative = function (narrative) {
        _chart.updateSizeNarrative(narrative)
        _xAxis.updateSize(panel.width(), panel.left())
    }

    panel.updateSize = function () {
        _chart.updateSize()
        _xAxis.updateSize(panel.width(), panel.left())
        _scrollbars.updateSize(panel.width() + panel.padding(), panel.height() + panel.padding() + 100, panel.left())
        return panel
    }

    panel.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        _chart.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry)
        _xAxis.draw(narrative, panel.height() + panel.padding(), entityInteractions, backgroundInteractions)
        _scrollbars.updateSize(panel.width() + panel.padding(), panel.height() + panel.padding() + 100, panel.left())
        return panel
    }

    panel.clean = function () {
        _xAxis.clean()
        _chart.clean()
        return panel
    }

    panel.update = function (narrative, animationDuration) {
        const promises = _chart.update(narrative, animationDuration)
        const promises_x = _xAxis.update(narrative, animationDuration)
        return promises.concat(promises_x)
    }

    panel.updateScrollDelayed = function (narrative, animationDuration)  {
        _parent.updateScrollDelayed(narrative, animationDuration)
    }

    panel.updateScroll = function (narrative, animationDuration, yLegendWidth, geometries) {
        _chart.updateScroll(narrative, animationDuration, yLegendWidth, geometries)
        return panel
    }

    panel.updateSelected = function (data, selections) {
        _chart.updateSelected(data, selections)
        _xAxis.updateSelected(data, selections)
        _scrollbars.updateSelected(data, selections)
        return panel
    }


    panel.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        _chart.updateAfterFilterAndSearch(filteredEntities, termsForRelationships)
        return panel
    }

    panel.transitionFilter = function (visibleEntities) {
        _chart.transitionFilter(visibleEntities)
        _xAxis.transitionFilter(visibleEntities)
        return panel
    }

    panel.updateShift = function (narrative, animationDuration, width, height) {
        var promises = []
        promises = promises.concat(_chart.updateShift(narrative, animationDuration, width, height))
        promises = promises.concat(_xAxis.update(narrative, animationDuration))
        return promises
    }

    panel.drawNoData = function (backgroundInteractions) {
        _chart.drawNoData(backgroundInteractions)
    }

    panel.resetScrollbars = function () {
        _scrollbars.reset()
    }

    panel.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr) {
        _chart.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr)
    }

    panel.collapseScene = function (scene, animationDuration, narrative, selections) {
        _chart.collapseScene(scene, animationDuration, narrative, selections)
    }

    panel.getShiftValuesExpandedScene = function (scene, shiftDirection) {
        return _chart.getShiftValuesExpandedScene(scene, shiftDirection)
    }

    panel.getAllExpandedScenes = function () {
        var activeEdges = []
        activeEdges.concat(_chart.getAllExpandedScenes())
        return activeEdges
    }
    panel.reorderExpandedScenes = function (data, selections) {
        _chart.reorderExpandedScenes(data, selections)
        return panel
    }

    panel.dimensions = function (dimensions) {
        _chart.dimensions(dimensions)
        return panel
    }

    panel.reset = function () {
        _chart.reset()
        return panel
    }

    return panel
}