import axes from "../storylines/axes.js";
import chart from "../storylines/chart.js";
import geometryPanel from "../geometry/geometry-panel.js";
import scrollbars from "./scrollbars.js";
import {layout} from "../style/layout.js";
import coordinatedView from "../geometry/coordinated-view.js";
import timeGlyph from "../geometry/time-glyph.js";
import xAxis from "../storylines/axis-x.js";

export default function splitView() {
    var view = {}

    var _panels

    var _xAxis
    var _scrollbars

    var _uiSelectors
    // TODO: This is a bit ugly
    var _updateDelay = Date.now()

    view.init = function () {
        _panels = {
            storylines: [],
            geometries: []
        }
        _xAxis = xAxis()
        _scrollbars = scrollbars().chart(view)
        return view
    }

    view.setView = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _panels = {
            storylines: [],
            geometries: []
        }
        const mode = _uiSelectors.getViewMode()
        if (mode === 'default') {
            _panels.storylines.push(chart().init('hsl-split-main')) // Create default single chart
            _xAxis.init('hsl-split-main')
            // resizeNoSplit()
        } else if (mode === 'coordinated-view') {
            _xAxis.init('hsl-split-right')
            _panels.storylines.push(chart().init('hsl-split-right')) // Create default single chart
            _panels.geometries.push(geometryPanel().init(coordinatedView(), 'hsl-split-left'))
            // resizeSplitLeft()
        } else if (mode === 'time-glyph') {
            _xAxis.init('hsl-split-right')
            _panels.storylines.push(chart().init('hsl-split-right')) // Create default single chart
            _panels.geometries.push(geometryPanel().init(timeGlyph(), 'hsl-split-left'))
            // resizeSplitLeft()
        }
        return view
    }

    view.dataAndSelectors = function (data, uiSelectors) {
        _panels.geometries.forEach(c => {
            c.dataAndSelectors(data, uiSelectors)
        })
        return view
    }

    view.size = function (width, height) {
        _panels.storylines.forEach(c => {
            c.size(width, height)
        })
        _scrollbars
            .verticalDomain(view.height() + view.padding())
            .horizontalDomain(view.width() + view.padding())
        return view
    }

    view.width = function () {
        return _panels.storylines.reduce(((total, current) => total + current.width), 0)
    }

    view.height = function () {
        return _panels.storylines.reduce(((total, current) => total + current.height), 0)
    }

    view.padding = function () {
        return _panels.storylines.reduce(((total, current) => total + current.padding), 0)
    }

    view.left = function () {
        return _panels.storylines.reduce(((total, current) => total + current.left), 0)
    }

    view.createContainers = function () {
        const main = d3.select('.hsl-split-main')
        main.selectAll('*').remove()
        if (!view.isSplit()) {
            main.append('div').attr('class', 'hsl-vertical-scroll')
            main.append('div').attr('class', 'hsl-horizontal-scroll')
        } else {
            main.append('div').attr('class', 'hsl-split-left')
            main.append('div').attr('class', 'hsl-split-right')

            const right = main.select('.hsl-split-right')
            right.append('div').attr('class', 'hsl-vertical-scroll')
            right.append('div').attr('class', 'hsl-horizontal-scroll')
        }

        d3
            .select('body')
            .append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
        _panels.geometries.forEach(c => {
            c.createContainers()
        })
        _scrollbars.createContainers()
        _panels.storylines.forEach(c => {
            c.createContainers()
        })
        _xAxis.createContainers()
        d3.select('#hsl-scene-svg')
            .call(_scrollbars.drag)
        return view
    }

    view.updateSizeNarrative = function (narrative) {
        _panels.storylines.forEach(c => {
            c.updateSizeNarrative(narrative)
        })
        view.updateSize()
        return view
    }

    view.updateSize = function () {
        _xAxis.updateSize(view.width(), view.left())
        _scrollbars.updateSize(view.width() + view.padding(), view.height() + view.padding() + 100, view.left())
    }

    view.axes = function () {
        return [_xAxis]
    }

    view.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        view.clean()
        d3
            .select('#hsl-main')
            .attr('transform', 'translate(' + (-195) + ',25)')
        d3
            .select('#hsl-scene-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))
        _panels.storylines.forEach(c => {
            c.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry)
        })
        _xAxis.draw(narrative, view.height() + view.padding(), entityInteractions, backgroundInteractions)
        _scrollbars.updateSize(view.width() + view.padding(), view.height() + view.padding() + 100, view.left())

        _panels.geometries.forEach(c => {
            c.draw(narrative, view.height() + view.padding(), entityInteractions, backgroundInteractions, geometry)
        })
        return view
    }

    view.isSplit = function () {
        return _uiSelectors.getViewMode() === 'coordinated-view' || _uiSelectors.getChartMode() === 'time-glyph'
    }

    view.clean = function () {
        _xAxis.clean()
        _panels.geometries.forEach(c => c.clean())
        _panels.storylines.forEach(c => c.clean())
        return view
    }

    view.update = function (narrative, animationDuration) {
        var promises = []
        _panels.storylines.forEach(c => {
            promises = promises.concat(c.update(narrative, animationDuration))
        })
        const promises_x = _xAxis.update(narrative, animationDuration)
        return promises.concat(promises_x)
    }

    // TODO THIS IS A HOTFIX FOR PERFORMANCE ISSUES
    view.updateScrollDelayed = function (narrative, animationDuration) {
        if (Date.now() - _updateDelay > 100) {
            _updateDelay = Date.now()
            view.updateScroll(narrative, animationDuration)
        }
    }

    view.updateScroll = function (narrative, animationDuration) {
        _panels.storylines.forEach(c => {
            c.updateScroll(narrative, animationDuration, layout('yAxisSize'), _panels.geometries)
        })
        _panels.geometries.forEach(c => {
            c.updateScroll()
        })
        return view
    }

    view.updateSelected = function (data, selections) {
        _panels.storylines.forEach(c => {
            c.updateSelected(data, selections)
        })
        _xAxis.updateSelected(data, selections)
        _scrollbars.updateSelected(data, selections)
        _panels.geometries.forEach(c => {
            c.updateSelected(data, selections)
        })
        return view
    }

    view.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        _panels.storylines.forEach(c => {
            c.updateAfterFilterAndSearch(filteredEntities, termsForRelationships)
        })
        return view
    }

    view.transitionFilter = function (visibleEntities) {
        _panels.storylines.forEach(c => {
            c.transitionFilter(visibleEntities)
        })
        _xAxis.transitionFilter(visibleEntities)
        return view
    }

    view.updateShift = function (narrative, animationDuration, width, height) {
        var promises = []
        _panels.storylines.forEach(c => {
            promises = promises.concat(c.updateShift(narrative, animationDuration, width, height))
        })
        _xAxis.updateSize(view.width(), view.left())
        promises = promises.concat(_xAxis.update(narrative, animationDuration))
        return promises
    }

    view.drawNoData = function (backgroundInteractions) {
        _panels.storylines.forEach(c => {
            c.drawNoData(backgroundInteractions)
        })
    }

    view.resetScrollbars = function () {
        _scrollbars.reset()
    }

    view.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr) {
        _panels.storylines.forEach(c => {
            c.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr)
        })
    }

    view.collapseScene = function (scene, animationDuration, narrative, selections) {
        _panels.storylines.forEach(c => {
            c.collapseScene(scene, animationDuration, narrative, selections)
        })
    }

    view.getShiftValuesExpandedScene = function (scene, shiftDirection) {
        return _panels.storylines[0].getShiftValuesExpandedScene(scene, shiftDirection)
    }

    view.getAllExpandedScenes = function () {
        var activeEdges = []
        _panels.storylines.forEach(c => {
            activeEdges.concat(c.getAllExpandedScenes())
        })
        return activeEdges
    }
    view.reorderExpandedScenes = function (data, selections) {
        _panels.storylines.forEach(c => {
            c.reorderExpandedScenes(data, selections)
        })
    }

    view.dimensions = function (dimensions) {
        _panels.storylines.forEach(c => {
            c.dimensions(dimensions)
        })
        return view
    }

    view.reset = function () {
        _panels.storylines.forEach(c => {
            c.reset()
        })
    }

    function resizeSplitLeft() {
        //TODO UGLY HACK
        // DON'T KNOW WHY I NEED THIS EMPTY COLUMN
        d3.select('.hsl-container').style('grid-template-columns', '3fr 0fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('#hsl-legend-y-g')
            .attr('transform', 'translate(-7, 25)')
        const bboxW = $('.hsl-legend-y').width()
        const bboxH = $('.hsl-legend-y').height()
        d3.select('#hsl-legend-y-svg').attr('width', bboxW)
    }

    function resizeNoSplit() {
        //TODO VERY UGLY HACK
        d3.select('.hsl-container').style('grid-template-columns', 'minmax(195px,195px) 1fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .remove()
    }

    return view.init()
}