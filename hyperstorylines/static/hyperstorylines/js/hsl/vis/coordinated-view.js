import {layout} from "./style/layout.js";
import {cleanName, narrativeLink} from "../hsl-utils.js";
import * as style from "./style/stories.js";

export default function coordinatedView() {
    var view = {}
    var _data
    var _uiSelectors
    var _geometryDim
    var _geometrySize
    var _centroids
    var _closerScene
    var _linksScenes

    view.init = function (data, uiselectors) {
        _data = data
        _uiSelectors = uiselectors
        _linksScenes = {}
        _centroids = {}
        return view
    }

    view.createContainers = function () {
        d3.select('#hsl-legend-y-svg')
            .append('g')
            .attr('id', 'hsl-legend-y-geometry')
    }

    view.getViewMode = function () {
        return _uiSelectors.getViewMode()
    }

    view.active = function () {
        return view.getViewMode() === 'coordinated-view'
    }

    view.updateSelected = function (data, selections) {
        if (!view.active()) return
        const isSelectionActive = _data.isSelectionActive()
        d3.selectAll('.geometry-path')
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

        d3.selectAll('.link-scene-geometry')
            .style('opacity', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                const isRelatedSelected = _data.isSceneRelatedSelected(d.scene)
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
    }

    view.includedPaths = function (selections) {
        d3.selectAll('.geometry-path')
            .style('fill', d => {
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                const hasColor = _data.isEntityColored(d.properties.node)
                return style.getGlyphColor(false, isSelected, hasColor)
            })
        const linkScenesValues = Object.keys(_linksScenes).map(function (key) {
            return _linksScenes[key];
        });
        linkScenesValues.forEach(linkE => {
            linkE.scene[_geometryDim.name].forEach(l => {
                d3
                    .select('#geometry-path-' + cleanName(l.name, ' ', '-'))
                    .style('fill', d => {
                        const isSelected = _data.isEntitySelected(d.properties.node, selections)
                        const hasColor = _data.isEntityColored(d.properties.node)
                        return style.getGlyphColor(true, isSelected, hasColor)
                    })
            })
        })

    }

    view.draw = function (narrative, height, entityInteractions, backgroundInteractions, geometry) {
        if (view.active()) {
            _geometryDim = geometry.z
            resizeView()
            drawView(entityInteractions)
        } else {
            resizeNoView()
        }
    }

    view.closerScene = function (t) {
        if (!view.active()) return
        var _closerSceneDistance = 0
        const scenes = d3.select('#hsl-main').select('#hsl-scenes-1').selectAll('.scene, .open-scene')
        var min = 40000000000
        scenes.each(s => {
            var size = 0
            if (s.isOpen) {
                size += s.openSize.width
            }
            const dif = s.x + size + t.x + 15
            if (dif > _closerSceneDistance && dif < min) {
                min = dif
                _closerScene = s
            }
        })
        _linksScenes = {}
    }

    view.pushLinks = function (path, yPos, t) {
        if (!view.active() || path === undefined) return
        var scene = path.__data__.target.scene
        if (path.__data__.parentScene) {
            scene = path.__data__.parentScene
        }
        if (_closerScene.isOpen) {
            if (_closerScene.id === path.__data__.sceneId) {
                scene = _closerScene
            }
        }
        var sceneId
        if (scene !== undefined) {
            sceneId = scene.id
        } else if (path.__data__.targetId) {
            sceneId = path.__data__.targetId
        }
        //TODO doesn't work for links open outside
        if (sceneId === _closerScene.id && scene[_geometryDim.name].length > 0) {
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

    function drawView(entityInteractions) {
        const bboxW = $('.hsl-legend-y').width()
        const bboxH = $('.hsl-legend-y').height()

        var groupLower, groupHigher, svgPath
        if (_geometryDim.type === 'geojson') {
            const autoMargin = Math.abs(bboxH - bboxW) / 2
            const setMargin = layout('yAxisMargin', 'coordinated-view')
            const labelSize = 80
            const startCorner = bboxW < bboxH ? [setMargin, autoMargin] : [autoMargin, setMargin]
            const endCorner = bboxW < bboxH ? [bboxW - setMargin - labelSize, bboxH - autoMargin] : [bboxW - autoMargin - labelSize, bboxH - setMargin]
            _geometrySize = endCorner[0]

            var projection = d3.geoMercator()
                .rotate([0, 0, _geometryDim.rotation])
                .fitExtent([startCorner, endCorner], _geometryDim.content);
            svgPath = d3.geoPath().projection(projection)
            groupLower = _geometryDim.content.features.filter(f => f.properties.hierarchical_level === 'child')
            groupLower.forEach(f => _centroids[f.properties.name] = svgPath.centroid(f))
            groupHigher = _geometryDim.content.features.filter(f => f.properties.hierarchical_level === 'parent')
        } else {
            groupLower = _geometryDim.content.features.filter(f => f.properties.hierarchical_level === 'child')
            groupLower.forEach(f => _centroids[f.properties.name] = svgPath.centroid(f))
            groupHigher = _geometryDim.content.features.filter(f => f.properties.hierarchical_level === 'parent')
            svgPath = function (path) {
                return path
            }
        }

        const geometryLayout = d3
            .select('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .append('g')
            .attr('class', 'geometry-features')
            .selectAll('.geometry-path')
            .data(() => groupLower)
            .enter()
            .append('path')
            .attr('class', 'geometry-path')
            .attr('id', d => 'geometry-path-' + cleanName(d.properties.name, ' ', '-'))
            .attr('d', svgPath)
            .style('stroke', '#d9d9d9')
            .style('stroke-width', '1px')
            // COMMENT NEXT LINE FOR PAPER CONF
            .style('stroke-dasharray', 2)
            .style('fill', (d) => {
                const isSelected = _data.isEntitySelected(d.properties.node)
                return '#d9d9d9'
            })
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.properties.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
            .on('click', function (event, d) {
                entityInteractions.click(event, 'view', d.properties.node, 'yDimName', d.properties.name)
                d3.select(this).raise()
            })
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('view', d.properties.node, 'yDimName', d.properties.name)
                d3.contextMenu(entityMenu)(event)
            })
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .append('g')
            .attr('class', 'geometry-features-parent')
            .selectAll('.geometry-path-parent')
            .data(() => groupHigher)
            .enter()
            .append('path')
            .attr('class', 'geometry-path-parent')
            .attr('d', svgPath)
            .style('stroke', d => d.properties.color)
            .style('stroke', '#000')
            .style('stroke-width', '2px')
            .style('fill', 'none')
            .style('fill-opacity', 0)
            .style('stroke-opacity', 1)
            .style('pointer-events', 'none')
    }

    function resizeView() {
        //TODO UGLY HACK
        // DON'T KNOW WHY I NEED THIS EMPTY COLUMN
        d3.select('.hsl-container').style('grid-template-columns', '3fr 0fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('.hsl-legend-y').style('grid-column', '1/3')
        d3.select('#hsl-legend-y-g')
            .attr('transform', 'translate(-13, 25)')
        const bboxW = $('.hsl-legend-y').width()
        const bboxH = $('.hsl-legend-y').height()
        d3.select('#hsl-legend-y-svg').attr('width', bboxW)
    }

    function resizeNoView() {
        //TODO VERY UGLY HACK
        d3.select('.hsl-container').style('grid-template-columns', 'minmax(195px,195px) 0fr 1fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('.hsl-legend-y').style('grid-column', '1')
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('*')
            .remove()
    }


    view.addGeometryMarkers = function (entityInteractions) {
        if (!view.active()) return
        const linkScenesValues = Object.keys(_linksScenes).map(function (key) {
            return _linksScenes[key];
        });

        const selections = _uiSelectors.getAllSelections()
        const isSelectionActive = _data.isSelectionActive()
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('.scene-circle')
            .remove()
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('.link-scene-geometry')
            .remove()
        view.includedPaths(selections)
        const clusters = d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('.appearance')
            .data(linkScenesValues)
            .enter()

        // TO THE INTROS
        clusters
            .selectAll('.link-scenes')
            .data(d => {
                const newData = []
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                const mean = min
                const middlePoint = [_geometrySize, mean]
                d.yPositions.forEach((p, i) => {
                    const tmp = {}
                    tmp.character = d.characters[i]
                    tmp.point = [middlePoint, [layout('yAxisSize', 'coordinated-view') - d.xPositions[i], p]]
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
                return style.getOpacity(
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

        // TO THE VIEW
        clusters
            .selectAll('.link-geometry')
            .data(d => {
                const newData = []
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                const mean = min
                const middlePoint = [_geometrySize, mean]
                d.scene[_geometryDim.name].forEach(l => {
                    const tmp = {}
                    tmp.character = l
                    const coords = _centroids[l.name]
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
            .style('stroke-width', '3px')
            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('click', (event, d) =>
                entityInteractions.click(event, 'view', d.character, 'yDimLine'),
            )
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.character.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
        clusters
            .append('circle')
            .attr('class', 'scene-circle')
            .attr('r', 5)
            .attr('cx', d => _geometrySize - 2)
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
        clusters
            .selectAll('.app-cluster')
            .data(d => {
                const result = []
                d.scene[_geometryDim.name].forEach(l => {
                    const tmp = {}
                    tmp.location = l
                    tmp.scene = d.scene
                    result.push(tmp)
                })
                return result
            })
            .enter()
            .append('circle')
            .attr('class', 'scene-circle')
            .attr('r', 2)
            .attr('cx', d => _centroids[d.location.name][0])
            .attr('cy', d => _centroids[d.location.name][1])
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