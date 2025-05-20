import * as sceneStyle from '../style/scenes.js'
import {
    getLinkGroupId,
    nameCutter, validCssSelector,
} from '../../hsl-utils.js'

export function addInnerElements(
    scene,
    openStory,
    entityInteractions,
    isXDimAggr,
    divId
) {
    const div = d3.select('.' + divId)
    ////////////////////////////////////
    // LOWER LEVEL AT hsl-scenes-0
    var openStoryGroup = div
        .select('#hsl-scenes-open-0')
        .select('#open-scene-' + validCssSelector(scene.id))

    const openStoryGroupLines = div
        .select('#hsl-lines-open-inside-0')
        .select('#links-open-scene-' + validCssSelector(scene.id))
    //.attr('transform', 'translate(' + (sceneStyle.leftPadding()+5)+',0)')

    openStoryGroupLines
        .selectAll('.linkGInner')
        .data(() => {
            var filtered = []
            var links = openStory.links()
            links.forEach((e) => {
                if ('scene' in e.source) {
                    e.parentScene = scene
                    filtered.push(e)
                }
            })
            return filtered
        })
        .enter()
        .append('g')
        .attr('class', (d) => 'link-inner link-g-' + validCssSelector(d.character.id))
        .append('path')
        .attr('class', 'link')
        .attr('d', openStory.link(scene.x, scene.y))
        .style('fill', 'none')
        .style('opacity', 0)
        .style('stroke-width', '3px')
        .style('cursor', 'pointer')
        .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name, d.target))
        .on('mouseout', (event) => entityInteractions.mouseOut(event))
        .on('click', (event, d) =>
            entityInteractions.click(event, 'chart', d.character, 'yDimInnerLine'),
        )

    // DRAW WHITE SQUARES
    var sceneG = openStoryGroup
        .select('.openStoryContainer')
        .selectAll('.scene')
        .data(openStory.scenes())
        .enter()
        .append('g')
        .attr('class', 'scene')
        .attr('id', (d) => 'scene_' + d.id)
        .attr('transform', function (d) {
            var x, y
            x = Math.round(d.x)
            if (d.offsetY) {
                y = Math.round(d.y) + 0.5 + d.offsetY
            } else {
                y = Math.round(d.y) + 0.5
            }
            return 'translate(' + [x, y] + ')'
        })
    sceneG
        .append('rect')
        .attr('x', -5)
        .attr('y', -1)
        .attr('width', sceneStyle.sceneWidth() + 10)
        .attr('height', (d) => d.height + 2)
        .style('fill', '#f7f7f7')
        .style('stroke', 'none')
        .attr('rx', 3)
        .attr('ry', 3)
        .style('opacity', 0.7)

    ////////////////////////////////////
    // HIGHER LEVEL AT hsl-scenes-open-1
    openStoryGroup = div
        .select('#hsl-scenes-open-1')
        .select('#open-scene-' + validCssSelector(scene.id))

    // CREATE LINKS BETWEEN RECTANGLES
    var linkG = openStoryGroup
        .select('.openStoryContainer')
        .selectAll('.link')
        .data(() => {
            var filtered = []
            var links = openStory.links()
            links.forEach((e) => {
                if ('scene' in e.source) {
                    filtered.push(e)
                }
            })
            return filtered
        })
        .enter()
        .append('g')
        .attr('class', (d) => 'link link-g-' + validCssSelector(d.character.id))

    // MASK
    var mask = linkG
        .append('clipPath')
        .attr('id', (d, i) => divId + '-clipPath_inside-intra-1-' + getLinkGroupId(d))

    // SOURCE
    mask
        .append('rect')
        .attr('id', 'source')
        .attr('x', (d) => {
            const x0 = d.source.scene ? d.source.scene.x + d.source.x : d.source.x
            return x0 + 2
        })
        .attr('y', (d) => {
            const y0 = d.source.scene ? d.source.scene.y + d.source.y : d.source.y
            return y0 - sceneStyle.clipPathHeight() / 2
        })
        .attr('width', 8)
        .attr('height', sceneStyle.clipPathHeight())
        .style('fill', 'pink')

    // TARGET
    mask
        .append('rect')
        .attr('id', 'target')
        .attr('x', (d) => {
            const x1 = d.target.scene ? d.target.scene.x + d.target.x : d.target.x
            return x1 - sceneStyle.sceneWidth() - 4
        })
        .attr('y', (d) => {
            const y1 = d.target.scene ? d.target.scene.y + d.target.y : d.target.y
            return y1 - sceneStyle.clipPathHeight() / 2
        })
        .attr('width', 8)
        .attr('height', sceneStyle.clipPathHeight())
        .style('fill', 'green')

    linkG
        .append('path')
        .attr('class', 'link')
        .attr('d', openStory.link())
        .attr('clip-path', (d, i) => {
            return 'url(#' + divId + '-clipPath_inside-intra-1-' + getLinkGroupId(d) + ')'
        })
        .style('stroke', 'red')
        .style('opacity', 0)
        .style('fill', 'none')
        .style('stroke-width', '3px')

    // CREATE SCENES
    sceneG = openStoryGroup
        .select('.openStoryContainer_' + validCssSelector(scene.id))
        .selectAll('.scene')
        .data(openStory.scenes())
        .enter()
        .append('g')
        .attr('class', 'scene scene-nested')
        .attr('id', (d) => 'sceneNested_' + d.id)
        .attr('transform', (d) => {
            var x, y
            x = Math.round(d.x)
            if (d.offsetY) {
                y = Math.round(d.y) + 0.5 + d.offsetY
            } else {
                y = Math.round(d.y) + 0.5
            }
            return 'translate(' + [x, y] + ')'
        })
        .attr('fill', 'white')

    sceneG
        .append('rect')
        .attr('class', 'sceneRect sceneRectNested')
        .attr('y', 0)
        .attr('x', 0)
        .attr('rx', 3)
        .attr('ry', 3)
        .attr('width', (d) => sceneStyle.sceneWidth())
        .attr(
            'height',
            (d) =>
                sceneStyle.pathSpace() * d.appearances.length +
                sceneStyle.pathSpace() / 2,
        )
        .style('stroke', 'black')

    sceneG
        .append('text')
        .attr('transform', 'translate(0, -10) rotate(-45)')
        .text((d) => {
            if (isXDimAggr) {
                return nameCutter(d.keyEntity.name)
            } else {
                return nameCutter(d.keyEntityZ.name)
            }
        })
        .style('fill', (d) => {
            return 'black'
        })
        .style('cursor', 'pointer')
        .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.keyEntityZ.name))
        .on('mouseout', (event) => entityInteractions.mouseOut(event))
        .on('click', (event, d) => {
            if (isXDimAggr) {
                entityInteractions.click(event, 'chart', d.keyEntity, 'xDimInnerLine')
            } else {
                entityInteractions.click(event, 'chart', d.keyEntityZ, 'zDimInnerLine')
            }
        })
        .on('contextmenu', (event, d) => {
            if (!isXDimAggr) {
                const entityMenu = entityInteractions.contextMenu('nested', d.keyEntityZ, 'zDimInnerName', d.keyEntityZ.name)
                if (entityMenu) d3.contextMenu(entityMenu)(event)
            }
        })

    sceneG
        .selectAll('circle')
        .data((d) => d.appearances)
        .enter()
        .append('circle')
        .attr('class', 'appearance appearanceNested')
        .attr('cx', sceneStyle.sceneWidth() / 2)
        .attr('cy', (d) => d.y)
        .attr('r', 3)
        .style('fill', 'black')
        .style('stroke', 'black')
}

export function updateInnerElements(openWidth, scene, newNestedScenes, divId) {
    const div = d3.select('.' + divId)
    var newOpenStory = div
        .narrative()
        .scenes(newNestedScenes)
        .size([openWidth, scene.height])
        .sceneSize(sceneStyle.sceneSize())
        .pathSpace(sceneStyle.pathSpace())
        .labelSize([0, 0])
        .scenePadding([5, 0, 0, 0])
        .labelPosition('left')
        .outliersX(sceneStyle.outliersOffset())
        .layout()

    if (!scene.isOpen) {
        return
    }

    // Draw the scenes
    const openG = div
        .selectAll('.openStoryContainer_' + validCssSelector(scene.id))
        .selectAll('.scene')
        .data(newOpenStory.scenes())
        .attr('id', (d) => 'sceneNested_' + d.id)
        .attr('transform', (d) => 'translate(' + [d.x, d.y] + ')')
    openG.select('rect').attr('id', (d) => 'rectNested_' + d.id)

    // Draw intro nodes
    div.selectAll('.openStoryContainer_' + validCssSelector(scene.id))
        .selectAll('.introNested')
        .data(newNestedScenes)
        .select('text')
        .text((d) => nameCutter(d.key))
}

export function addInnerXAxis(
    scene,
    nestedScenes,
    openStory,
    entityInteractions,
    divId
) {
    const div = d3.select('.' + divId)
    var values = computeValues(nestedScenes)

    const openStoryGroupExtra = div
        .select('#hsl-scenes-open-0')
        .select('g#open-scene-' + validCssSelector(scene.id))
    const openStoryGroupLines = div
        .select('#hsl-lines-open-inside-0')
        .selectAll('#open-scene-' + validCssSelector(scene.id))
        .selectAll('#innerXAxis')
        .attr('transform', 'translate(' + -sceneStyle.leftPadding() + ', -100)')
    openStoryGroupLines
        .selectAll('xDimLegend')
        .data(values)
        .enter()
        .append('g')
        .attr('class', 'xDimLegend')
        .attr('transform', function (d, i) {
            return 'translate(' + d.xpos + ',' + 0 + ')'
        })
        .append('line')
        .style('stroke-width', 5)
        .style('stroke', '#fff')
        .attr('x1', function (d) {
            return 0
        })
        .attr('x2', function (d) {
            return 0
        })
        .attr('y1', function (d) {
            return 10
        })
        .attr('y2', function (d) {
            return sceneStyle.clipPathHeight() / 2
        })
    //.on('click', d => backgroundInteractions.click())*/
    var legendGroups = openStoryGroupExtra
        .select('#innerXAxis')
        .selectAll('.xDimLegend')
        .data(values)
        .enter()
        .append('g')
        .attr('class', 'xDimLegend')
        .attr('transform', function (d, i) {
            return 'translate(' + d.xpos + ',' + 0 + ')'
        })
    legendGroups
        .append('text')
        .text((d) => nameCutter(d.label))
        .attr('transform', 'rotate(-45)')
        .style('cursor', 'pointer')
        .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.label))
        .on('mouseout', (event) => entityInteractions.mouseOut(event))
        .on('click', (event, d) =>
            entityInteractions.click(event, 'chart', d.keyEntityZ, 'zDim', d.label),
        )
        .on('contextmenu', (event, d) => {
            const entityMenu = entityInteractions.contextMenu('nested', d.keyEntityZ, 'zDimInnerName', d.keyEntityZ.name)
            if (entityMenu) d3.contextMenu(entityMenu)(event)
        })
}

function computeValues(nestedScenes) {
    const scenes = nestedScenes
    var _values = []
    var listXDict = {}
    for (var index in scenes) {
        var aScene = scenes[index]
        if (aScene.keyZ in listXDict) {
            listXDict[aScene.keyZ]['ids'].push(aScene.id)
            if (aScene.x < 0) {
                continue
            }
            if (listXDict[aScene.keyZ]['xpos'] < 0 && aScene.x > 0) {
                listXDict[aScene.keyZ]['xpos'] = aScene.x
            } else if (listXDict[aScene.keyZ]['xpos'] > aScene.x) {
                listXDict[aScene.keyZ]['xpos'] = aScene.x
            }
        } else {
            listXDict[aScene.keyZ] = {xpos: aScene.x}
            listXDict[aScene.keyZ]['ids'] = [aScene.id]
            listXDict[aScene.keyZ]['keyEntity'] = aScene.keyEntity
            listXDict[aScene.keyZ]['keyEntityZ'] = aScene.keyEntityZ
        }
    }
    for (var keyZ in listXDict) {
        var elto = listXDict[keyZ]
        if (elto.keyEntity.isFake) {
            elto['label'] = keyZ.substring(0, 7)
        } else {
            elto['label'] = keyZ
        }
        _values.push(elto)
    }
    return _values
}
