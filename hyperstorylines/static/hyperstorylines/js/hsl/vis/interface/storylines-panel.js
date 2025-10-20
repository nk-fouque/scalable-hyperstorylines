import xAxis from "../storylines/axis-x.js";
import scrollbars from "./scrollbars.js";
import chart from "../storylines/chart.js";
import {validCssSelector} from "../../hsl-utils.js";
import {updateSelected} from "../storylines/all-storylines.js";

export default function storylinesSplitPanel() {
    var panel = {}

    var _divId

    var _parent

    var _charts
    var _xAxis
    var _scrollbars

    var _viewPort

    var _verticalShifts = {}

    panel.init = function (parent, splitDim, data) {
        _parent = parent

        _charts = []
        if (splitDim.length === 0) {
            const defaultChart = chart().init()
            _charts.push(defaultChart)
        } else {
            const entityDict = data.entitiesDictionary()
            const dimURIs = splitDim.map(d => d.uri)
            for (let entity in entityDict) {                            // For each entity in my data
                // If dimension of entity is one of the split dimensions and not empty (as it would be if aggregated)
                if (dimURIs.indexOf(entityDict[entity].type) > -1 && (entityDict[entity]?.related_edges.length > 0 || entity.noDim)) {
                    _charts.push(chart().init(entityDict[entity], data))      // Create a chart for it
                }
            }
            for (let dim of splitDim) {
                var no_dim = {
                    name: 'no_' + dim.name,
                    type: dim.uri,
                    related_nodes: {},
                    aggregated_nodes_ids: [],
                    related_edges: [],
                    noDim: true,
                    id: 'no_' + dim.name,
                }
                if (Object.keys(entityDict).length > 0) {
                    for (let nodeDim in entityDict[Object.keys(entityDict)[0]].related_nodes) {
                        no_dim.related_nodes[nodeDim] = []
                    }
                }
                _charts.push(chart().init(no_dim, data))
            }
        }
        _xAxis = xAxis().init()
        _scrollbars = scrollbars().chart(panel)
        _charts.forEach(c => c.scrollbars(_scrollbars))
        return panel
    }

    panel.setDiv = function (divId) {
        _divId = divId
        var subdiv = 0
        _charts.forEach(c => {
            c.setDiv(divId + '-' + subdiv)
            subdiv += 1
        })
        _xAxis.setDiv(divId)
        _scrollbars.setDiv(divId)
        return panel
    }

    panel.charts = function () {
        return _charts
    }

    panel.size = function (width, height) {
        _charts.forEach(c => c.size(width, height))
        _scrollbars
            .verticalDomain(panel.height())
            .horizontalDomain(panel.width())
        return panel
    }

    panel.width = function () {
        return _charts.reduce(((max, current) => Math.max(max, current.width)), 0)
    }

    panel.height = function () {
        return _charts.reduce(((total, current) => total + current.height), 0) + (_charts.length * _xAxis.extraHeight())
    }

    panel.padding = function () {
        return _charts.reduce(((total, current) => total + current.padding), 0)
    }

    panel.left = function () {
        return _charts.reduce(((max, current) => Math.max(max, current.left)), 0)
    }

    panel.createContainers = function () {
        const div = d3.select('.' + _divId)
            .append('div')
            .attr('class', 'hsl-storylines')

        _scrollbars.createContainers()
        div.call(_scrollbars.drag)

        _charts.forEach(c => {
            c.createContainers(div)
        })
        _xAxis.createContainers()
        _viewPort = $('.' + _divId + ' .hsl-storylines').height()
        return panel
    }

    panel.updateSizeNarrative = function (narrative) {
        _charts.forEach(c => c.updateSizeNarrative(narrative))
        _xAxis.updateSize(panel.width(), panel.left())
    }

    panel.updateSize = function () {
        _charts.forEach(c => c.updateSize())
        _xAxis.updateSize(panel.width(), panel.left())
        _scrollbars.updateSize(panel.width() + panel.padding(), panel.height() + panel.padding() + 100, panel.left())
        _viewPort = $('.' + _divId + ' .hsl-storylines').height()
        return panel
    }

    panel.draw = function (narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry) {
        _charts.forEach(c => c.draw(narrative, entityInteractions, backgroundInteractions, scenesInteractions, geometry))
        _xAxis.draw(narrative, panel.height() + panel.padding(), entityInteractions, backgroundInteractions)
        _scrollbars.updateSize(panel.width() + panel.padding(), panel.height() + panel.padding() + 100, panel.left())
        return panel
    }

    panel.clean = function () {
        _xAxis.clean()
        _charts.forEach(c => c.clean())
        return panel
    }

    panel.update = function (narrative, animationDuration) {
        const promises = _charts.map(c => c.update(narrative, animationDuration))
        const promises_x = _xAxis.update(narrative, animationDuration)
        return promises.concat(promises_x)
    }

    panel.updateScrollDelayed = function (narrative, animationDuration) {
        return _parent.updateScrollDelayed(narrative, animationDuration)
    }

    panel.updateScrollHorizontalDelayed = function (narrative, animationDuration) {
        return _parent.updateScrollHorizontalDelayed(narrative, animationDuration)
    }

    panel.updateScrollVerticalDelayed = function (narrative, animationDuration) {
        return _parent.updateScrollVerticalDelayed(narrative, animationDuration)
    }

    panel.updateScroll = function (narrative, animationDuration, yLegendWidth, geometries) {
        const startHeight = _scrollbars.getY()
        var currentHeight = 0
        _charts.every(c => {
            if (currentHeight + c.height + c.padding >= startHeight) {
                if (currentHeight < startHeight + _viewPort) {
                    c.updateScroll(narrative, animationDuration, yLegendWidth, geometries)
                } else {
                    return false
                }
            }
            currentHeight += c.height + c.padding + _xAxis.extraHeight()
            return true
        })
        return panel
    }

    panel.getScrollPosition = function () {
        return _scrollbars.getScrollPosition()
    }

    panel.moveToPositions = function (positions) {
        return _scrollbars.moveToPositions(positions)
    }

    panel.scrollIntoView = function (entity) {
        const div = d3
            .select('.' + _divId)
            .select('#storyline-' + validCssSelector(entity.id))
        if (!div.empty()) {
            return _scrollbars.scrollIntoView(div.node())
        }
    }

    panel.updateSelected = function (data, selections) {
        // _charts.forEach(c => c.updateSelected(data, selections))
        updateSelected(data, selections)
        _xAxis.updateSelected(data, selections)
        _scrollbars.updateSelected(data, selections)
        return panel
    }

    panel.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        _charts.forEach(c => c.updateAfterFilterAndSearch(filteredEntities, termsForRelationships))
        _scrollbars.updateSize(panel.width() + panel.padding(), panel.height() + panel.padding() + 100, panel.left())
        return panel
    }

    panel.transitionFilter = function (visibleEntities) {
        _charts.forEach(c => c.transitionFilter(visibleEntities))
        _xAxis.transitionFilter(visibleEntities)
        return panel
    }

    panel.updateShift = function (narrative, animationDuration, shiftDirection, scene) {
        var promises = []
        const shift = panel.getShiftValuesExpandedScene(scene, shiftDirection)

        _charts.forEach(c => promises.push(c.updateShift(narrative, animationDuration, shift, scene)))
        promises = promises.concat(_xAxis.update(narrative, animationDuration))
        return promises
    }

    panel.drawNoData = function (backgroundInteractions) {
        _charts.forEach(c => c.drawNoData(backgroundInteractions))
        _xAxis.drawNoData()
    }

    panel.resetScrollbars = function () {
        _scrollbars.reset()
    }

    panel.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr, hybrid) {
        _charts.forEach(c => c.expandScene(scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr, hybrid))
    }

    panel.collapseScene = function (scene, animationDuration, narrative, selections) {
        _charts.forEach(c => c.collapseScene(scene, animationDuration, narrative, selections))
    }

    panel.updateExtraLinks = function (narrative, animationDuration) {
        var promises = []
        _charts.forEach(c => promises.push(c.updateExtraLinks(narrative, animationDuration)))
        return promises
    }

    panel.getShiftValuesExpandedScene = function (scene, direction) {
        // console.log(scene)
        // console.log(direction)
        // console.log(_verticalShifts)
        var shiftingWidth = scene.openSize.width + 5
        if (scene.isOpen) {
            _verticalShifts[scene.id] = {'scene': scene, 'value': scene.originalY + scene.openSize.difY}
        } else {
            delete _verticalShifts[scene.id]
        }
        var finalVerticalShift = 0
        var finalVerticalShiftKey
        if (Object.keys(_verticalShifts).length > 1) {
            finalVerticalShiftKey = Object.keys(_verticalShifts).reduce(function (max, key) {
                return (max === undefined || _verticalShifts[key]['value'] > _verticalShifts[max]['value']) ? max : key;
            })
        } else {
            finalVerticalShiftKey = Object.keys(_verticalShifts)[0]
        }

        if (finalVerticalShiftKey !== undefined) {
            const currentShift = _verticalShifts[finalVerticalShiftKey]['value']
            if (currentShift < 0) {
                finalVerticalShift = Math.abs(currentShift)

            }
        }
        return [shiftingWidth * direction, finalVerticalShift]
    }

    panel.getAllExpandedScenes = function () {
        var activeEdges = []
        activeEdges.concat(_charts.map(c => c.getAllExpandedScenes()))
        return activeEdges
    }
    panel.reorderExpandedScenes = function (data, selections) {
        _charts.forEach(c => c.reorderExpandedScenes(data, selections))
        return panel
    }

    panel.dimensions = function (dimensions) {
        _charts.forEach(c => c.dimensions(dimensions))
        return panel
    }

    panel.reset = function () {
        _verticalShifts = {}
        _charts.forEach(c => c.reset())
        return panel
    }

    return panel
}