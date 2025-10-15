import stories from './stories.js'
import * as style from '../style/stories.js'
import {getChartDimensions} from "../style/layout.js";
import yAxis from "./axis-y.js";
import {cleanName, validCssSelector} from "../../hsl-utils.js";
import {left, lineColor} from "../style/constants.js";

export default function chart() {
    var chart = {
        width: 1000,
        height: 1000,
        padding: 50,
        left: left()
    }
    var _stories
    var _yAxis
    var _divId
    var _keyEntity
    var _data
    var _localNarrative

    chart.init = function (keyEntity, data) {
        _stories = stories()
        _yAxis = yAxis().init()
        _keyEntity = keyEntity
        _data = data
        return chart
    }

    chart.setDiv = function (divId) {
        _divId = divId
        _yAxis.setDiv(divId)
        _stories.setDiv(divId)
        return chart
    }

    chart.scrollbars = function (scrollbars) {
        _yAxis.scrollbars(scrollbars)
    }

    chart.size = function (width, height) {
        chart.width = width
        chart.height = height
        return chart
    }

    chart.createContainers = function (main) {
        const div = main
            .append('div')
            .attr('class', 'storylines-container ' + _divId)

        div.append('div').attr('class', 'hsl-legend-y')
        div.append('div').attr('class', 'hsl-scene')
        div.append('div').attr('class', 'hsl-legend-x-extra')
        if (_keyEntity !== undefined) {
            div.attr('id', 'storyline-' + cleanName(_keyEntity.name))
            div.append('div')
                .attr('class', 'hsl-storyline-label')
                .append('text')
                .html(_keyEntity.name)
                .data([_keyEntity])
        }

        const hslMainG = div.select('.hsl-scene')
            .append('svg')
            .attr('id', 'hsl-scene-svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .append('g')
            .attr('id', 'hsl-main')
        const grad = hslMainG
            .append('defs')
            .append('linearGradient')
            .attr('id', 'gradLine')

        grad.append('stop')
            .attr('offset', '0%')
            .attr('stop-color', lineColor())
            .attr('stop-opacity', 1)

        grad.append('stop')
            .attr('offset', '40%')
            .attr('stop-color', lineColor())
            .attr('stop-opacity', 0)

        grad.append('stop')
            .attr('offset', '60%')
            .attr('stop-color', lineColor())
            .attr('stop-opacity', 0)

        grad.append('stop')
            .attr('offset', '100%')
            .attr('stop-color', lineColor())
            .attr('stop-opacity', 1)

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
        _localNarrative = chart.filterNarrative(narrative)
        chart.height = _localNarrative.getGreatestYValue()
        chart.updateSize()
        return chart
    }

    chart.updateSizeShift = function (narrative, width, height) {
        chart.width += width
        chart.height = _localNarrative.getGreatestYValue()
        chart.updateSize()
        return chart
    }

    chart.updateSize = function () {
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
        d3.select('.' + _divId)
            .select('.hsl-storyline-label')
            .select('text')
            .on('click', (event => {
                entityInteractions.click(event, 'chart', _keyEntity, 'splitDimLabel')
            }))
        _localNarrative = chart.filterNarrative(narrative)
        _yAxis.draw(_localNarrative, chart.height + chart.padding, entityInteractions, backgroundInteractions)
        _stories.draw(_localNarrative, entityInteractions, scenesInteractions, geometry)
        return chart
    }

    chart.update = function (narrative, animationDuration) {
        // _localNarrative = chart.filterNarrative(narrative)
        const promises_y = _yAxis.update(_localNarrative, animationDuration)
        const promises_stories = _stories.update(_localNarrative, animationDuration)
        return promises_y.concat(promises_stories)
    }

    chart.updateScroll = function (narrative, animationDuration, yLegendWidth, geometries) {
        return _yAxis.updateScroll(_localNarrative, animationDuration, yLegendWidth, geometries)
    }

    chart.clean = function () {
        _stories.clean()
        _yAxis.clean()
        d3.select('.' + _divId).select('#hsl-main').selectAll('.intro').remove()
        d3.select('.' + _divId).select('#hsl-main').selectAll('.no-data').remove()
        return chart
    }

    chart.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.select('.' + _divId)
            .select('.hsl-storyline-label')
            .select('text')
            .style('color', (d) => {
                const isSelected = data.isEntitySelected(d)
                const isTerm = (d.isTerm || d.isTracked)
                const isProxySelected = data.isEntityProxySelected(d)
                return style.getTextColor(isSelected, isTerm, isProxySelected)
            })
            .style('font-weight', (d) => {
                const isSelected = data.isEntitySelected(d)
                const isProxySelected = data.isEntityProxySelected(d)
                return style.getTextFontWeight(isSelected, isProxySelected)
            })
            .style('fill-opacity', (d) => {
                const isSelected = data.isEntitySelected(d)
                const isRelatedSelected = data.isEntityRelatedSelected(d)
                const isProxySelected = data.isEntityProxySelected(d)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
        _stories.updateSelected(data, selections)
        _yAxis.updateSelected(data, selections)
        return chart
    }

    chart.updateAfterFilterAndSearch = function (filteredEntities, termsForRelationships) {
        const div = d3.select('.' + _divId)
        filteredEntities.forEach(entityId => {
            var g = div.selectAll('#intro_' + validCssSelector(entityId))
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
            g = div.selectAll('#xaxis_' + validCssSelector(entityId))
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
            var g = d3.selectAll('#intro_' + validCssSelector(entityId))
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

    chart.updateShift = function (narrative, animationDuration, shift, scene) {
        // _localNarrative = chart.filterNarrative(narrative)
        // if (shift[0] === 0 && shift[1] === 0) return
        _localNarrative.unfoldOriginLayout(scene, shift[0], shift[1])
        chart.updateSizeShift(_localNarrative, shift[0], shift[1])
        return chart.update(_localNarrative, animationDuration)
    }

    chart.drawNoData = function (backgroundInteractions) {
        chart.clean()
        const scene = $('.' + _divId + ' .hsl-scene')
        const width = scene.width()
        const height = scene.height()
        const fontSize = 20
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
            .attr('y', (height / 2) - fontSize)
            .style('font-size', fontSize + 'px')
        _yAxis.drawNoData(chart.width, chart.height, backgroundInteractions)
    }

    // Handle multiple storylines
    chart.filterNarrative = function (narrative) {
        if (_keyEntity !== undefined && narrative !== undefined) {
            if (!_keyEntity.nodim) {
                const newScenes = _.cloneDeep(narrative.scenes().filter((s) => {
                    return s.allRelatedEntities.indexOf(_keyEntity.id) > -1
                }))
                return _data.createNarrative(newScenes, chart.width, chart.height, narrative.getMode())
            } else {
                const newScenes = _.cloneDeep(narrative.scenes().filter((s) => {
                    return s.edge.node_types_ids[_keyEntity.type].length === 0
                }))
                return _data.createNarrative(newScenes, chart.width, chart.height, narrative.getMode())
            }
        } else {
            return narrative
        }
    }

    // OPEN SCENES
    chart.expandScene = function (scene, animationDuration, nestedScenes, entityInteractions, narrative, isXDimAggr, hybrid) {
        var newScene
        var newNarrative
        if (_keyEntity !== undefined) {
            newScene = _localNarrative.getScene(scene.id)
            newNarrative = _localNarrative
            if (newScene === null) return
            newScene.isOpen = scene.isOpen
            newScene.openSize = scene.openSize
            newScene.nestedScenes = scene.nestedScenes
        } else {
            newNarrative = narrative
            newScene = scene
        }
        const promise = _stories.expandScene(newScene, animationDuration, nestedScenes, entityInteractions, newNarrative, isXDimAggr, hybrid)
        scene.isOpen = newScene.isOpen
        scene.openSize = newScene.openSize
        return promise
    }

    chart.collapseScene = function (scene, animationDuration, narrative, selections) {
        var newScene
        var newNarrative
        if (_keyEntity !== undefined) {
            newScene = _localNarrative.getScene(scene.id)
            newNarrative = _localNarrative
            if (newScene === null) return
            newScene.isOpen = scene.isOpen
            newScene.openSize = scene.openSize
        } else {
            newNarrative = narrative
            newScene = scene
        }
        _stories.collapseScene(newScene, animationDuration, newNarrative, selections)
    }

    chart.updateExtraLinks = function (narrative, animationDuration) {
        var newNarrative
        if (_localNarrative !== undefined) {
            newNarrative = _localNarrative
        } else {
            newNarrative = narrative
        }
        _stories.updateExtraLinks(newNarrative, animationDuration)

        chart.height = newNarrative.getGreatestYValue()
    }

    chart.getShiftValuesExpandedScene = function (scene, direction) {
        var newScene
        if (_keyEntity !== undefined) {
            newScene = _localNarrative.getScene(scene.id)
            if (newScene === null) return [0, 0]
            newScene.isOpen = scene.isOpen
            if (scene.openSize) newScene.openSize = scene.openSize
        } else {
            newScene = scene
        }
        return _stories.getShiftValuesExpandedScene(newScene, direction)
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