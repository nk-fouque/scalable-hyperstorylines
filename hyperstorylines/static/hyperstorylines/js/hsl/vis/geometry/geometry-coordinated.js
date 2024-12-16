import {layout} from "../style/layout.js";
import {cleanName, getTranslateCoordinates, narrativeLink} from "../../hsl-utils.js";
import * as sceneStyle from '../style/scenes.js'
import * as style from "../style/stories.js";
import {getLineOpacity} from "../style/stories.js";

export default function geometryCoordinated() {
    var view = {}
    var _data
    var _uiSelectors

    var _geometryDimName
    var _closerScene
    var _linksScenes

    var _divId

    view.init = function (data, uiselectors) {
        _data = data
        _uiSelectors = uiselectors
        _linksScenes = {}
        return view
    }

    view.setDiv = function (divId) {
        _divId = divId
    }

    view.createContainers = function () {
        d3.selectAll('#hsl-legend-y-svg')
            .append('g')
            .attr('id', 'hsl-legend-y-geometry')
        return view
    }

    view.geometry = function (geometry) {
        _geometryDimName = geometry['coordinated-view'][0]
        return _uiSelectors.getGeometryDimension(_geometryDimName)
    }

    view.draw = function () {
    }

    view.clean = function () {
    }

    view.prepareScroll = function () {
        var node = d3.select('#hsl-main').node()
        var t = getTranslateCoordinates(node)
        view.closerScene(t)
    }

    view.handleScrollLinks = function (path, yPos, t) {
        view.pushLinks(path, yPos, t)
    }

    view.updateScroll = function (entityInteractions, selections, geometrySize, centroids) {
        view.addGeometryMarkers(entityInteractions, selections, geometrySize, centroids)
    }

    view.scrollIntoView = function (entity, storylines) {

    }

    view.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.select('.' + _divId)
            .selectAll('.geometry-path')
            .style('stroke', (d) => {
                if (d.properties.highlighted) return 'red'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                return style.getSceneCircleFillColor(isSelected)
            })
            .style('fill-opacity', (d) => {
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-opacity', d => {
                if (d.properties.highlighted) return 'red'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-width', (d) => {
                if (d.properties.highlighted) return '3'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                if (isSelectionActive && (isSelected || isRelatedSelected)) return 3
                // PAPER CONF
                //if (isSelectionActive && (isSelected || isRelatedSelected)) return 2
                return 1
            })
        view.includedPaths(selections)

        d3.select('.' + _divId)
            .selectAll('.link-scene-geometry')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(d.scene)
                return style.getLineOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
    }

    view.includedPaths = function (selections) {
        d3.select('.' + _divId)
            .selectAll('.geometry-path')
            .style('fill', d => {
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                const hasColor = _data.isEntityColored(d.properties.node)
                return style.getGlyphColor(false, isSelected, hasColor)
            })
        const linkScenesValues = Object.keys(_linksScenes).map(function (key) {
            return _linksScenes[key];
        });
        linkScenesValues.forEach(linkE => {
            linkE.scene[_geometryDimName].forEach(l => {
                d3.select('.' + _divId)
                    .select('#geometry-path-' + cleanName(l.name, ' ', '-'))
                    .style('fill', d => {
                        const isSelected = _data.isEntitySelected(d.properties.node, selections)
                        const hasColor = _data.isEntityColored(d.properties.node)
                        return style.getGlyphColor(true, isSelected, hasColor)
                    })
            })
        })
    }

    view.closerScene = function (t) {
        var _closerSceneDistance = 0
        const scenes = d3.select('#hsl-main')
            .select('#hsl-scenes-1')
            .selectAll('.scene, .open-scene')
        const sceneMode = _uiSelectors.getSceneMode()
        var min = 40000000000
        scenes.each(s => {
            var size = 0
            if (s.isOpen) {
                size += s.openSize.width
            }
            const dif = s.x + size + t.x + sceneStyle.sceneWidth(sceneMode) + sceneStyle.leftPadding(sceneMode)
            if (dif > _closerSceneDistance && dif < min) {
                min = dif
                _closerScene = s
            }
        })
        _linksScenes = {}
    }

    view.pushLinks = function (path, yPos, t) {
        var scene = path.__data__.target.scene
        if (path.__data__.parentScene) {
            scene = path.__data__.parentScene
        }
        if (_closerScene.isOpen) {
            if (_closerScene.id === path.__data__.sceneId) {
                scene = _closerScene
            }
        }
        if (scene === undefined && path.__data__.target.sceneData !== undefined) {
            scene = path.__data__.target.sceneData
        }
        var sceneId
        if (scene !== undefined) {
            sceneId = scene.id
        } else {
            return
        }
        if (sceneId === _closerScene.id && scene[_geometryDimName].length > 0) {
            const selections = _uiSelectors.getAllSelections()
            if (!_data.isSelectionActive() || _data.isSceneSelected(_closerScene, selections)) {
                if (!(sceneId in _linksScenes)) {
                    _linksScenes[sceneId] = {}
                    _linksScenes[sceneId]['scene'] = scene
                    _linksScenes[sceneId]['yPositions'] = []
                    _linksScenes[sceneId]['xPositions'] = []
                    _linksScenes[sceneId]['characters'] = []
                }
                _linksScenes[sceneId]['yPositions'].push(yPos + t.y)
                var l = d3.select('.hsl-legend-y').select("#intro_" + path.__data__.character.id).select('text').node().getBoundingClientRect().width + 25
                _linksScenes[sceneId]['xPositions'].push(l)
                _linksScenes[sceneId]['characters'].push(path.__data__.character)
            }
        }
    }

    view.addGeometryMarkers = function (entityInteractions, selections, geometrySize, centroids) {
        const linkScenesValues = Object.keys(_linksScenes).map(function (key) {
            return _linksScenes[key];
        });

        const isSelectionActive = _data.isSelectionActive()
        d3
            .selectAll('.scene-circle-geometry')
            .remove()
        d3
            .selectAll('.link-scene-geometry')
            .remove()
        view.includedPaths(selections)


        const clustersIntros = d3.selectAll('#hsl-legend-y-geometry')
            .selectAll('.appearance')
            .data(linkScenesValues)
            .enter()
        // TO THE INTROS
        clustersIntros
            .selectAll('.link-scenes')
            .data(d => {
                const newData = []
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                const mean = min
                const middlePoint = [0, mean]
                d.yPositions.forEach((p, i) => {
                    const tmp = {}
                    tmp.character = d.characters[i]
                    tmp.point = [middlePoint, [layout('yAxisSize') - d.xPositions[i], p]]
                    tmp.scene = d.scene
                    newData.push(tmp)
                })
                return newData
            })
            .enter()
            .append('path')
            .attr('class', 'link-scene-geometry')
            .attr('d', d => narrativeLink(d.point))
            .style('fill', 'none')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(d.scene)
                return style.getLineOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = _data.isEntitySelected(d.character, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', '3px')
            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('click', (event, d) =>
                entityInteractions.click(event, 'view', d.character, 'yDimLine'),
            )
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
        // Big circle link
        clustersIntros
            .append('circle')
            .attr('class', 'scene-circle-geometry')
            .attr('r', 5)
            .attr('cx', 0)
            .attr('cy', d => {
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                return min
            })
            .style('fill', '#bdbdbd')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(
                    d.scene,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })

        // TO THE VIEW
        const clustersGeometry = d3
            .select('#' + _divId + '-geometry-svg')
            .selectAll('.appearance')
            .data(linkScenesValues)
            .enter()
        clustersGeometry
            .selectAll('.link-geometry')
            .data(d => {
                const newData = []
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                const mean = min
                const middlePoint = [geometrySize, mean]
                d.scene[_geometryDimName].forEach(l => {
                    const tmp = {}
                    tmp.character = l
                    const coords = centroids[l.name]
                    tmp.point = [[coords[0] + 3, coords[1]], middlePoint]
                    tmp.scene = d.scene
                    newData.push(tmp)
                })
                return newData
            })
            .enter()
            .append('path')
            .attr('class', 'link-scene-geometry')
            .attr('d', d => narrativeLink(d.point))
            .style('fill', 'none')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(d.scene)
                return style.getLineOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', '3px')
            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('click', (event, d) => entityInteractions.click(event, 'view', d.character, 'yDimLine'))
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
        // Big circle link
        clustersGeometry
            .append('circle')
            .attr('class', 'scene-circle-geometry')
            .attr('r', 5)
            .attr('cx', d => geometrySize)
            .attr('cy', d => {
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                return min
            })
            .style('fill', '#bdbdbd')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(
                    d.scene,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
        // Circles in clusters
        clustersGeometry
            .selectAll('.app-cluster')
            .data(d => {
                const result = []
                d.scene[_geometryDimName].forEach(l => {
                    const tmp = {}
                    tmp[_geometryDimName] = l
                    tmp.scene = d.scene
                    result.push(tmp)
                })
                return result
            })
            .enter()
            .append('circle')
            .attr('class', 'scene-circle-geometry')
            .attr('r', 2)
            .attr('cx', d => centroids[d[_geometryDimName].name][0])
            .attr('cy', d => centroids[d[_geometryDimName].name][1])
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(
                    d.scene,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('fill', '#000')
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
    }


    return view
}