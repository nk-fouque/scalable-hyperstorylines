import * as style from '../style/stories.js'
import * as sceneStyle from '../style/scenes.js'
import {cleanName, validCssSelector} from "../../hsl-utils.js";

export default function scenes() {
    var scenes = {}
    var _divId

    scenes.setDiv = function (divId) {
        _divId = divId
    }

    scenes.createContainers = function (level) {
        d3.select('.' + _divId)
            .select('#hsl-main')
            .append('g')
            .attr('id', 'hsl-scenes-' + level)
    }

    scenes.createContainersOpenScenes = function (level) {
        d3.select('.' + _divId)
            .select('#hsl-main')
            .append('g')
            .attr('id', 'hsl-scenes-open-' + level)
    }

    scenes.draw = function (narrative, scenesInteractions, entityInteractions, geometry) {
        drawLayer0(narrative)
        drawLayer1(narrative, scenesInteractions, entityInteractions, geometry)
        return scenes
    }

    scenes.clean = function () {
        const div = d3.select('.' + _divId)
        div.select('#hsl-scenes-0').selectAll('*').remove()
        div.select('#hsl-scenes-1').selectAll('*').remove()
        div.select('#hsl-scenes-open-0').selectAll('*').remove()
        div.select('#hsl-scenes-open-1').selectAll('*').remove()
        return scenes
    }

    scenes.update = function (narrative, animationDuration) {
        const mode = narrative.getMode()
        const promises = []
        const div = d3.select('.' + _divId)
        var transition = div
            .selectAll('#hsl-scenes-0')
            .selectAll('.scene')
            .data(narrative.scenes().filter((d) => !d.isFake))
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d) {
                var x, y
                x = Math.round(d.x) + sceneStyle.leftPadding(mode)
                if (d.offsetY) {
                    y = Math.round(d.y) + 0.5 + d.offsetY
                } else {
                    y = Math.round(d.y) + 0.5
                }
                return 'translate(' + [x, y] + ')'
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = div
            .selectAll('#hsl-scenes-1')
            .selectAll('.scene')
            .data(narrative.scenes().filter((d) => !d.isFake))
            .transition()
            .duration(animationDuration)
            .attr('transform', function (d) {
                var x, y
                x = Math.round(d.x) + sceneStyle.leftPadding(mode)
                if (d.offsetY) {
                    y = Math.round(d.y) + 0.5 + d.offsetY
                } else {
                    y = Math.round(d.y) + 0.5
                }
                return 'translate(' + [x, y] + ')'
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = div
            .selectAll('#hsl-scenes-1')
            .selectAll('.open-scene')
            .transition()
            .duration(animationDuration)
            .attr('transform', (d) => 'translate(' + (d.x + 5 + sceneStyle.leftPadding(mode)) + ',' + d.y + ')')
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        return promises
    }

    scenes.updateSelected = function (data, selections) {
        // TODO: THE UPDATE OF THE OPEN SCENES SHOULD BE SOMEWHERE ELSE
        // TODO: KNOWING WHEN IF THERE ARE LEVELS TO IGNORE SHOULD NOT BE HERE
        const isXDimAggr = selections.aggr.x !== 'aggr_default'

        const isSelectionActive = data.isSelectionActive()
        const div = d3.select('.' + _divId)
        const scenesDiv = div.selectAll('.scene')
        // CLOSED SCENES
        scenesDiv.selectAll('.sceneRect')
            .style('stroke', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
        scenesDiv
            .selectAll('.mini-viz-parent')
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacityGlyph(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })

        // OPEN SCENES INNER MARKERS
        scenesDiv
            .selectAll('.mini-viz')
            .selectAll('path')
            .style('stroke', (d) => {
                if (d.properties.highlighted) return 'red'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                return style.getSceneCircleFillColor(isSelected)
            })
            .style('fill-opacity', (d) => {
                //if (d.properties.highlighted) return 1
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(d.properties.node, selections)
                const isProxySelected = data.isEntityProxySelected(d.properties.node)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .style('stroke-opacity', d => {
                if (d.properties.highlighted) return 'red'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(d.properties.node, selections)
                const isProxySelected = data.isEntityProxySelected(d.properties.node)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .style('stroke-width', (d) => {
                if (d.properties.highlighted) return '3'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                if (isSelectionActive && isSelected) return 3
                return 1
            })
            .style('fill', (d) => {
                const hasColor = data.isEntityColored(d.properties.node)
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                return style.getGlyphColor(false, isSelected, hasColor)
            })
        scenesDiv
            .selectAll('.mini-viz')
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacityGlyph(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .each(d => {
                d[selections.displays['cluster-glyph'].name].forEach(l => {
                    d3
                        .select('#mini-viz-' + validCssSelector(d.id))
                        .selectAll('path#' + cleanName(l.name))
                        .style('fill', (p) => {
                            const hasColor = data.isEntityColored(p.properties.node)
                            const isSelected = data.isEntitySelected(p.properties.node, selections)
                            return style.getGlyphColor(true, isSelected, hasColor)
                        })
                        .style('stroke', '#252525')
                    l.isInScene = true
                })
            })
        scenesDiv
            .selectAll('text')
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })


        scenesDiv
            .selectAll('.appearance')
            .attr('r', d => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isSceneSelected = data.isSceneSelected(d.scene, selections)
                if (isSceneSelected) {
                    return style.getSceneCircleRadius(isSelected)
                } else {
                    return style.getSceneCircleRadius(false)
                }

            })
            .style('stroke', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                return style.getSceneCircleFillColor(isSelected, d.isTerm)
            })
            .style('fill', (d) => {

                const isSceneSelected = data.isSceneSelected(d.scene, selections)
                if (isSceneSelected) {
                    return style.getSceneCircleStrokeColor()
                } else {
                    const isSelected = data.isEntitySelected(d.character, selections)
                    const isTerm = (d.character.node_type === 'term')
                    return style.getSceneCircleFillColor(isSelected, isTerm)
                }

            })
            .style('opacity', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.character,
                    selections,
                )
                return style.getSceneCircleOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-width', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
        // OPEN RECTANGLE OF THE ORIGINAL SCENES
        div.selectAll('.open-scene')
            .selectAll('.openRectScene')
            .style('stroke', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })

        scenesDiv
            .selectAll('.scene-no-cluster')
            .style('stroke', '#f0f0f0')
        // INNER SCENES RECTANGLES
        div.selectAll('.open-scene')
            .selectAll('.openStoryContainer')
            .selectAll('.scene')
            .selectAll('.sceneRect')
            .style('stroke', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('opacity', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                const isRelatedSelected = data.isSceneRelatedSelected(d)
                const isProxySelected = data.isSceneProxySelected(d)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = data.isSceneSelected(d, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
        // OPEN SCENES INNER MARKERS
        div.selectAll('.openStoryContainer')
            .selectAll('.appearance')
            .attr('r', (d) => style.getSceneCircleRadius(data.isEntitySelected(d.character, selections)))
            .style('stroke', style.getSceneCircleStrokeColor())
            .style('fill', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                return style.getSceneCircleFillColor(isSelected)
            })
            .style('opacity', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(d.character, selections)
                const isProxySelected = data.isEntityProxySelected(d.character)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
            })
        // OPEN SCENES INNER TEXT
        div.selectAll('.openStoryContainer')
            .selectAll('.scene-nested')
            .selectAll('text')
            .style('fill', (d) => {
                if (isXDimAggr) {
                    const isSelected = data.isEntitySelected(d.keyEntity, selections)
                    const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                    return style.getTextColor(isSelected, false, isProxySelected)
                } else {
                    const isSelected = data.isEntitySelected(d.keyEntityZ, selections)
                    const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                    return style.getTextColor(isSelected, false, isProxySelected)
                }
            })
            .style('font-weight', (d) => {
                if (isXDimAggr) {
                    const isSelected = data.isEntitySelected(d.keyEntity, selections)
                    const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                    return style.getTextFontWeight(isSelected, isProxySelected)
                } else {
                    const isSelected = data.isEntitySelected(d.keyEntityZ, selections)
                    const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                    return style.getTextFontWeight(isSelected, isProxySelected)
                }
            })
        // OPEN SCENES INNER AXIS
        div.selectAll('g.open-scene')
            .selectAll('.xDimLegend')
            .selectAll('text')
            .style('fill', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntityZ, selections)
                const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                return style.getTextColor(isSelected, false, isProxySelected)
            })
            .style('font-weight', (d) => {
                const isSelected = data.isEntitySelected(d.keyEntityZ, selections)
                const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                return style.getTextFontWeight(isSelected, isProxySelected)
            })
        return scenesDiv
    }

    scenes.transitionFilter = function (visibleEntities) {
        const div = d3.select('.' + _divId)
        // SCENES
        var selection = div.selectAll('.scene').filter(function (d) {
            var flag = false
            d.characters.forEach(function (element) {
                if (visibleEntities.indexOf(element.id) >= 0) {
                    flag = true
                }
            })
            return !flag
        })
        selection.selectAll('rect').style('opacity', 0)

        selection.selectAll('text').style('opacity', 0)
        // RELATIONSHIPS INNER MARKERS
        div.selectAll('.scene')
            .selectAll('.appearance')
            .filter(function (d) {
                if (!d.character) return false
                return visibleEntities.indexOf(d.character.id) < 0
            })
            .style('opacity', 0)
        return scenes
    }

    function drawLayer0(narrative) {
        const mode = narrative.getMode()
        const sceneG = d3.select('.' + _divId)
            .select('#hsl-scenes-0')
            .selectAll('.scene')
            .data(narrative.scenes().filter((d) => !d.isFake))
            .enter()
            .append('g')
            .attr('class', 'scene')
            .attr('id', (d) => 'scene_' + validCssSelector(d.id))
            .attr('transform', function (d) {
                var x, y
                x = Math.round(d.x) + sceneStyle.leftPadding(mode)
                if (d.offsetY) {
                    y = Math.round(d.y) + 0.5 + d.offsetY
                } else {
                    y = Math.round(d.y) + 0.5
                }
                return 'translate(' + [x, y] + ')'
            })
        if (mode !== 'cluster-glyph') {
            sceneG
                .append('text')
                .attr('class', 'nNested')
                .text((d) => {
                    if (d.nNested > 1) {
                        return d.nNested
                    } else {
                        return ''
                    }
                })
                .attr('transform', 'translate(-5, -3)')
        }
        sceneG
            .append('rect')
            .attr('x', sceneStyle.whiteRectangleX(mode))
            .attr('y', sceneStyle.whiteRectangleY(mode))
            .attr('width', sceneStyle.whiteRectangleWidth(mode))
            .attr('height', (d) => sceneStyle.whiteRectangleHeight(mode, d.height))
            .attr('rx', 3)
            .attr('ry', 3)
            .style('fill', '#f7f7f7')
            .style('stroke', 'none')
            .style('opacity', 0.7)
    }

    function drawLayer1(narrative, scenesInteractions, entityInteractions, geometry) {
        const mode = narrative.getMode()
        const sceneG = d3.select('.' + _divId)
            .select('#hsl-scenes-1')
            .selectAll('.scene')
            .data(narrative.scenes().filter((d) => !d.isFake))
            .enter()
            .append('g')
            .attr('class', 'scene')
            .attr('id', (d) => 'scene_' + validCssSelector(d.id))
            .attr('transform', function (d) {
                var x, y
                x = Math.round(d.x) + sceneStyle.leftPadding(mode)
                if (d.offsetY) {
                    y = Math.round(d.y) + 0.5 + d.offsetY
                } else {
                    y = Math.round(d.y) + 0.5
                }
                return 'translate(' + [x, y] + ')'
            })
        drawRelationshipsContainers(sceneG, scenesInteractions, mode, entityInteractions, geometry)
        drawRelationshipsInnerMarkers(sceneG, mode)
        return scenes
    }

    function drawRelationshipsContainers(sceneG, scenesInteractions, mode, entityInteractions, geometry) {
        var sceneRect = sceneG
            .append('rect')
            .attr('class', (d) => 'sceneRect childScene_' + validCssSelector(d.id))
            .attr('id', (d) => 'sceneRect_' + validCssSelector(d.id))
            .attr('sceneId', (d) => validCssSelector(d.id))
            .attr('width', sceneStyle.sceneWidth(mode))
            .attr('height', (d) => sceneStyle.sceneHeight(mode, d.height))
            .attr('y', 0)
            .attr('x', sceneStyle.sceneRectangleX(mode))
            .attr('rx', 3)
            .attr('ry', 3)
            .style('fill', 'white')
            .style('fill-opacity', 1)
            .style('stroke-dasharray', (d) => {
                if (d.nNested > 0) {
                    return null
                } else {
                    return '3, 3'
                }
            })
            .style('cursor', 'pointer')
            .style('pointer-events', 'visible')
            .on('click', (event, d) => scenesInteractions.click(event, d, mode))

        if (mode === 'cluster-glyph') {
            geometry = geometry['cluster-glyph']
            sceneG
                .append('text')
                .attr('class', 'nNested')
                .text((d) => {
                    if (d.nNested > 1) {
                        return d.nNested
                    } else {
                        return ''
                    }
                })
                .attr('transform', 'translate(' + (sceneStyle.sceneWidth(mode) / 2) + ',-6)')

            const size = sceneStyle.sceneWidth(mode) - 5;

            var groupLower, groupHigher, svgPath
            if (geometry.type === 'geojson') {
                var projection = d3.geoMercator()
                    .rotate([0, 0, geometry.rotation])
                    .fitExtent([[5, 5], [size, size]], geometry.content);
                svgPath = d3.geoPath().projection(projection)
                groupLower = geometry.content.features.filter(f => f.properties.hierarchical_level === 'child')
                groupHigher = geometry.content.features.filter(f => f.properties.hierarchical_level === 'parent')
            } else {
                groupLower = geometry.content.features.filter(f => f.properties.hierarchical_level === 'child')
                groupHigher = geometry.content.features.filter(f => f.properties.hierarchical_level === 'parent')
                svgPath = function (path) {
                    return path
                }
            }

            const miniViz = sceneG
                .append('g')
                .attr('class', 'mini-viz')
                .attr('id', (d) => {
                    return 'mini-viz-' + validCssSelector(d.id)
                })
            miniViz
                .selectAll('path')
                .data(groupLower)
                .enter()
                .append('path')
                .attr('d', svgPath)
                .attr('id', d => cleanName(d.properties.name))
                .style('stroke', style.getLineColor())
                .attr('stroke-width', '1px')
                .style('stroke-dasharray', 2)
                .style('fill', style.getGlyphColor(false))
                .style('cursor', 'pointer')
                .style('pointer-events', 'visible')
                .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.properties.name))
                .on('mouseout', () => entityInteractions.mouseOut())
                .on('click', (event, d) => {
                    entityInteractions.click(event, 'mini', d.properties.node, 'zDim', d.properties.name)
                    d3.select(event.target).raise()
                })
                .on('contextmenu', (event, d) => {
                    const entityMenu = entityInteractions.contextMenu('mini', d.properties.node, 'zDim', d.properties.name)
                    d3.contextMenu(entityMenu)(event, d)
                })

            const miniVizParent = sceneG
                .append('g')
                .attr('class', 'mini-viz-parent')
                .attr('id', (d) => {
                    return 'mini-viz-parent-' + validCssSelector(d.id)
                })
            miniVizParent
                .selectAll('path')
                .data(groupHigher)
                .enter()
                .append('path')
                .attr('d', svgPath)
                .style('stroke', d => d.properties.color)
                .style('stroke', '#000')
                .style('stroke-width', '2px')
                .style('fill', 'none')
                .style('fill-opacity', 0)
                .style('stroke-opacity', 1)
                .style('pointer-events', 'none')

            // sceneG
            //     .each(d => {
            //         d[geometry.name].forEach(l => {
            //             console.log(l)
            //             d3
            //                 .select('#mini-viz-' + d.id)
            //                 .selectAll('path#' + cleanName(l.name))
            //                 .style('fill', style.getGlyphColor(true))
            //                 .style('stroke', '#252525')
            //             l.isInScene = true
            //         })
            //     })
        }

        return sceneRect
    }

    function drawRelationshipsInnerMarkers(sceneG, mode) {
        if (mode === 'cluster-glyph') {
            // LEFT
            sceneG
                .append('rect')
                .attr('class', 'sceneRect')
                .attr('x', -8)
                .attr('y', d => (sceneStyle.sceneHeight(mode, d.height) / 2) - ((d.appearances.length * 25) / 2))
                .attr('width', 7)
                .attr('height', d => ((d.appearances.length) * 25) + 25)
                .style('fill', 'white')
                .style('stroke', 'grey')
                .attr('rx', 3)
                .attr('ry', 3)

            sceneG
                .selectAll('.appearanceLeft')
                .data((d) => d.appearances)
                .enter()
                .append('circle')
                .attr('class', 'appearance appearanceLeft')
                .attr('id', (d) => 'sceneCircle_' + validCssSelector(d.character.id))
                .attr('parentScene', (d) => {
                    return d.scene.id
                })
                .attr('typeDom', 'scene')
                .attr('cx', '-5px')
                .attr('cy', (d) => d.y)
                .attr('r', 4)

            // RIGHT
            sceneG
                .append('rect')
                .attr('class', 'sceneRect')
                .attr('x', sceneStyle.sceneWidth(mode))
                .attr('y', d => (sceneStyle.sceneHeight(mode, d.height) / 2) - ((d.appearances.length * 25) / 2))
                .attr('width', 7)
                .attr('height', d => ((d.appearances.length) * 25) + 25)
                .style('fill', 'white')
                .style('stroke', 'grey')
                .attr('rx', 3)
                .attr('ry', 3)
            sceneG
                .selectAll('.appearanceRight')
                .data((d) => d.appearances)
                .enter()
                .append('circle')
                .attr('class', 'appearance appearanceRight')
                .attr('id', (d) => 'sceneCircle_' + validCssSelector(d.character.id))
                .attr('parentScene', (d) => {
                    return d.scene.id
                })
                .attr('typeDom', 'scene')
                .attr('cx', sceneStyle.sceneWidth(mode) + 4)
                .attr('cy', (d) => d.y)
                .attr('r', 4)
        } else {
            sceneG
                .selectAll('.appearance')
                .data((d) => d.appearances)
                .enter()
                .append('circle')
                .attr(
                    'class',
                    (d) =>
                        'appearance' +
                        ' childScene_' +
                        validCssSelector(d.scene.id) +
                        ' entityDom_' +
                        validCssSelector(d.character.id),
                )
                .attr('id', (d) => 'sceneCircle_' + validCssSelector(d.character.id))
                .attr('parentScene', (d) => d.scene.id)
                .attr('typeDom', 'scene')
                .attr('cx', 0)
                .attr('cy', (d) => d.y)
        }
    }

    return scenes
}
