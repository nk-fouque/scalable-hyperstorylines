import * as style from "../style/stories.js";
import {validCssSelector} from "../../hsl-utils.js";
import {getMaxWiggle} from "../../session/options.js";

export function updateSelected(data, selections) {
    updateSelectedCharts(data, selections)
}

function updateSelectedCharts(data, selections) {
    updateSelectedStorylinesLabel(data, selections)
    updateSelectedLines(data, selections)
    updateSelectedScenes(data, selections)
    updateSelectedYAxis(data, selections)
}

function updateSelectedStorylinesLabel(data, selections) {
    const isSelectionActive = data.isSelectionActive()
    d3
        .selectAll('.hsl-storyline-label')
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
}

function updateSelectedLines(data, selections) {
    const div = d3
    const isSelectionActive = data.isSelectionActive()
    const maxSize = data.getMaxAggrSize()
    const maxWiggle = getMaxWiggle()
    div.selectAll('.link, .link-inner')
        .style('opacity', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character)
            const isHybrid = d.hybridLink && !d.character.isTracked
            return style.getLineOpacity(
                isSelectionActive,
                isSelected,
                isRelatedSelected,
                isHybrid
            )
        })
        .style('stroke', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isTerm = (d.character.isTerm || d.character.isTracked)
            const hasColor = data.isAppearanceColored(d.target)
            var wiggle = false
            if (d.source.scene && d.target.scene) {
                wiggle = Math.abs(d.source.scene.y - d.target.scene.y) > maxWiggle && !data.isEntityFiltered(d.character) && !d.character.aggr
            }
            return style.getLineColor(isSelected, isTerm, hasColor, wiggle)
        })
        .style('stroke-width', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isTerm = (d.character.isTerm || d.character.isTracked)
            const hasColor = data.isAppearanceColored(d.target)
            const aggrSize = data.getAggrSize(d.character)
            return style.getLineStrokeWidth(isSelected, isTerm, hasColor, aggrSize, maxSize, d.character.aggr)
        })
    var toRaise = div.select('#hsl-lines-0')
        .selectAll('.link-g')
        .filter((d) => {
            return data.isEntitySelected(d.character)
        })
    toRaise.raise()
    toRaise = div.select('#hsl-lines-open-outside-0')
        .selectAll('.linkG')
        .filter((d) => {
            return data.isEntitySelected(d.character)
        })
    toRaise.raise()
}

function updateSelectedYAxis(data, selections) {
    const isSelectionActive = data.isSelectionActive()
    d3
        .selectAll('.intro')
        .selectAll('text')
        .style('fill', d => {
            const isSelected = data.isEntitySelected(d.character)
            const isSelectedEditing = data.isEntitySelectedEditing(d.character)
            const isProxySelected = data.isEntityProxySelected(d.character)
            const isTerm = (d.character.isTerm || d.character.isTracked)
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
        .selectAll('.intro')
        .selectAll('rect')
        .style('fill-opacity', d => {
            const isSelected = data.isEntitySelected(d.character)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character)
            const isProxySelected = data.isEntityProxySelected(d.character)
            return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
        })
}

function updateSelectedScenes(data, selections) {
    // TODO: THE UPDATE OF THE OPEN SCENES SHOULD BE SOMEWHERE ELSE
    // TODO: KNOWING WHEN IF THERE ARE LEVELS TO IGNORE SHOULD NOT BE HERE
    const isXDimAggr = selections.serialized.x.aggr !== undefined

    const isSelectionActive = data.isSelectionActive()
    const div = d3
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
            const isSelected = data.isEntitySelected(d.properties.node)
            return style.getSceneCircleFillColor(isSelected)
        })
        .style('fill-opacity', (d) => {
            //if (d.properties.highlighted) return 1
            const isSelected = data.isEntitySelected(d.properties.node)
            const isRelatedSelected = data.isEntityRelatedSelected(d.properties.node)
            const isProxySelected = data.isEntityProxySelected(d.properties.node)
            return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
        })
        .style('stroke-opacity', d => {
            if (d.properties.highlighted) return 'red'
            const isSelected = data.isEntitySelected(d.properties.node)
            const isRelatedSelected = data.isEntityRelatedSelected(d.properties.node)
            const isProxySelected = data.isEntityProxySelected(d.properties.node)
            return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
        })
        .style('stroke-width', (d) => {
            if (d.properties.highlighted) return '3'
            const isSelected = data.isEntitySelected(d.properties.node)
            const isRelatedSelected = data.isEntityRelatedSelected(d.properties.node)
            if (isSelectionActive && isSelected) return 3
            return 1
        })
        .style('fill', (d) => {
            const hasColor = data.isEntityColored(d.properties.node)
            const isSelected = data.isEntitySelected(d.properties.node)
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
            d[selections.displays['cluster-glyph'].id].forEach(l => {
                d3
                    .select('#mini-viz-' + validCssSelector(d.id))
                    .selectAll('path#' + validCssSelector(l.id))
                    .style('fill', (p) => {
                        const hasColor = data.isEntityColored(p.properties.node)
                        const isSelected = data.isEntitySelected(p.properties.node)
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
            const isSelected = data.isEntitySelected(d.character)
            const isSceneSelected = data.isSceneSelected(d.scene, selections)
            if (isSceneSelected) {
                return style.getSceneCircleRadius(isSelected)
            } else {
                return style.getSceneCircleRadius(false)
            }

        })
        .style('stroke', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isTerm = d.isTerm || d.isTracked
            return style.getSceneCircleFillColor(isSelected, isTerm)
        })
        .style('fill', (d) => {

            const isSceneSelected = data.isSceneSelected(d.scene, selections)
            if (isSceneSelected) {
                return style.getSceneCircleStrokeColor()
            } else {
                const isSelected = data.isEntitySelected(d.character)
                const isTerm = d.isTerm || d.isTracked
                return style.getSceneCircleFillColor(isSelected, isTerm)
            }

        })
        .style('opacity', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character)
            return style.getSceneCircleOpacity(
                isSelectionActive,
                isSelected,
                isRelatedSelected,
            )
        })
        .style('stroke-width', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            return style.getSceneRectStrokeWidth(isSelected)
        })
        .style('pointer-events', 'none')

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
        .attr('r', (d) => style.getSceneCircleRadius(data.isEntitySelected(d.character)))
        .style('stroke', style.getSceneCircleStrokeColor())
        .style('fill', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            return style.getSceneCircleFillColor(isSelected)
        })
        .style('opacity', (d) => {
            const isSelected = data.isEntitySelected(d.character)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character)
            const isProxySelected = data.isEntityProxySelected(d.character)
            return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
        })
        .style('pointer-events', 'none')
    // OPEN SCENES INNER TEXT
    div.selectAll('.openStoryContainer')
        .selectAll('.scene-nested')
        .selectAll('text')
        .style('fill', (d) => {
            if (isXDimAggr) {
                const isSelected = data.isEntitySelected(d.keyEntity)
                const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                return style.getTextColor(isSelected, false, isProxySelected)
            } else {
                const isSelected = data.isEntitySelected(d.keyEntityZ)
                const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                return style.getTextColor(isSelected, false, isProxySelected)
            }
        })
        .style('font-weight', (d) => {
            if (isXDimAggr) {
                const isSelected = data.isEntitySelected(d.keyEntity)
                const isProxySelected = data.isEntityProxySelected(d.keyEntity)
                return style.getTextFontWeight(isSelected, isProxySelected)
            } else {
                const isSelected = data.isEntitySelected(d.keyEntityZ)
                const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
                return style.getTextFontWeight(isSelected, isProxySelected)
            }
        })
    // OPEN SCENES INNER AXIS
    div.selectAll('g.open-scene')
        .selectAll('.xDimLegend')
        .selectAll('text')
        .style('fill', (d) => {
            const isSelected = data.isEntitySelected(d.keyEntityZ)
            const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
            return style.getTextColor(isSelected, false, isProxySelected)
        })
        .style('font-weight', (d) => {
            const isSelected = data.isEntitySelected(d.keyEntityZ)
            const isProxySelected = data.isEntityProxySelected(d.keyEntityZ)
            return style.getTextFontWeight(isSelected, isProxySelected)
        })
    return scenesDiv
}