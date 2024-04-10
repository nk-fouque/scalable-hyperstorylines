import axes from "../vis/axes.js";
import chart from "../vis/chart.js";
import splitView from "../vis/split-view.js";
import scrollbars from "../vis/scrollbars.js";

export default function splitPanel() {
    var split = {}

    var _storylines
    var _geometries

    var _axes
    var _scrollbars
    var _splitView

    var _uiSelectors
    var _viewMode
    // TODO: This is a bit ugly
    var _updateDelay = Date.now()

    split.init = function () {
        _storylines = []
        _geometries = []
        _viewMode = 'default'
        _axes = axes()
        _splitView = splitView().init()
        _scrollbars = scrollbars().chart(split)
        return split
    }

    split.defaultChart = function () {
        var newChart = chart().init()
        _storylines.push(newChart)
        return split
    }

    split.dataAndSelectors = function (data, uiSelectors) {
        _uiSelectors = uiSelectors
        _splitView.dataAndSelectors(data, uiSelectors)
        return split
    }

    split.size = function (width, height) {
        _storylines.forEach(c => {
            c.size(width, height)
        })
        _scrollbars
            .verticalDomain(split.height() + split.padding())
            .horizontalDomain(split.width() + split.padding())
        return split
    }

    split.width = function () {
        return _storylines.reduce(((total, current) => total + current.width), 0)
    }

    split.height = function () {
        return _storylines.reduce(((total, current) => total + current.height), 0)
    }

    split.padding = function () {
        return _storylines.reduce(((total, current) => total + current.padding), 0)
    }

    split.left = function () {
        return _storylines.reduce(((total, current) => total + current.left), 0)
    }

    split.createContainers = function () {
        d3.select('.hsl-scene')
            .append('svg')
            .attr('id', 'hsl-scene-svg')
            .attr('width', split.width() + split.padding())
            .attr('height', split.height() + split.padding())
            .append('g')
            .attr('id', 'hsl-main')
        d3
            .select('body')
            .append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
        _axes.createContainers()
        _splitView.createContainers()
        _scrollbars.createContainers()
        _storylines.forEach(c => {
            c.createContainers()
        })
        d3.select('#hsl-scene-svg')
            .call(_scrollbars.drag)
        return split
    }

    split.updateSizeNarrative = function (narrative) {
        _storylines.forEach(c => {
            c.updateSizeNarrative(narrative)
        })
        split.updateSize()
        return split
    }

    split.updateSize = function () {
        _axes.updateSize(split.width(), split.height() + split.padding(), split.left())
        _scrollbars.updateSize(split.width() + split.padding(), split.height() + split.padding() + 100, split.left())
    }

    split.axes = function () {
        return _axes
    }

    split.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        split.clean()
        d3
            .select('#hsl-main')
            .attr('transform', 'translate(' + (-195) + ',25)')
        d3
            .select('#hsl-scene-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))
        _storylines.forEach(c => {
            c.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry)
        })
        _axes.draw(narrative, split.height() + split.padding(), entityInteractions, backgroundInteractions)
        _scrollbars.updateSize(split.width() + split.padding(), split.height() + split.padding() + 100, split.left())
        _splitView.draw(narrative, split.height() + split.padding(), entityInteractions, backgroundInteractions, geometry)
        return split
    }

    split.clean = function () {
        _axes.clean()
        _splitView.clean()
        return split
    }

    split.update = function (narrative, animationDuration) {
        var promises = []
        _storylines.forEach(c => {
            promises = promises.concat(c.update(narrative, animationDuration))
        })
        const promises_axes = _axes.update(narrative, animationDuration)
        return promises.concat(promises_axes)
    }

    // TODO THIS IS A HOTFIX FOR PERFORMANCE ISSUES
    split.updateScrollDelayed = function (narrative, animationDuration) {
        if (Date.now() - _updateDelay > 100) {
            _updateDelay = Date.now()
            split.updateScroll(narrative, animationDuration)
        }
    }

    split.updateScroll = function (narrative, animationDuration) {
        return _splitView.updateScroll(_axes, narrative, animationDuration)
    }

    split.updateSelected = function (data, selections) {
        _storylines.forEach(c => {
            c.updateSelected(data, selections)
        })
        _axes.updateSelected(data, selections)
        _scrollbars.updateSelected(data, selections)
        _splitView.updateSelected(data, selections)
        return split
    }

    split.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        _storylines.forEach(c => {
            c.updateAfterFilterAndSearch(filteredEntities, termsForRelationships)
        })
        return split
    }

    split.transitionFilter = function (visibleEntities) {
        _storylines.forEach(c => {
            c.transitionFilter(visibleEntities)
        })
        _axes.transitionFilter(visibleEntities)
        return split
    }

    split.updateShift = function (narrative, animationDuration, width, height) {
        var promises = []
        _storylines.forEach(c => {
            promises = promises.concat(c.updateShift(narrative, animationDuration, width, height))
        })
        _axes.updateSize(split.width(), split.height() + split.padding(), split.left())
        promises = promises.concat(_axes.update(narrative, animationDuration))
        return promises
    }

    split.drawNoData = function (backgroundInteractions) {
        _storylines.forEach(c => {
            c.drawNoData(backgroundInteractions)
        })
        _axes.drawNoData(width, height, split.left, backgroundInteractions)
    }

    split.resetScrollbars = function () {
        _scrollbars.reset()
    }

    split.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr) {
        _storylines.forEach(c => {
            c.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr)
        })
    }

    split.collapseScene = function (scene, animationDuration, narrative, selections) {
        _storylines.forEach(c => {
            c.collapseScene(scene, animationDuration, narrative, selections)
        })
    }

    split.getShiftValuesExpandedScene = function (scene, shiftDirection) {
        return _storylines[0].getShiftValuesExpandedScene(scene, shiftDirection)
    }

    split.getAllExpandedScenes = function () {
        var activeEdges = []
        _storylines.forEach(c => {
            activeEdges.concat(c.getAllExpandedScenes())
        })
        return activeEdges
    }
    split.reorderExpandedScenes = function (data, selections) {
        _storylines.forEach(c => {
            c.reorderExpandedScenes(data, selections)
        })
    }

    split.dimensions = function (dimensions) {
        _storylines.forEach(c => {
            c.dimensions(dimensions)
        })
        return split
    }

    split.reset = function () {
        _storylines.forEach(c => {
            c.reset()
        })
    }


    return split
}