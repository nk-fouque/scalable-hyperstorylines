import * as style from "../style/stories.js";
import {cleanName} from "../../hsl-utils.js";
import {getLineOpacity} from "../style/stories.js";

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
            const isSelected = data.isEntitySelected(d, selections)
            const isTerm = (d.isTerm)
            const isProxySelected = data.isEntityProxySelected(d)
            return style.getTextColor(isSelected, isTerm, isProxySelected)
        })
        .style('font-weight', (d) => {
            const isSelected = data.isEntitySelected(d, selections)
            const isProxySelected = data.isEntityProxySelected(d)
            return style.getTextFontWeight(isSelected, isProxySelected)
        })
        .style('fill-opacity', (d) => {
            const isSelected = data.isEntitySelected(d, selections)
            const isRelatedSelected = data.isEntityRelatedSelected(d, selections)
            const isProxySelected = data.isEntityProxySelected(d)
            return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected)
        })
}

function updateSelectedLines(data, selections) {
    const div = d3
    const isSelectionActive = data.isSelectionActive()
    const maxSize = data.getMaxAggrSize()
    div.selectAll('.link')
        .style('opacity', (d) => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isRelatedSelected = data.isEntityRelatedSelected(
                d.character,
                selections,
            )
            return style.getLineOpacity(
                isSelectionActive,
                isSelected,
                isRelatedSelected,
            )
        })
        .style('stroke', (d) => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isTerm = (d.character.isTerm)
            const hasColor = data.isAppearanceColored(d.target)
            return style.getLineColor(isSelected, isTerm, hasColor)
        })
        .style('stroke-width', (d) => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isTerm = (d.character.isTerm)
            const hasColor = data.isAppearanceColored(d.target)
            const aggrSize = d.character.aggregated_nodes_ids.length
            return style.getLineStrokeWidth(isSelected, isTerm, hasColor, aggrSize, maxSize)
        })
    var toRaise = div.select('#hsl-lines-0')
        .selectAll('.link-g')
        .filter((d) => {
            return data.isEntitySelected(d.character, selections)
        })
    toRaise.raise()
    toRaise = div.select('#hsl-lines-open-outside-0')
        .selectAll('.linkG')
        .filter((d) => {
            return data.isEntitySelected(d.character, selections)
        })
    toRaise.raise()
}

function updateSelectedYAxis(data, selections) {
    const isSelectionActive = data.isSelectionActive()
    d3
        .selectAll('.intro')
        .selectAll('text')
        .style('fill', d => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isSelectedEditing = data.isEntitySelectedEditing(d.character)
            const isProxySelected = data.isEntityProxySelected(d.character)
            const isTerm = (d.character.isTerm)
            return style.getTextColor(isSelected, isTerm, isProxySelected, isSelectedEditing)
        })
        .style('font-weight', d => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isProxySelected = data.isEntityProxySelected(d.character)
            const isSelectedEditing = data.isEntitySelectedEditing(d.character)
            return style.getTextFontWeight(isSelected, isProxySelected, isSelectedEditing)
        })
        .style('fill-opacity', d => {
            const isSelected = data.isEntitySelected(d.character, selections)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character, selections)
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
            const isSelected = data.isEntitySelected(d.character, selections)
            const isRelatedSelected = data.isEntityRelatedSelected(d.character, selections)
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
                    .select('#mini-viz-' + d.id)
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
        .style('pointer-events', 'none')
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