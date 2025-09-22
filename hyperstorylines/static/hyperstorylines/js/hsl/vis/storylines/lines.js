import * as style from '../style/stories.js'
import * as sceneStyle from '../style/scenes.js'
import {getLinkGroupId, validCssSelector} from '../../hsl-utils.js'
import {updateExtraLinks} from './nestedlines.js'
import {getMaxWiggle, isForcedOutliers} from '../../session/options.js'

export default function lines() {
    var lines = {}
    var _divId
    lines.setDiv = function (divId) {
        _divId = divId
    }

    // CREATE CONTAINERS
    lines.createContainers = function (level) {
        const div = d3.select('.' + _divId)
        div.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-' + level)
        div.selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-open-outside-' + level)
    }

    lines.createContainersOpenScenes = function (level) {
        d3.select('.' + _divId)
            .select('#hsl-main')
            .append('g')
            .attr('id', 'hsl-lines-open-inside-' + level)
    }

    // DRAW
    lines.draw = function (narrative, entityInteractions) {
        drawLayer0(narrative, entityInteractions)
        drawLayer1(narrative, entityInteractions)
    }

    function drawLayer0(narrative, entityInteractions) {
        var linkG = d3
            .select('.' + _divId)
            .select('#hsl-lines-0')
            .selectAll('.link-g')
            .data(narrative.links(isForcedOutliers()).filter((d) => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', (d) => 'link-g link-g-' + validCssSelector(d.character.id))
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
            .on('click', (event, d) =>
                entityInteractions.click(event, 'chart', d.character, 'yDimLine'),
            )
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name, d.target))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))
    }

    function drawLayer1(narrative, entityInteractions) {
        const mode = narrative.getMode()
        // GROUP
        var linkG = d3
            .select('.' + _divId)
            .select('#hsl-lines-1')
            .selectAll('.link-g')
            .data(narrative.links(isForcedOutliers()).filter((d) => !d.character.isFake))
            .enter()
            .append('g')
            .attr('class', (d) => 'link-g link-g-' + validCssSelector(d.character.id))
            .attr('id', (d, i) => getLinkGroupId(d, i))
            .attr('active', 'activated')
            .style('pointer-events', 'none')

        // MASK
        var mask = linkG
            .append('clipPath')
            .attr('id', (d, i) => _divId + '-mask-' + getLinkGroupId(d, i))

        if (mode === 'cluster-glyph') {
            // RECTANGLES NOT NECESSARY FOR THE CLIPPATH
            //     const size = sceneStyle.sceneWidth('cluster-glyph') + sceneStyle.leftPadding('cluster-glyph') - 5
            //     // SOURCE
            //     mask
            //         .append('rect')
            //         .attr('id', 'source')
            //         .attr('x', (d) => {
            //             const x0 = d.source.scene ? d.source.scene.x + d.source.x + size : d.source.x
            //             return x0 - 5 + sceneStyle.leftPadding('cluster-glyph')
            //         })
            //         .attr('y', (d) => {
            //             const y0 = d.source.scene ? d.source.scene.y + d.source.y : d.source.y
            //             return y0 - 20
            //         })
            //         .attr('width', 20)
            //         .attr('height', 200)
            //     // TARGET
            //     mask
            //         .append('rect')
            //         .attr('id', 'target')
            //         .attr('x', (d) => {
            //             const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
            //             return x1 + sceneStyle.leftPadding('cluster-glyph') - 30
            //         })
            //         .attr('y', (d) => {
            //             const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
            //             return y1 - 20
            //         })
            //         .attr('width', 20)
            //         .attr('height', 200)
        } else {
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
                    return y0 - sceneStyle.clipPathHeight() / 2
                })
                .attr('width', sceneStyle.clipPathWidth(mode))
                .attr('height', sceneStyle.clipPathHeight())
            // TARGET
            mask
                .append('rect')
                .attr('id', 'target')
                .attr('x', (d) => {
                    const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
                    return x1 - sceneStyle.sceneWidth() - sceneStyle.clipPathWidth(mode)
                })
                .attr('y', (d) => {
                    const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
                    return y1 - sceneStyle.clipPathHeight() / 2
                })
                .attr('width', sceneStyle.clipPathWidth(mode))
                .attr('height', sceneStyle.clipPathHeight())
        }
        // PATH
        linkG
            .append('path')
            .attr('class', 'link')
            .attr('d', narrative.link())
            .attr('clip-path', (d, i) => {
                return 'url(#' + _divId + '-mask-' + getLinkGroupId(d, i) + ')'
            })
            .style('stroke', 'red')
            .style('opacity', 1)
            .style('fill', 'none')
            .style('stroke-width', '3px')

    }

    // UPDATE
    lines.update = function (narrative, animationDuration, select) {
        const promises = []
        const div = d3.select('.' + _divId)
        var transition
        // LAYER 0
        var linksGroups = div.selectAll('#hsl-lines-0')
            .selectAll('.link-g')
            .data(narrative.links(isForcedOutliers()).filter((d) => !d.character.isFake))
        transition = linksGroups
            .selectAll('.link')
            .transition()
            .duration(animationDuration)
            .attr('d', narrative.link())
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        // LAYER 1
        linksGroups = div.selectAll('#hsl-lines-1')
            .selectAll('.link-g')
            .data(narrative.links(isForcedOutliers()).filter((d) => !d.character.isFake))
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
                return y0 - sceneStyle.clipPathHeight() / 2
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
                return x1 - sceneStyle.sceneWidth() - 6
            })
            .attr('y', (d) => {
                const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
                return y1 - sceneStyle.clipPathHeight() / 2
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
        const promises_extra = updateExtraLinks(narrative, animationDuration, _divId)
        return promises.concat(promises_extra)
    }

    lines.updateSelected = function (data, selections) {
        const div = d3.select('.' + _divId)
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

    lines.transitionFilter = function () {
        d3.select('.' + _divId).selectAll('.link').style('opacity', 0)
    }

    // CLEAN
    lines.clean = function () {
        const div = d3.select('.' + _divId)
        div.select('#hsl-lines-0').selectAll('*').remove()
        div.select('#hsl-lines-1').selectAll('*').remove()
        div.select('#hsl-lines-open-inside-0').selectAll('*').remove()
        div.select('#hsl-lines-open-inside-1').selectAll('*').remove()
        div.select('#hsl-lines-open-outside-0').selectAll('*').remove()
        div.select('#hsl-lines-open-outside-1').selectAll('*').remove()
    }
    return lines
}
