import * as sceneStyle from '../style/scenes.js'
import {
    addExtraLinks,
    getOpenLinksSize,
    removeExtraLinks, updateExtraLinks,
} from './nestedlines.js'
import {
    addInnerElements,
    updateInnerElements,
    addInnerXAxis,
} from './nestedinnerelements.js'
import {validCssSelector} from '../../hsl-utils.js';
import {isEnabledHybrid, isForcedOutliers} from '../../session/options.js';
import {left} from "../style/constants.js";

export default function nestedScenes() {
    var nestedScenes = {}
    var _activeEdges = []
    var _divId

    nestedScenes.setDiv = function (divId) {
        _divId = divId
    }

    nestedScenes.dimensions = function (dimensions) {
        return nestedScenes
    }

    nestedScenes.unfold = function (
        scene,
        animationDuration,
        nestedScenesData,
        entityInteractions,
        narrative,
        isXDimAggr,
        hybrid
    ) {

        const openWidth = getOpenWidth(nestedScenesData, isXDimAggr)
        const openGMargin = 5
        createNestedContainer(scene, nestedScenesData, openWidth, openGMargin)
        injectCharacterPositions(scene, nestedScenesData)
        const openStory = d3
            .narrative()
            .init()
            .scenes(nestedScenesData)
            .size([openWidth, scene.height * 2])
            .sceneSize(sceneStyle.sceneSize())
            .pathSpace(sceneStyle.pathSpace())
            .labelSize([0, 0])
            .groupMargin(sceneStyle.groupMargin())
            .scenePadding([
                5,
                (sceneStyle.sceneWidth() + sceneStyle.outliersOffset()) / 2,
                5,
                sceneStyle.sceneWidth() / 2,
            ])
            .labelPosition('left')
            .hybridMap(isEnabledHybrid() ? hybrid : {})
            .setHybridCharacters(narrative.characters().filter(char => char.appearances.some(a => a.scene.id === scene.id)).map(char => {
                const newChar = _.cloneDeep(char)
                newChar.group = undefined
                newChar.appearances = []
                if (!hybrid[newChar.id]) hybrid[newChar.id] = narrative.hybridMap()[newChar.id]
                return newChar
            }))
            .outliersX(sceneStyle.outliersOffset())
            .layout()

        addInnerElements(
            scene,
            openStory,
            entityInteractions,
            isXDimAggr,
            _divId
        )
        if (isXDimAggr)
            addInnerXAxis(scene, nestedScenesData, openStory, entityInteractions, _divId)
        addOutliers(scene, nestedScenesData, openStory, entityInteractions)
        scene.edge.original_edges_ids.forEach((edgeId) => {
            var index = _activeEdges.indexOf(edgeId)
            if (index < 0) {
                _activeEdges.push(edgeId)
            }
        })
        updateOuterElement(scene, animationDuration, nestedScenesData, entityInteractions)
        return addExtraLinks(scene, nestedScenesData, openStory, entityInteractions, narrative, _divId)
    }

    nestedScenes.fold = function (
        scene,
        animationDuration,
        narrative,
        selections,
    ) {
        scene.edge.original_edges_ids.forEach((edgeId) => {
            var index = _activeEdges.indexOf(edgeId)
            if (index > -1) {
                _activeEdges.splice(index, 1)
            }
        })
        removeExtraLinks(scene, animationDuration, narrative, _divId)
        removeOpenScene(scene)
        updateOuterElement(scene, animationDuration)
        d3.select('.' + _divId)
            .select('#hsl-scenes-1')
            .select('#scene_' + validCssSelector(scene.id))
            .selectAll('.appearance')
            .attr('visibility', 'visible')
        removeOutliers(scene)
    }

    function injectCharacterPositions(outerScene, nestedScenes) {
        nestedScenes.forEach((scene) => {
            scene.characters.forEach((character) => {
                outerScene.appearances.forEach(a => {
                    if (a.character.aggr) {
                        a.character.aggregated_nodes.forEach(n => {
                            if (n.id === character.id) {
                                character.forcedPos = a.y
                            }
                        })
                    } else {
                        if (a.character.id === character.id) {
                            character.forcedPos = a.y
                        }
                    }
                })
            })
        })
    }

    function removeOutliers(scene) {
        // if (isForcedOutliers()) return
        var outsideOutliers = scene.characters.filter(d => d.outlier).map(d => d.introduction)
        outsideOutliers.forEach(d => {
            d3.select('.' + _divId)
                .selectAll('.innerIntro#intro_' + validCssSelector(d.character.id))
                .remove()
            d3.select('.' + _divId)
                .selectAll('#intro_' + validCssSelector(d.character.id))
                .style('display', 'block')
        })

    }

    function addOutliers(scene, nestedScenes, openStory, entityInteractions) {
        var outsideOutliers = scene.characters.filter(d => d.outlier).map(d => d.introduction)

        if (isForcedOutliers()) {
            outsideOutliers.forEach(d => {
                d3.select('.' + _divId)
                    .selectAll('#intro_' + validCssSelector(d.character.id))
                    .style('display', 'none')
            })
        }

        var introG = d3.select('.' + _divId)
            .select('#intros-open-scene-' + validCssSelector(scene.id))
            .selectAll('.innerIntro')
            .data(outsideOutliers)
            .enter()
            .append('g')
            .attr('class', 'intro innerIntro')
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
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name, d.target))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))
    }

    nestedScenes.reorderExpandedScenes = function (data, selections) {
        const narrative = data.narrative
        _activeEdges.forEach((edgeId) => {
            var scene = narrative.getSceneByEdgeId(edgeId)
            var nestedScenes = data.getNestedScenes(scene, selections)
            const openWidth = getOpenWidth(nestedScenes)
            updateInnerElements(openWidth, scene, nestedScenes, _divId)
        })
    }

    nestedScenes.getActiveScenes = function () {
        return _activeEdges
    }

    function getOpenWidth(nestedScenes, isXDimAggr) {
        if (!isXDimAggr) return nestedScenes.length * sceneStyle.xWidth() + getOpenLinksSize() + sceneStyle.outliersOffset()
        else return nestedScenes.length * sceneStyle.xWidth() + getOpenLinksSize() + left() + sceneStyle.outliersOffset()
    }

    function getOpenSceneVerticalOffset() {
        return 10
    }

    function getOpenSceneHorizontalOffset() {
        return 5
    }

    function createNestedContainer(scene, nestedScenes, openWidth) {
        const div = d3.select('.' + _divId)
        const openStoryGroup = div
            .select('#hsl-scenes-1')
            .append('g')
            .data([scene])
            .attr('id', 'open-scene-' + validCssSelector(scene.id))
            .attr('class', 'open-scene')
            .attr('sceneId', validCssSelector(scene.id))
            .attr('transform', 'translate(' + (scene.x + 5) + ',' + scene.y + ')')
            .style('overflow', 'hidden')

        const openStoryGroupExtra0 = div
            .select('#hsl-scenes-open-0')
            .append('g')
            .data([scene])
            .attr('id', 'open-scene-' + validCssSelector(scene.id))
            .attr('class', 'open-scene')
            .attr('sceneId', validCssSelector(scene.id))
            .attr('transform', 'translate(' + (scene.x + 5) + ',' + scene.y + ')')
            .style('width', openWidth)
            .style('overflow', 'hidden')

        const openStoryGroupExtra1 = div
            .select('#hsl-scenes-open-1')
            .append('g')
            .data([scene])
            .attr('id', 'open-scene-' + validCssSelector(scene.id))
            .attr('class', 'open-scene')
            .attr('sceneId', validCssSelector(scene.id))
            .attr('transform', 'translate(' + (scene.x + 5) + ',' + scene.y + ')')
            .style('width', openWidth)
            .style('overflow', 'hidden')

        const openStoryGroupLines = div
            .select('#hsl-lines-open-inside-0')
            .append('g')
            .data([scene])
            .attr('id', 'open-scene-' + validCssSelector(scene.id))
            .attr('class', 'open-scene')
        //.attr('transform', 'translate(' + (scene.x + 5) + ',' + scene.y + ')')
        const elto = div.select('#hsl-scenes-1').select('#sceneRect_' + validCssSelector(scene.id))
        openStoryGroup.append(function () {
            return elto.node()
        })
        div.select('#hsl-scenes-1')
            .select('#scene_' + validCssSelector(scene.id))
            .selectAll('.appearance')
            .attr('visibility', 'hidden')

        openStoryGroupExtra0
            .append('g')
            .attr('id', 'innerXAxis')
            .attr('transform', 'translate(0, -100)')
        openStoryGroupExtra1
            .append('g')
            .attr('id', 'innerXAxis')
            .attr('transform', 'translate(0, -100)')
        openStoryGroupLines
            .append('g')
            .attr('id', 'innerXAxis')
            .attr('transform', 'translate(0, -100)')
        openStoryGroupExtra1
            .append('g')
            .attr('class', 'extraLinksContainer')
            .attr('transform', 'translate(0,0)')
        openStoryGroupExtra0
            .append('g')
            .attr('class', 'openStoryContainer openStoryContainer_' + validCssSelector(scene.id))
            .attr('transform', 'translate(0, 0)')
        openStoryGroupExtra1
            .append('g')
            .attr('class', 'openStoryContainer openStoryContainer_' + validCssSelector(scene.id))
            .attr('transform', 'translate(0, 0)')

        div.select('#hsl-lines-open-inside-0')
            .append('g')
            .attr('id', 'links-open-scene-' + validCssSelector(scene.id))

        div.select('#hsl-lines-open-inside-1')
            .append('g')
            .attr('id', 'links-open-scene-' + validCssSelector(scene.id))

        // div.select('#hsl-lines-open-outside-0')
        //     .append('g')
        //     .attr('id', 'intros-open-scene-' + validCssSelector(scene.id))

        // div.select('#hsl-lines-open-outside-1')
        //     .append('g')
        //     .attr('id', 'intros-open-scene-' + validCssSelector(scene.id))

        // div.select('#hsl-legend-y-g')
        //     .append('g')
        //     .attr('id', 'intros-open-scene-' + validCssSelector(scene.id))

        div.select('#hsl-scenes-open-1')
            .append('g')
            .attr('id', 'intros-open-scene-' + validCssSelector(scene.id))
    }

    function updateOuterElement(
        scene,
        animationDuration,
        nestedScenes,
        entityInteractions,
    ) {
        const div = d3.select('.' + _divId)
        if (scene.isOpen) {
            var bbox = div
                .select('#hsl-scenes-open-0')
                .select('#open-scene-' + validCssSelector(scene.id))
                .node()
                .getBBox()
            computeSceneOpenSize(scene, nestedScenes)
            div.select('#scene_' + validCssSelector(scene.id))
                .selectAll('.appearance')
                .attr('visibility', 'hidden')
            div.select('#scene_' + validCssSelector(scene.id))
                .selectAll('.nNested')
                .attr('visibility', 'hidden')
        } else {
            div.select('#scene_' + validCssSelector(scene.id))
                .selectAll('.appearance')
                .attr('visibility', 'visible')
            div.select('#scene_' + validCssSelector(scene.id))
                .selectAll('.nNested')
                .attr('visibility', 'visible')
            delete scene.openExtraValues
            delete scene.openSize
        }
        var element = div.select('#hsl-scenes-1').select('#sceneRect_' + validCssSelector(scene.id))
        element.classed('openRectScene', scene.isOpen)
        element
            .transition()
            .duration(animationDuration)
            .attr('width', function (d) {
                if (d.isOpen) {
                    return d.openSize.width
                } else {
                    return sceneStyle.sceneWidth()
                }
            })
            .attr('height', function (d) {
                if (d.isOpen) {
                    return d.openSize.height
                } else {
                    return d.height
                }
            })
            .attr('y', function (d) {
                if (d.isOpen) {
                    return d.openSize.y
                } else {
                    return 0
                }
            })

        var outsideOutliers = scene.characters.filter(d => d.outlier).map(d => d.introduction)
        var introLegend = div.select('#hsl-legend-y-g')
            .select('#intros-open-scene-' + validCssSelector(scene.id))
            .selectAll('.intro')
            .data(outsideOutliers)
            .enter()
            .append('g')
            .attr('class', 'intro innerIntro')
            .attr('id', d => 'intro_' + validCssSelector(d.character.id))
            .on('click', (event, d) => entityInteractions.click(event, 'chart', d.character, 'yDimName', d.character.name))
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('chart', d.character, 'yDimName', d.character.name)
                if (entityMenu) d3.contextMenu(entityMenu)(event, d)
            })
            .attr('cursor', 'pointer')
            .style('pointer-events', 'visible')
            .attr('transform', function (d) {
                var x = Math.round(d.x) + sceneStyle.outliersOffset()
                var y = Math.round(d.y)
                return 'translate(' + [x, y] + ')'
            })
        introLegend.append('rect')
            .attr('y', -4)
            .attr('x', -4)
            .attr('width', 4)
            .attr('height', 8)
        introLegend
            .append('text')
            .attr('text-anchor', 'end')
            .attr('y', '4px')
            .attr('x', '-8px')
            .text(d => d.character.name)
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name, d.target))
            .on('mouseout', (event) => entityInteractions.mouseOut(event))

        if (scene.isOpen) {
            div.select('#open-scene-' + validCssSelector(scene.id))
                .selectAll('.relationshipId')
                .attr('x', bbox.width + getOpenLinksSize() + 20 - 5 + sceneStyle.leftPadding())
                .attr('y', scene.characters.length * 25 + 35)
                .style('text-anchor', 'end')
                .text('ID: ' + scene.edgeId)

            div
                .select('#hsl-lines-open-inside-0')
                .select('g#open-scene-' + validCssSelector(scene.id))
                .select('#innerXAxis')
                .selectAll('line')
                .attr('y2', (d) => scene.openSize.lineSize + 100)

            div.select('#hsl-scenes-0').select('#scene_' + validCssSelector(scene.id)).select('rect').attr('visibility', 'hidden')
        } else {
            div.select('#hsl-scenes-0').select('#scene_' + validCssSelector(scene.id)).select('rect').attr('visibility', 'visible')
        }
        div.select('#open-scene-' + validCssSelector(scene.id))
            .select('#innerXAxis')
            .selectAll('line')
            .attr('y2', () => {
                if (bbox !== undefined) return bbox.height + 15
                else return 15
            })
    }

    function computeSceneOpenSize(scene, nestedScenes) {
        const div = d3.select('.' + _divId)
        var bbox = div
            .select('#hsl-scenes-open-0')
            .select('#open-scene-' + validCssSelector(scene.id))
            .node()
            .getBBox()
        var bbox_c = div
            .select('#hsl-scenes-open-0')
            .select('#open-scene-' + validCssSelector(scene.id))
            .selectAll('.openStoryContainer_' + validCssSelector(scene.id))
            .node()
            .getBBox()
        var bbox1 = div
            .select('#hsl-scenes-open-1')
            .select('#open-scene-' + validCssSelector(scene.id))
            .node()
            .getBBox()

        const extraY = 5
        const extraX = 0
        var firstSceneX = 1000000
        nestedScenes.forEach((e) => {
            if (e.x < firstSceneX) firstSceneX = e.x
        })
        const h = Math.max(bbox.height, bbox1.height) + getOpenSceneVerticalOffset() + extraY
        scene.openSize = {
            width: Math.max(bbox.width, bbox1.width) + firstSceneX + extraX,
            height: h,
            y: Math.min(bbox.y, bbox1.y) - extraY,
            difY: scene.height - h,
            lineSize: bbox_c.height,
        }
    }

    nestedScenes.update = function (animationDuration) {
        const promises = []
        const div = d3.select('.' + _divId)
        var transition = div
            .selectAll('#hsl-scenes-open-1')
            .selectAll('.open-scene')
            .transition()
            .duration(animationDuration)
            .attr('transform', d => 'translate(' + (d.x + 5 + sceneStyle.leftPadding()) + ',' + d.y + ')')
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = div
            .selectAll('#hsl-scenes-open-0')
            .selectAll('.open-scene')
            .transition()
            .duration(animationDuration)
            .attr('transform', d => 'translate(' + (d.x + 5 + sceneStyle.leftPadding()) + ',' + d.y + ')')
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = div
            .selectAll('#hsl-lines-open-inside-0')
            .selectAll('.open-scene')
            .transition()
            .duration(animationDuration)
            .attr('transform', d => 'translate(' + (d.x + 5 + sceneStyle.leftPadding()) + ',' + d.y + ')')
        if (!transition.empty()) {
            promises.push(transition.end())
        }

        transition = div
            .selectAll('#hsl-scenes-open-1')
            .selectAll('.innerIntro')
            .transition()
            .duration(animationDuration)
            .attr('transform', d => {
                return 'translate(' + [d.x, d.y] + ')'
            })
        if (!transition.empty()) {
            promises.push(transition.end())
        }
        return promises
    }

    nestedScenes.updateExtraLinks = function (narrative, animationDuration) {
        updateExtraLinks(narrative, animationDuration, _divId)
    }

    function removeOpenScene(scene) {
        const div = d3.select('.' + _divId)
        var elto = div.select('#hsl-scenes-1').select('#sceneRect_' + validCssSelector(scene.id))
        elto.classed('openRectScene', false)
        div.select('#hsl-scenes-1')
            .select('#scene_' + validCssSelector(scene.id))
            .append(function () {
                return elto.node()
            })
        div.selectAll('.childScene_' + validCssSelector(scene.id)).sort(function (a, b) {
            if (a.id !== elto.id) return -1
            else return 1
        })
        div.selectAll('#open-scene-' + validCssSelector(scene.id)).remove()
        div.selectAll('#intros-open-scene-' + validCssSelector(scene.id)).remove()
    }

    nestedScenes.reset = function () {
        _activeEdges = []
    }
    return nestedScenes
}
