import * as style from './style/stories.js'
import {getTranslateCoordinates} from '../hsl-utils.js'
import {layout} from "./style/layout.js";
import coordinatedView from "./coordinated-view.js";

export default function yAxis() {
    var axis = {}
    var _coordinatedView
    // TODO: This is a bit ugly
    var _entityInteractions
    var _updateDelay = Date.now()

    axis.init = function () {
        _coordinatedView = coordinatedView()
        return axis
    }

    axis.dataAndSelectors = function (data, uiselectors) {
        _coordinatedView.init(data, uiselectors)
    }

    axis.createContainers = function () {
        const svg = d3.select('.hsl-legend-y')
            .append('svg')
            .attr('id', 'hsl-legend-y-svg')
        svg
            .append('g')
            .attr('id', 'hsl-legend-y-g')
            .attr('transform', 'translate(0, 25)')
        d3
            .selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-legend-y-g')
        _coordinatedView.createContainers()
        return axis
    }

    axis.updateSize = function (chartHeight, width) {
        const bbox = $('.hsl-legend-y').width()
        d3.select('#hsl-legend-y-svg')
            .attr('width', bbox)
            .attr('height', chartHeight)
        return axis
    }

    axis.clean = function () {
        d3.selectAll('#hsl-legend-y-g').selectAll('*').remove()
    }

    axis.draw = function (narrative, height, entityInteractions, backgroundInteractions, geometry) {
        _entityInteractions = entityInteractions
        d3
            .select('#hsl-legend-y-svg')
            .style('background-color', '#f7f7f7')
            .on('click', (event) => backgroundInteractions.click(event))

        d3.select('#hsl-legend-y-g').attr('transform', 'translate(0, 25)')

        // DRAW ENTITIES' LABELS
        var introG = d3.selectAll('#hsl-main')
            .select('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions().filter(d => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', 'intro')
            .attr('id', d => 'intro_' + d.character.id)
            .on('click', (event, d) => entityInteractions.click(event, 'chart', d.character, 'yDimName', d.character.name))
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('chart', d.character, 'yDimName', d.character.name)
                d3.contextMenu(entityMenu)(event)
            })
            .attr('cursor', 'pointer')
            .style('pointer-events', 'visible')
            .attr('transform', function (d) {
                var x = Math.round(d.x)
                var y = Math.round(d.y)
                return 'translate(' + [x, y] + ')'
            })
        introG.append('rect')
            .attr('class', d => 'entityDom_' + d.character.id)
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
            .on('mouseout', () => entityInteractions.mouseOut())

        // LEFT RECT
        d3.select('#hsl-legend-y-svg')
            .select('g')
            .selectAll('.intro').remove()
        var introGR = d3.select('#hsl-legend-y-svg')
            .select('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions().filter(d => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', 'intro')
            .attr('id', d => 'intro_' + d.character.id)
            .on('click', (event, d) => entityInteractions.click(event, 'chart', d.character, 'yDimName', d.character.name))
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('chart', d.character, 'yDimName', d.character.name)
                d3.contextMenu(entityMenu)(event)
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
            .on('mouseout', () => entityInteractions.mouseOut())
        _coordinatedView.draw(narrative, height, entityInteractions, backgroundInteractions, geometry)
        return axis
    }

    axis.drawNoData = function (width, height, backgroundInteractions) {

    }

    axis.update = function (narrative, animationDuration) {
        const transition = d3.selectAll('#hsl-legend-y-g')
            .selectAll('.intro')
            .data(narrative.introductions().filter(d => !d.character.isFake))
            .transition()
            .duration(animationDuration)
            .attr('transform', d => 'translate(' + [d.x, d.y] + ')')
        const promises = [axis.updateScroll(narrative, animationDuration)]
        if (!transition.empty()) {
            // TODO: why this gives an error?
            //promises.push(transition.end())
        }

        return promises
    }
    // TODO THIS IS A HOTFIX FOR PERFORMANCE ISSUES
    axis.updateScrollDelayed = function (narrative, animationDuration) {
        if (Date.now() - _updateDelay > 100) {
            _updateDelay = Date.now()
            axis.updateScroll(narrative, animationDuration)
        }
    }

    axis.updateScroll = function (narrative, animationDuration = 0) {
        const viewMode = _coordinatedView.getViewMode()
        var node = d3.selectAll('#hsl-main').node()
        var t = getTranslateCoordinates(node)
        var yLegendWidth = layout('yAxisSize', viewMode)
        _coordinatedView.closerScene(t)
        const transition = d3
            .selectAll('#hsl-legend-y-svg')
            .selectAll('.intro')
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d) {
                // TODO: OPTIMIZE THIS
                var xPos
                var yPos
                var x = Math.round(d.x)
                if (x + t.x >= 0) {
                    xPos = d.x + t.x + yLegendWidth
                } else {
                    xPos = yLegendWidth
                }
                var y = Math.round(d.y)
                var maxYPath = 0
                var path
                // var charPaths = d3.selectAll('#hsl-lines-open-outside-0').selectAll('.link-g-' + d.character.id).selectAll('.link').nodes()
                // charPaths = charPaths.concat(d3.selectAll('#hsl-lines-0').selectAll('.link-g-' + d.character.id + '[active=activated]').selectAll('.link').nodes())
                // charPaths = charPaths.concat(d3.selectAll('#hsl-lines-open-inside-0').selectAll('g.link-' + d.character.id).selectAll('.link').nodes())
                var charPaths = d3.selectAll('.link-g-' + d.character.id) //TODO PERFORMANCE CHOKEPOINT
                    .selectAll('.link')
                    .nodes()
                charPaths.forEach(function (p) {
                    var bbox = p.getBBox()
                    maxYPath = Math.max(maxYPath, bbox.x + bbox.width)
                    var startPoint = -t.x
                    if (startPoint <= (bbox.x + bbox.width) && startPoint >= bbox.x) {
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
                            if (pos.x > startPoint) {
                                end = target
                            } else if (pos.x < startPoint) {
                                beginning = target
                            } else {
                                break
                            }
                        }
                        yPos = pos.y
                        path = p
                    }
                })
                // When the introduction dissapears because there no more scenes for it
                if (maxYPath < -t.x) {
                    xPos = -2000
                    path = undefined
                }
                if (yPos === undefined) {
                    yPos = y
                    path = undefined
                }
                _coordinatedView.pushLinks(path, yPos, t)

                d.yDiff = d.y - yPos
                d.xDiff = d.x - xPos
                d.maxYPath = maxYPath
                return 'translate(' + xPos + ',' + yPos + ')'
            })
        _coordinatedView.addGeometryMarkers(_entityInteractions)
        if (!transition.empty()) {
            return transition.end()
        } else {
            return undefined
        }
    }

    axis.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3
            .selectAll('.intro')
            .selectAll('text')
            .style('fill', d => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isTerm = (d.character.isTerm)
                return style.getTextColor(isSelected, isTerm)
            })
            .style('font-weight', d => {
                const isSelected = data.isEntitySelected(d.character, selections)
                return style.getTextFontWeight(isSelected)
            })
            .style('fill-opacity', d => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(d.character, selections)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected)
            })
        d3
            .selectAll('.intro')
            .selectAll('rect')
            .style('fill-opacity', d => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(d.character, selections)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected)
            })
        _coordinatedView.updateSelected(data, selections)
    }

    axis.transitionFilter = function (visibleEntities) {
        const selection = d3.select('#hsl-legend-y-svg')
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
        const intros = narrative.introductions()
        var mixIntroX = 2000
        for (var index in intros) {
            var xpos = intros[index].x
            mixIntroX = Math.min(mixIntroX, xpos)
        }
        return mixIntroX
    }

    return axis.init()
}