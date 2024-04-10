import axes from "../vis/axes.js";
import chart from "../vis/chart.js";

export default function splitPanel() {
    var split = {}

    var _storylines
    var _geometries

    var _uiSelectors
    var _viewMode

    split.init = function () {
        _storylines = []
        _geometries = []
        _viewMode = 'default'
        return split
    }

    split.defaultChart = function () {
        var newChart = chart().init()
        _storylines.push(newChart)
        return split
    }

    split.dataAndSelectors = function (data, uiselectors) {
        _uiSelectors = uiselectors
        _storylines.forEach(c => {
            c.dataAndSelectors(data, uiselectors)
        })
        return split
    }

    split.size = function (width, height) {
        _storylines.forEach(c => {
            c.size(width, height)
        })
    }

    split.width = function () {
        return _storylines[0].width
    }

    split.height = function () {
        return _storylines[0].height
    }

    split.createContainers = function () {
        _storylines.forEach(c => {
            c.createContainers()
        })
        return split
    }

    split.updateSizeNarrative = function (narrative) {
        _storylines.forEach(c => {
            c.updateSizeNarrative(narrative)
        })
    }

    split.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        _storylines.forEach(c => {
            c.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry)
        })
    }

    split.update = function (narrative, animationDuration) {
        var promises = []
        _storylines.forEach(c => {
            promises.concat(c.update(narrative, animationDuration))
        })
        return promises
    }

    split.updateScroll = function (narrative) {
        _storylines.forEach(c => {
            c.updateScroll(narrative)
        })
    }

    split.updateSelected = function (data, uiselectors) {
        _storylines.forEach(c => {
            c.updateSelected(data, uiselectors)
        })
    }

    split.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        _storylines.forEach(c => {
            c.updateAfterFilterAndSearch(filteredEntities, termsForRelationships)
        })
    }

    split.transitionFilter = function (visibleEntities) {
        _storylines.forEach(c => {
            c.transitionFilter(visibleEntities)
        })
    }

    split.updateShift = function (narrative, animationDuration, width, height) {
        var promises = []
        _storylines.forEach(c => {
            promises.concat(c.updateShift(narrative, animationDuration, width, height))
        })
        return promises
    }

    split.drawNoData = function (backgroundInteractions) {
        _storylines.forEach(c => {
            c.drawNoData(backgroundInteractions)
        })
    }

    split.resetScrollbars = function () {
        _storylines.forEach(c => {
            c.resetScrollbars()
        })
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