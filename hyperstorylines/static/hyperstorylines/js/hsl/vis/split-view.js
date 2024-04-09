import coordinatedView from "./coordinated-view.js";
import {layout} from "./style/layout.js";
import {cleanName, getTranslateCoordinates} from "../hsl-utils.js";

export default function splitView() {
    var view = {}

    var _splitScreenView
    var _splitTimelineView

    var _data
    var _uiSelectors
    var _geometryDim
    var _geometrySize
    var _centroids
    var _entityInteractions

    view.init = function () {
        _centroids = {}
        _splitScreenView = coordinatedView()
        return view
    }

    view.dataAndSelectors = function (data, uiselectors) {
        _data = data
        _uiSelectors = uiselectors
        _splitScreenView.init(data, uiselectors)
    }

    view.createContainers = function () {
        _splitScreenView.createContainers()
        // _splitTimelineView.createContainers()
        return view
    }

    view.draw = function (narrative, height, entityInteractions, backgroundInteractions, geometry) {
        _entityInteractions = entityInteractions
        if (view.isSplit()) {
            _geometryDim = geometry.z
            _splitScreenView.geometry(geometry.z)
            resizeView()
            drawSplit(entityInteractions)
        } else {
            resizeNoView()
        }
    }

    view.isSplit = function () {
        const mode = _uiSelectors.getViewMode()
        const splitModes = {
            'default': false,
            'coordinated-view': true,
            'time-glyph': true
        }
        return splitModes[mode]
    }

    view.getViewMode = function () {
        return _uiSelectors.getViewMode()
    }

    view.updateScroll = function (axes, narrative, animationDuration) {
        if (view.isSplit()) {
            var node = d3.select('#hsl-main').node()
            var t = getTranslateCoordinates(node)
            _splitScreenView.closerScene(t)
            axes.yAxis().updateScroll(narrative, animationDuration, layout('yAxisSize', _uiSelectors.getViewMode()), _splitScreenView)
            _splitScreenView.addGeometryMarkers(_entityInteractions, _uiSelectors.getAllSelections(), _geometrySize, _centroids)
        } else {
            axes.yAxis().updateScroll(narrative, animationDuration, layout('yAxisSize', _uiSelectors.getViewMode()))
        }
    }

    view.updateSelected = function (data, selections) {
        if (view.isSplit()) {
            _splitScreenView.updateSelected(data, selections)
        }
    }

    function resizeView() {
        //TODO UGLY HACK
        // DON'T KNOW WHY I NEED THIS EMPTY COLUMN
        d3.select('.hsl-container').style('grid-template-columns', '3fr 0fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3.select('#hsl-legend-y-g')
            .attr('transform', 'translate(-7, 25)')
        const bboxW = $('.hsl-legend-y').width()
        const bboxH = $('.hsl-legend-y').height()
        d3.select('#hsl-legend-y-svg').attr('width', bboxW)
    }

    function resizeNoView() {
        //TODO VERY UGLY HACK
        d3.select('.hsl-container').style('grid-template-columns', 'minmax(195px,195px) 1fr 1fr 1fr 1fr 1fr minmax(15px, 15px)')
        d3
            .selectAll('.hsl-legend-y')
            .selectAll('#hsl-legend-y-geometry')
            .selectAll('*')
            .remove()
    }

    function drawSplit(entityInteractions) {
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


    return view


}