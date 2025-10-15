import * as style from '../style/stories.js'
import {getTranslateCoordinates, validCssSelector} from '../../hsl-utils.js'
import {isForcedOutliers} from '../../session/options.js';
import {left} from "../style/constants.js";

export default function yAxis() {
    var axis = {}

    var _scrollbars
    var _divId

    axis.init = function () {
        return axis
    }

    axis.setDiv = function (divId) {
        _divId = divId
        return axis
    }

    axis.scrollbars = function (scrollbars) {
        _scrollbars = scrollbars
    }

    axis.createContainers = function () {
        const svg = d3.select('.' + _divId)
            .select('.hsl-legend-y')
            .append('svg')
            .attr('id', 'hsl-legend-y-svg')
        svg
            .append('g')
            .attr('id', 'hsl-legend-y-g')
            .attr('transform', 'translate(0, 25)')
        d3.select('.' + _divId)
            .selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-legend-y-g')
        return axis
    }

    axis.updateSize = function (chartHeight, width) {
        const bbox = $('.hsl-legend-y').width()
        d3.select('.' + _divId)
            .select('#hsl-legend-y-svg')
            .attr('width', bbox)
            .attr('height', chartHeight)
        return axis
    }

    axis.clean = function () {
        d3.select('.' + _divId).selectAll('#hsl-legend-y-g').selectAll('*').remove()
    }

    axis.draw = function (narrative, height, entityInteractions, backgroundInteractions) {
        d3.select('.' + _divId)
            .select('#hsl-legend-y-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))
        d3.select('.' + _divId)
            .select('#hsl-legend-y-g')
            .attr('transform', 'translate(' + 0 + ', 25)')

        // DRAW ENTITIES' LABELS
        var introG = d3.select('.' + _divId)
            .selectAll('#hsl-main')
            .select('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions(isForcedOutliers()).filter(d => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', 'intro')
            .attr('id', d => 'intro_' + validCssSelector(d.character.id))
            .on('click', (event, d) => entityInteractions.click(event, 'chart', d.character, 'yDimName', d.character.name))
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('chart', d.character, 'yDimName', d.character.name)
                if (entityMenu) d3.contextMenu(entityMenu)(event)
            })
            .attr('cursor', 'pointer')
            .style('pointer-events', 'visible')
            .attr('transform', function (d) {
                var x = Math.round(d.x)
                var y = Math.round(d.y)
                return 'translate(' + [x, y] + ')'
            })
        introG.append('rect')
            .attr('class', d => 'entityDom_' + validCssSelector(d.character.id))
            .attr('typeDom', 'char')
            .attr('y', -4)
            .attr('x', -4)
            .attr('width', 4)
            .attr('height', 8)
        introG
            .append('text')
            .attr('text-anchor', 'end')
            .attr('y', '4px')
            .attr('x', '-8px')
            .text(d => d.character.name)
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))

        // LEFT RECT
        d3.select('.' + _divId)
            .select('#hsl-legend-y-svg')
            .select('g')
            .selectAll('.intro').remove()
        var introGR = d3.select('.' + _divId)
            .select('#hsl-legend-y-svg')
            .select('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions(isForcedOutliers()).filter(d => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', 'intro')
            .attr('id', d => 'intro_' + validCssSelector(d.character.id))
            .on('click', (event, d) => entityInteractions.click(event, 'chart', d.character, 'yDimName', d.character.name))
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('chart', d.character, 'yDimName', d.character.name)
                if (entityMenu) d3.contextMenu(entityMenu)(event)
            })
            .attr('cursor', 'pointer')
            .style('pointer-events', 'visible')
            .attr('transform', function (d) {
                var x, y
                x = Math.round(d.x)
                y = Math.round(d.y)
                return 'translate(' + [x, y] + ')'
            })
        introGR.append('rect')
            .attr('y', -4)
            .attr('x', -4)
            .attr('width', 4)
            .attr('height', 8)

        introGR
            .append('text')
            .attr('text-anchor', 'end')
            .attr('y', '4px')
            .attr('x', '-8px')
            .text(d => d.character.name)
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))
        return axis
    }

    axis.drawNoData = function (width, height, backgroundInteractions) {

    }

    axis.update = function (narrative, animationDuration) {
        const promises = []
        const transition = d3.select('.' + _divId)
            .selectAll('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions(isForcedOutliers()).filter(d => !d.character.isFake))
            .transition()
            .duration(animationDuration)
            .attr('transform', d => {
                return 'translate(' + [d.x, d.y] + ')'
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }
        const promise_scroll = axis.updateScroll(narrative, animationDuration)
        if (promise_scroll !== undefined) promises.push(promise_scroll)
        return promises
    }

    axis.updateScroll = function (narrative, animationDuration = 0, yLegendWidth = left(), panels = []) {
        var node = d3.select('.' + _divId)
            .selectAll('#hsl-main').node()
        var t = getTranslateCoordinates(node)
        panels.forEach(p => {
            p.prepareScroll(_scrollbars)
        })
        const transition = d3
            .select('.' + _divId)
            .selectAll('#hsl-legend-y-svg')
            .selectAll('.intro')
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d) {
                // TODO: OPTIMIZE THIS
                var xPos = Math.max(d.x + t.x + yLegendWidth, yLegendWidth)
                var yPos = Math.round(d.y)
                var maxYPath = 0
                var path
                // var charPaths = d3.selectAll('#hsl-lines-open-outside-0').selectAll('.link-g-' + d.character.id).selectAll('.link').nodes()
                // charPaths = charPaths.concat(d3.selectAll('#hsl-lines-0').selectAll('.link-g-' + d.character.id + '[active=activated]').selectAll('.link').nodes())
                // charPaths = charPaths.concat(d3.selectAll('#hsl-lines-open-inside-0').selectAll('g.link-' + d.character.id).selectAll('.link').nodes())
                var charPaths = d3.select('.' + _divId)
                    .selectAll('.link-g-' + validCssSelector(d.character.id)) //TODO PERFORMANCE CHOKEPOINT
                    .selectAll('.link')
                    .nodes()
                charPaths.forEach(function (p) {
                    var bbox = p.getBBox() //TODO PERFORMANCE CHOKEPOINT
                    var parent3rd = p.parentNode.parentNode.parentNode
                    var openSceneTranslate = {x: 0, y: 0}
                    // If 3rd grandparent node is not hsl-main, then it's open scene and has additional
                    // translation applied to it that must be considered for path coordinates
                    if (parent3rd.id !== 'hsl-main') {
                        openSceneTranslate = getTranslateCoordinates(parent3rd)
                    }
                    maxYPath = Math.max(maxYPath, bbox.x + bbox.width - openSceneTranslate.x)
                    var startPoint = -t.x
                    if (startPoint <= (bbox.x + bbox.width + openSceneTranslate.x) && startPoint >= bbox.x + openSceneTranslate.x) {
                        var beginning = 0
                        var end = p.getTotalLength() //TODO PERFORMANCE CHOKEPOINT
                        var target = 0
                        var pos
                        while (true) {
                            target = Math.floor((beginning + end) / 2)
                            pos = p.getPointAtLength(target) //TODO PERFORMANCE CHOKEPOINT
                            if ((target === end || target === beginning) && pos.x !== startPoint) {
                                break
                            }
                            if (pos.x + openSceneTranslate.x > startPoint) {
                                end = target
                            } else if (pos.x + openSceneTranslate.x < startPoint) {
                                beginning = target
                            } else {
                                break
                            }
                        }
                        yPos = pos.y + openSceneTranslate.y
                        path = p
                    }
                })
                // When the introduction dissapears because there no more scenes for it
                if (maxYPath < -t.x) {
                    xPos = -2000
                    path = undefined
                }
                if (path !== undefined) {
                    panels.forEach(p => {
                        p.handleScrollLinks(path, yPos, t)
                    })
                }
                d.yDiff = d.y - yPos
                d.xDiff = d.x - xPos
                d.maxYPath = maxYPath
                return 'translate(' + xPos + ',' + yPos + ')'
            })
        if (!transition.empty()) {
            return transition.end()
        } else {
            return undefined
        }
    }

    axis.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3
            .select('.' + _divId)
            .selectAll('.intro')
            .selectAll('text')
            .style('fill', d => {
                const isSelected = data.isEntitySelected(d.character)
                const isProxySelected = data.isEntityProxySelected(d.character)
                const isSelectedEditing = data.isEntitySelectedEditing(d.character)
                const isTerm = d.character.isTerm || d.character.isTracked
                return style.getTextColor(isSelected, isTerm, isProxySelected, isSelectedEditing)
            })
            .style('font-weight', d => {
                const isSelected = data.isEntitySelected(d.character)
                const isProxySelected = data.isEntityProxySelected(d.character)
                const isSelectedEditing = data.isEntitySelectedEditing(d.character)
                return style.getTextFontWeight(isSelected, isProxySelected, isSelectedEditing)
            })
            .style('fill-opacity', d => {
                const isSelected = data.isEntitySelected(d.character)
                const isRelatedSelected = data.isEntityRelatedSelected(d.character)
                const isProxySelected = data.isEntityProxySelected(d.character)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .text(d => {
                const isSelectedEditing = data.isEntitySelectedEditing(d.character)
                if (isSelectedEditing) return '+ ' + d.character.name
                else return d.character.name
            })
        d3
            .select('.' + _divId)
            .selectAll('.intro')
            .selectAll('rect')
            .style('fill-opacity', d => {
                const isSelected = data.isEntitySelected(d.character)
                const isRelatedSelected = data.isEntityRelatedSelected(d.character)
                const isProxySelected = data.isEntityProxySelected(d.character)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
    }

    axis.transitionFilter = function (visibleEntities) {
        const selection = d3.select('.' + _divId)
            .select('#hsl-legend-y-svg')
            .selectAll('.intro')
            .filter(function (d) {
                return visibleEntities.indexOf(d.character.id) < 0
            })
        selection
            .selectAll('text')
            .style('fill-opacity', 0)
        selection
            .selectAll('rect')
            .style('fill-opacity', 0)
    }

    axis.legendWidth = function (narrative) {
        const intros = narrative.introductions(isForcedOutliers())
        var mixIntroX = 2000
        for (var index in intros) {
            var xpos = intros[index].x
            mixIntroX = Math.min(mixIntroX, xpos)
        }
        return mixIntroX
    }

    return axis
}