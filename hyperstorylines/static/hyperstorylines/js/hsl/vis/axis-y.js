import * as style from './style/stories.js'
import {getTranslateCoordinates, narrativeLink, cleanName} from '../hsl-utils.js'
import {layout} from "./style/layout.js";

export default function yAxis() {
    var axis = {}
    var _projection
    var _width
    var _data
    var _uiSelectors
    var _centroids = {}
    var _geometrySize
    // TODO: This is a bit ugly
    var _entityInteractions
    var _updateDelay = Date.now()
    axis.init = function () {
        _width = 200
        return axis
    }
    axis.dataAndSelectors = function (data, uiselectors) {
        _data = data
        _uiSelectors = uiselectors
    }
    axis.createContainers = function () {
        const svg = d3.select('.hsl-legend-y')
            .append('svg')
            .attr('id', 'hsl-legend-y-svg')
        svg
            .append('g')
            .attr('id', 'hsl-legend-y-g')
            .attr('transform', 'translate(0, 25)')
        svg
            .append('g')
            .attr('id', 'hsl-legend-y-geometry')
        d3
            .selectAll('#hsl-main')
            .append('g')
            .attr('id', 'hsl-legend-y-g')
        return axis
    }
    axis.updateSize = function (chartHeight, width) {
        _width = width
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
            .on('mouseover', (event, d) => entityInteractions.mouseOver(d.character.name, event))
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
            .on('mouseover', (event, d) => entityInteractions.mouseOver(d.character.name, event))
            .on('mouseout', () => entityInteractions.mouseOut())
        if (_uiSelectors.getViewMode() === 'coordinated-view') {
            drawGeometry(geometry, entityInteractions)
        } else {
            removeGeometry()
        }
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
        const viewMode = _uiSelectors.getViewMode()
        var node = d3.selectAll('#hsl-main').node()
        var t = getTranslateCoordinates(node)
        var yLegendWidth = layout('yAxisSize', viewMode)
        var scrollLeft = -t.x - yLegendWidth
        var scrollTop = t.y
        var closerScene
        if (viewMode === 'coordinated-view') {
            var _closerSceneDistance = parseInt(window.innerWidth * 0.41) // This could be better, probably
            const scenes = d3.select('#hsl-main').select('#hsl-scenes-1').selectAll('.scene, .open-scene')
            var min = 40000000000
            scenes.each(s => {
                var size = 0
                if (s.isOpen) {
                    size += s.openSize.width
                }
                const dif = s.x + size - scrollLeft
                if (dif > _closerSceneDistance && dif < min) {
                    min = dif
                    closerScene = s
                }
            })
        }
        const linksScenes = {}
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
                if (x - scrollLeft >= yLegendWidth) {
                    xPos = d.x - scrollLeft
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
                    var startPoint = scrollLeft + yLegendWidth
                    if (startPoint <= (bbox.x + bbox.width) && startPoint >= bbox.x) {
                        var beginning = 0
                        var end = p.getTotalLength() //TODO PERFORMANCE CHOKEPOINT
                        var target = 0
                        var pos = p.getPointAtLength(target) //TODO PERFORMANCE CHOKEPOINT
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
                if (maxYPath < scrollLeft + yLegendWidth) {
                    xPos = -2000
                    path = undefined
                }
                if (yPos === undefined) {
                    yPos = y
                    path = undefined
                }

                if (viewMode === 'coordinated-view' && path !== undefined) {
                    var scene = path.__data__.target.scene
                    if (path.__data__.parentScene) {
                        scene = path.__data__.parentScene
                    }
                    if (closerScene.isOpen) {
                        if (closerScene.id === path.__data__.sceneId) {
                            scene = closerScene
                        }
                    }
                    var sceneId
                    if (scene !== undefined) {
                        sceneId = scene.id
                    } else if (path.__data__.targetId) {
                        sceneId = path.__data__.targetId
                    }
                    //TODO doesn't work for links open outside
                    if (sceneId === closerScene.id && scene.locations.length > 0) {
                        const isSelectionActive = _data.isSelectionActive()
                        const selections = _uiSelectors.getAllSelections()
                        var flag = true
                        if (isSelectionActive && !_data.isSceneSelected(closerScene, selections)) flag = false
                        if (flag) {
                            if (!(sceneId in linksScenes)) {
                                linksScenes[sceneId] = {}
                                linksScenes[sceneId]['scene'] = scene
                                linksScenes[sceneId]['yPositions'] = []
                                linksScenes[sceneId]['xPositions'] = []
                                linksScenes[sceneId]['characters'] = []
                            }
                            linksScenes[sceneId]['yPositions'].push(yPos + scrollTop)
                            var l = d3.select('.hsl-legend-y').select("#intro_" + path.__data__.character.id).select('text').node().getBoundingClientRect().width + 25
                            linksScenes[sceneId]['xPositions'].push(l)
                            linksScenes[sceneId]['characters'].push(path.__data__.character)
                        }
                    }
                }
                d.yDiff = d.y - yPos
                d.xDiff = d.x - xPos
                d.maxYPath = maxYPath
                return 'translate(' + xPos + ',' + yPos + ')'
            })
        if (viewMode === 'coordinated-view') {
            var linkScenesValues = Object.keys(linksScenes).map(function (key) {
                return linksScenes[key];
            });
            addLocationsMarkers(linkScenesValues)
        }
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
        if (_uiSelectors.getViewMode() === 'coordinated-view') {
            d3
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

            d3
                .selectAll('.link-scene-map')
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

    function drawGeometry(geometry, entityInteractions) {
        console.log(geometry)
        //TODO UGLY HACK
        // DON'T KNOW WHY I NEED THIS EMPTY COLUMN
        d3.select('.hsl-container').style('grid-template-columns', '3fr 0fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('.hsl-legend-y').style('grid-column', '1/3')
        d3.select('#hsl-legend-y-g')
            .attr('transform', 'translate(-13, 25)')
        const bboxW = $('.hsl-legend-y').width()
        const bboxH = $('.hsl-legend-y').height()
        d3.select('#hsl-legend-y-svg').attr('width', bboxW)

        const autoMargin = Math.abs(bboxH - bboxW) / 2
        const setMargin = layout('yAxisMargin', 'coordinated-view')
        const labelSize = 80
        const startCorner = bboxW < bboxH ? [setMargin, autoMargin] : [autoMargin, setMargin]
        const endCorner = bboxW < bboxH ? [bboxW - setMargin - labelSize, bboxH - autoMargin] : [bboxW - autoMargin - labelSize, bboxH - setMargin]
        _geometrySize = endCorner[0]

        var map = geometry.z.content
        var rotation = geometry.z.rotation
        _projection = d3.geoMercator()
            .rotate([0, 0, rotation])
            .fitExtent([startCorner, endCorner], map);
        const path = d3.geoPath().projection(_projection)
        map.features.forEach(f => {
            if (f.properties.hierarchical_level === 'parent') return
            const c = path.centroid(f)
            _centroids[f.properties.name] = c
            // if (f.properties.name === "United States")
            //     _centroids[f.properties.name] = _projection([-101.68, 41.08])
            // if (f.properties.name === "Argentina")
            //     _centroids[f.properties.name] = _projection([-65.62, -36.25])
            // if (f.properties.name === "Canada")
            //     _centroids[f.properties.name] = _projection([-102.66, 59.37])
        })

        const mapLayout = d3
            .select('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .append('g')
            .attr('class', 'map-features')
            .selectAll('.geometry-path')
            .data(() => map.features.filter(f => f.properties.hierarchical_level == 'child'))
            .enter()
            .append('path')
            .attr('class', 'geometry-path')
            .attr('id', d => 'geometry-path-' + cleanName(d.properties.name, ' ', '-'))
            .attr('d', path)
            .style('stroke', '#d9d9d9')
            .style('stroke-width', '1px')
            // COMMENT NEXT LINE FOR PAPER CONF
            .style('stroke-dasharray', 2)
            .style('fill', '#d9d9d9')
            .on('mouseover', (event, d) => entityInteractions.mouseOver(d.properties.name, event))
            .on('mouseout', (event, d) => entityInteractions.mouseOut())
            .on('click', function (event, d) {
                entityInteractions.click(event, 'map', d.properties.node, 'yDimName', d.properties.name)
                d3.select(this).raise()
            })
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .append('g')
            .attr('class', 'map-features-parent')
            .selectAll('.geometry-path-parent')
            .data(() => map.features.filter(f => f.properties.hierarchical_level == 'parent'))
            .enter()
            .append('path')
            .attr('class', 'geometry-path-parent')
            .attr('d', path)
            .style('stroke', d => d.properties.color)
            .style('stroke', '#000')
            .style('stroke-width', '2px')
            .style('fill', 'none')
            .style('fill-opacity', 0)
            .style('stroke-opacity', 1)
            .style('pointer-events', 'none')
    }

    function removeGeometry() {
        //TODO VERY UGLY HACK
        d3.select('.hsl-container').style('grid-template-columns', 'minmax(195px,195px) 0fr 1fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('.hsl-legend-y').style('grid-column', '1')
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('*')
            .remove()
    }

    function addLocationsMarkers(linksScenes) {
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
            .selectAll('.link-scene-map')
            .remove()
        d3
            .selectAll('.geometry-path')
            .style('fill', '#d9d9d9')
        const locs = d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('.appearance')
            .data(linksScenes)
            .enter()

        // TO THE INTROS
        locs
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
            .attr('class', 'link-scene-map')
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
                _entityInteractions.click(event, 'map', d.character, 'yDimLine'),
            )
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(d.character.name, event))
            .on('mouseout', (event, d) => _entityInteractions.mouseOut())

        // TO THE LOCATIONS
        locs
            .selectAll('.link-map')
            .data(d => {
                const newData = []
                var min = 100000
                d.yPositions.forEach(p => {
                    min = Math.min(min, p)
                })
                const mean = min
                const middlePoint = [_geometrySize, mean]
                d.scene.locations.forEach(l => {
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
            .attr('class', 'link-scene-map')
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
                _entityInteractions.click(event, 'map', d.character, 'yDimLine'),
            )
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(d.character.name, event))
            .on('mouseout', (event, d) => _entityInteractions.mouseOut())
        locs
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
            .style('fill', '#bdbdbd')
            .style('stroke', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectColor(isSelected)
            })
            .style('stroke-width', (d) => {
                const isSelected = _data.isSceneSelected(d.scene, selections)
                return style.getSceneRectStrokeWidth(isSelected)
            })
        locs
            .selectAll('.app-locations')
            .data(d => {
                const result = []
                d.scene.locations.forEach(l => {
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
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(d.name, event))
            .on('mouseout', (event, d) => _entityInteractions.mouseOut())

        linksScenes.forEach(linkE => {
            linkE.scene.locations.forEach(l => {
                d3
                    .select('#geometry-path-' + cleanName(l.name, ' ', '-'))
                    .style('fill', '#d94801')
            })
        })
    }


    return axis.init()
}