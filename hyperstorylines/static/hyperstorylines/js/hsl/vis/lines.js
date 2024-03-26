import * as style from './style/stories.js'
import sceneStyle, {sceneStyle_map_glyph} from './style/scenes.js'
import {getLinkGroupId} from '../hsl-utils.js'
import {updateExtraLinks} from './nestedlines.js'

export default function lines() {
    var lines = {}

    // CREATE CONTAINERS
    lines.createContainers = function (level) {
        d3.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-' + level)
        d3.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-open-outside-' + level)
    }
    lines.createContainersOpenScenes = function (level) {
        d3.select('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-open-inside-' + level)
    }

    // DRAW
    lines.draw = function (narrative, entityInteractions) {
        drawLayer0(narrative, entityInteractions)
        drawLayer1(narrative, entityInteractions)
    }

    lines.draw_map_glyph = function (narrative, entityInteractions) {
        drawLayer0(narrative, entityInteractions)
        drawLayer1_map_glyph(narrative, entityInteractions)
    }

    function drawLayer0(narrative, entityInteractions) {
        var linkG = d3
            .select('#hsl-lines-0')
            .selectAll('.link-g')
            .data(narrative.links().filter((d) => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', (d) => 'link-g link-g-' + d.character.id)
            .attr('id', (d, i) => getLinkGroupId(d, i))
            .attr('active', 'activated')

        linkG
            .append('path')
            .attr('class', 'link')
            .attr('d', narrative.link())
            .style('fill', 'none')
            .style('stroke-width', '3px')
            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('click', (d) =>
                entityInteractions.click('chart', d.character, 'yDimLine'),
            )
            .on('mouseover', (d) => entityInteractions.mouseOver(d.character.name))
            .on('mouseout', (d) => entityInteractions.mouseOut())
    }

    function drawLayer1(narrative, entityInteractions) {
        // GROUP
        var linkG = d3
            .select('#hsl-lines-1')
            .selectAll('.link-g')
            .data(narrative.links().filter((d) => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', (d) => 'link-g link-g-' + d.character.id)
            .attr('id', (d, i) => getLinkGroupId(d, i))
            .attr('active', 'activated')

        // MASK
        var mask = linkG
            .append('clipPath')
            .attr('id', (d, i) => 'mask-' + getLinkGroupId(d, i))
        // SOURCE
        mask
            .append('rect')
            .attr('id', 'source')
            .attr('x', (d) => {
                const x0 = d.source.scene ? d.source.scene.x + d.source.x : d.source.x
                return x0
            })
            .attr('y', (d) => {
                const y0 = d.source.scene ? d.source.scene.y + d.source.y : d.source.y
                return y0 - 20
            })
            .attr('width', 6)
            .attr('height', 40)
        // TARGET
        mask
            .append('rect')
            .attr('id', 'target')
            .attr('x', (d) => {
                const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
                return x1 - sceneStyle('sceneWidth') - 6
            })
            .attr('y', (d) => {
                const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
                return y1 - 20
            })
            .attr('width', 6)
            .attr('height', 40)
        // PATH
        linkG
            .append('path')
            .attr('class', 'link')
            .attr('d', narrative.link())
            .attr('clip-path', (d, i) => {
                return 'url(#mask-' + getLinkGroupId(d, i) + ')'
            })
            .style('stroke', 'red')
            .style('opacity', 1)
            .style('fill', 'none')
            .style('stroke-width', '3px')
    }

    function drawLayer1_map_glyph(narrative, entityInteractions) {
        console.log(narrative.links())
        // GROUP
        var linkG = d3
            .select('#hsl-lines-1')
            .selectAll('.link-g')
            .data(narrative.links().filter((d) => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', (d) => 'link-g link-g-' + d.character.id)
            .attr('id', (d, i) => getLinkGroupId(d, i))
            .attr('active', 'activated')

        // MASK
        var mask = linkG
            .append('clipPath')
            //.append('g')
            .attr('id', (d, i) => 'mask-' + getLinkGroupId(d, i))
        const size = sceneStyle_map_glyph('sceneWidth') + sceneStyle_map_glyph('leftPadding') - 5
        // SOURCE
        mask
            .append('rect')
            .attr('id', 'source')
            .attr('x', (d) => {
                const x0 = d.source.scene ? d.source.scene.x + d.source.x + size : d.source.x
                return x0 - 5 + sceneStyle_map_glyph('leftPadding')
            })
            .attr('y', (d) => {
                const y0 = d.source.scene ? d.source.scene.y + d.source.y : d.source.y
                return y0 - 100
            })
            //.attr('width', 6)
            //.attr('height', 40)
            .attr('width', 20)
            .attr('height', 200)
            .style('fill', 'green')
        // TARGET
        mask
            .append('rect')
            .attr('id', 'target')
            .attr('x', (d) => {
                const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
                return x1 + sceneStyle_map_glyph('leftPadding') - 30
            })
            .attr('y', (d) => {
                const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
                return y1 - 100
            })
            .attr('width', 20)
            .attr('height', 200)
            .style('fill', 'pink')

        // PATH
        linkG
            .append('path')
            .attr('class', 'link')
            .attr('d', narrative.link())
            .attr('clip-path', (d, i) => {
                return 'url(#mask-' + getLinkGroupId(d, i) + ')'
            })
            .style('stroke', 'red')
            .style('opacity', 1)
            .style('fill', 'none')
            .style('stroke-width', '3px')
    }

    // UPDATE
    lines.update = function (narrative, animationDuration, select) {
        const promises = []
        var transition
        // LAYER 0
        var linksGroups = d3
            .selectAll('#hsl-lines-0')
            .selectAll('.link-g')
            .data(narrative.links().filter((d) => !d.character.isFake))
        transition = linksGroups
            .selectAll('.link')
            .transition()
            .duration(animationDuration)
            .attr('d', narrative.link())
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        // LAYER 1
        linksGroups = d3
            .selectAll('#hsl-lines-1')
            .selectAll('.link-g')
            .data(narrative.links().filter((d) => !d.character.isFake))
        const mask = linksGroups.selectAll('clipPath')
        transition = mask
            .select('#source')
            .transition()
            .duration(animationDuration)
            .attr('x', (d) => {
                const x0 = d.source.scene ? d.source.scene.x + d.source.x : d.source.x
                return x0
            })
            .attr('y', (d) => {
                const y0 = d.source.scene ? d.source.scene.y + d.source.y : d.source.y
                return y0 - 20
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }
        transition = mask
            .select('#target')
            .transition()
            .duration(animationDuration)
            .attr('x', (d) => {
                const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
                return x1 - sceneStyle('sceneWidth') - 6
            })
            .attr('y', (d) => {
                const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
                return y1 - 20
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = linksGroups
            .selectAll('.link')
            .transition()
            .duration(animationDuration)
            .attr('d', narrative.link())
        promises.push(transition.end())
        const promises_extra = updateExtraLinks(narrative, animationDuration)
        return promises.concat(promises_extra)
    }

    lines.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.selectAll('.link')
            .style('opacity', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.character,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isTerm = (d.character.isTerm)
                const hasColor = data.isEntityColored(d.character)
                return style.getLineColor(isSelected, isTerm, hasColor)
            })
            .style('stroke-width', (d) => {
                const isSelected = data.isEntitySelected(d.character, selections)
                const isTerm = (d.character.isTerm)
                const hasColor = data.isEntityColored(d.character)
                return style.getLineStrokeWidth(isSelected, isTerm, hasColor)
            })
        var toRaise = d3
            .select('#hsl-lines-0')
            .selectAll('.link-g')
            .filter((d) => {
                return data.isEntitySelected(d.character, selections)
            })
        toRaise.raise()
        toRaise = d3
            .select('#hsl-lines-open-outside-0')
            .selectAll('.linkG')
            .filter((d) => {
                return data.isEntitySelected(d.character, selections)
            })
        toRaise.raise()
    }
    lines.transitionFilter = function () {
        d3.selectAll('.link').style('opacity', 0)
    }

    // CLEAN
    lines.clean = function () {
        d3.select('#hsl-lines-0').selectAll('*').remove()
        d3.select('#hsl-lines-1').selectAll('*').remove()
        d3.select('#hsl-lines-open-inside-0').selectAll('*').remove()
        d3.select('#hsl-lines-open-inside-1').selectAll('*').remove()
        d3.select('#hsl-lines-open-outside-0').selectAll('*').remove()
        d3.select('#hsl-lines-open-outside-1').selectAll('*').remove()
    }
    return lines
}
