import geometryPanel from "./geometry-panel.js";
import {layout} from "../style/layout.js";
import geometryCoordinated from "../geometry/geometry-coordinated.js";
import geometryTimeGlyph from "../geometry/geometry-time-glyph.js";
import storylinesPanel from "./storylines-panel.js";
import {left} from "../style/constants.js";

export default function splitView() {
    var view = {}

    var _panels
    var _data
    var _uiSelectors
    var _lastUpdate
    var _updateMinDelay

    view.init = function () {
        _panels = {
            storylines: [],
            geometries: []
        }
        _lastUpdate = Date.now()
        _updateMinDelay = 0
        return view
    }

    view.setView = function (data, uiSelectors) {
        _uiSelectors = uiSelectors
        _panels = {
            storylines: [],
            geometries: []
        }
        const viewMode = _uiSelectors.getViewMode()
        const chartMode = _uiSelectors.getChartMode()
        const splitDim = _uiSelectors.getActiveDisplays()['time-glyph']
        // TODO temporarily removed possibility of activating several split
        // const splitDims = splitDimsURI.map(d => {
        //     return {uri: d, name: _uiSelectors.getDimensionName(d)}
        // })
        const splitDims = splitDim ? [splitDim] : []
        const defaultChart = storylinesPanel().init(view, splitDims, data)
        if (chartMode === 'default') {
            if (viewMode === 'default') {
                _panels.storylines.push(defaultChart.setDiv('hsl-split-main')) // Create default single chart
            } else if (viewMode === 'coordinated-view') {
                _panels.storylines.push(defaultChart.setDiv('hsl-split-right')) // Create default single chart
                _panels.geometries.push(geometryPanel().init(geometryCoordinated()).setDiv('hsl-split-left'))
            }
        } else if (chartMode === 'time-glyph') {
            _updateMinDelay = 100
            if (viewMode === 'default') {
                _panels.storylines.push(defaultChart.setDiv('hsl-split-main'))
            } else {
                _panels.storylines.push(defaultChart.setDiv('hsl-split-right'))
                _panels.geometries.push(geometryPanel().init(geometryTimeGlyph()).setDiv('hsl-split-left'))
            }
        }
        view.dataAndSelectors(data, uiSelectors)
        return view
    }

    view.dataAndSelectors = function (data, uiSelectors) {
        _data = data
        _panels.geometries.forEach(c => {
            c.dataAndSelectors(data, uiSelectors)
        })
        return view
    }

    view.size = function (width, height) {
        _panels.storylines.forEach(c => {
            c.size(width, height)
        })
        return view
    }

    view.width = function () {
        return _panels.storylines.reduce(((total, current) => total + current.width()), 0)
    }

    view.height = function () {
        return _panels.storylines.reduce(((total, current) => total + current.height()), 0)
    }

    view.padding = function () {
        return _panels.storylines.reduce(((total, current) => total + current.padding()), 0)
    }

    view.left = function () {
        return _panels.storylines.reduce(((total, current) => total + current.left()), 0)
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
        _panels.storylines.forEach(c => {
            c.createContainers()
        })
        _panels.geometries.forEach(c => {
            c.createContainers()
        })
        return view
    }

    view.updateSizeNarrative = function (narrative) {
        _panels.storylines.forEach(c => {
            c.updateSizeNarrative(narrative)
        })
        return view
    }

    view.updateSize = function () {
        _panels.storylines.forEach(c => {
            c.updateSize()
        })
    }

    view.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        view.clean()
        d3
            .selectAll('#hsl-main')
            .attr('transform', 'translate(' + (-left()) + ',25)')
        d3
            .selectAll('#hsl-scene-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))
            .on('wheel', (event) => backgroundInteractions.wheel(event))
        _panels.storylines.forEach(c => {
            c.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry)
        })
        _panels.geometries.forEach(c => {
            c.draw(narrative, view.height() + view.padding(), entityInteractions, backgroundInteractions, geometry)
        })
        return view
    }

    view.isSplit = function () {
        var flag = false
        flag = flag || _uiSelectors.getViewMode() === 'coordinated-view'
        // TODO removed possibility of several timesplit dimensions
        for (let timeDim of [_uiSelectors.getActiveDisplays()['time-glyph']]) {
            flag = flag || (_uiSelectors.getChartMode() === 'time-glyph' && _uiSelectors.getGeometryDimension(timeDim) !== undefined)
        }
        return flag
    }

    view.clean = function () {
        _panels.geometries.forEach(c => c.clean())
        _panels.storylines.forEach(c => c.clean())
        return view
    }

    view.update = function (narrative, animationDuration) {
        var promises = []
        _panels.storylines.forEach(c => {
            promises = promises.concat(c.update(narrative, animationDuration))
        })
        return promises
    }

    view.delayOver = function () {
        return Date.now() - _lastUpdate > _updateMinDelay
    }

    // TODO DELAYS ARE A HOTFIX FOR PERFORMANCE ISSUES
    view.updateScrollDelayed = function (narrative, animationDuration) {
        if (view.delayOver()) {
            _lastUpdate = Date.now()
            view.updateScroll(narrative, animationDuration)
        }
    }

    view.updateScrollHorizontalDelayed = function (narrative, animationDuration) {
        if (view.delayOver()) {
            _lastUpdate = Date.now()
            view.updateScrollHorizontal(narrative, animationDuration)
        }
    }
    view.updateScrollVerticalDelayed = function (narrative, animationDuration) {
        // if (view.delayOver()) {
        //     _lastUpdate = Date.now()
        view.updateScrollVertical(narrative, animationDuration)
        // }
    }

    view.updateScrollVertical = function (narrative, animationDuration) {
        // _panels.geometries.forEach(c => c.updateScroll())
        view.updateScroll(narrative, animationDuration)
    }

    view.updateScrollHorizontal = function (narrative, animationDuration) {
        view.updateScroll(narrative, animationDuration)
    }

    view.updateScroll = function (narrative, animationDuration) {
        _panels.storylines.forEach(c => {
            c.updateScroll(narrative, animationDuration, layout('yAxisSize'), _panels.geometries)
        })
        _panels.geometries.forEach(c => c.updateScroll())
        return view
    }

    view.scrollIntoView = function (entity) {
        _panels.geometries.forEach(c => c.scrollIntoView(entity, _panels.storylines))
    }

    view.getScrollPosition = function () {
        return _panels.storylines[0].getScrollPosition()
    }

    view.moveToPositions = function (positions) {
        _panels.storylines.forEach(c => c.moveToPositions(positions))
    }

    view.updateSelected = function (data, selections) {
        _panels.storylines.forEach(c => {
            c.updateSelected(data, selections)
        })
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
        return view
    }

    view.updateShift = function (narrative, animationDuration, shiftDirection, scene) {
        var promises = []
        _panels.storylines.forEach(c => {
            promises = promises.concat(c.updateShift(narrative, animationDuration, shiftDirection, scene))
        })
        return promises
    }

    view.drawNoData = function (backgroundInteractions) {
        _panels.storylines.forEach(c => {
            c.drawNoData(backgroundInteractions)
        })
    }

    view.resetScrollbars = function () {
        _panels.storylines.forEach(c => {
            c.resetScrollbars()
        })
    }

    view.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr, hybrid) {
        _panels.storylines.forEach(c => {
            c.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr, hybrid)
        })
    }

    view.collapseScene = function (scene, animationDuration, narrative, selections) {
        _panels.storylines.forEach(c => {
            c.collapseScene(scene, animationDuration, narrative, selections)
        })
    }

    view.updateExtraLinks = function (narrative, animationDuration) {
        _panels.storylines.forEach(c => {
            c.updateExtraLinks(narrative, animationDuration)
        })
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

    return view.init()
}