import {layout} from "../style/layout.js";
import {validCssSelector} from "../../hsl-utils.js";

export default function geometryPanel() {
    var panel = {}

    var _specificView
    var _divId

    var _uiSelectors
    var _geometryDim
    var _geometrySize
    var _centroids
    var _entityInteractions

    panel.init = function (view) {
        _centroids = {}
        _specificView = view
        return panel
    }

    panel.setDiv = function (divId) {
        _divId = divId
        _specificView.setDiv(divId)
        return panel
    }

    panel.dataAndSelectors = function (data, uiselectors) {
        _uiSelectors = uiselectors
        _specificView.init(data, uiselectors)
        return panel
    }

    panel.createContainers = function () {
        const div = d3.select('.' + _divId)
            .append('div')
            .attr('id', _divId + '-geometry')
            .attr('class', 'geometry-container')
            .append('svg')
            .attr('id', _divId + '-geometry-svg')

        div
            .append('g')
            .attr('class', 'geometry-features')
        div
            .append('g')
            .attr('class', 'geometry-features-parent')
        _specificView.createContainers()
        return panel
    }

    panel.draw = function (narrative, height, entityInteractions, backgroundInteractions, geometry) {
        _entityInteractions = entityInteractions
        _geometryDim = _specificView.geometry(geometry)
        drawGeometry(entityInteractions)
        _specificView.draw(entityInteractions, _centroids)
    }

    panel.prepareScroll = function (scrollbars) {
        _specificView.prepareScroll(scrollbars)
    }

    panel.handleScrollLinks = function (path, yPos, t) {
        _specificView.handleScrollLinks(path, yPos, t)
    }

    panel.updateScroll = function () {
        _specificView.updateScroll(_entityInteractions, _uiSelectors.getAllSelections(), _geometrySize, _centroids)
    }

    panel.scrollIntoView = function (entity, storylines) {
        _specificView.scrollIntoView(entity, storylines)
    }

    panel.updateSelected = function (data, selections) {
        _specificView.updateSelected(data, selections)
    }

    panel.clean = function () {
        d3
            .select('#' + _divId + '-geometry-svg')
            .selectAll('.geometry-path , .geometry-path-parent')
            .remove()
        _specificView.clean()
    }

    function drawGeometry(entityInteractions) {
        panel.clean()
        const geometryDiv = d3
            .select('.' + _divId)
            .select('#' + _divId + '-geometry')
            .style('grid-row', '2 / -2')
            .style('grid-column', '1 / -1')

        const div = $('#' + _divId + '-geometry')
        const bboxW = div.width()
        const bboxH = div.height()

        var groupLower, groupHigher, svgPath
        if (_geometryDim.type === 'geojson') {
            const autoMargin = Math.abs(bboxH - bboxW) / 2
            const setMargin = layout('yAxisMargin', true)
            const labelSize = 80
            const startCorner = bboxW < bboxH ? [setMargin, autoMargin] : [autoMargin, setMargin]
            const endCorner = bboxW < bboxH ? [bboxW - setMargin - labelSize, bboxH - autoMargin] : [bboxW - autoMargin - labelSize, bboxH - setMargin]
            _geometrySize = bboxW

            var projection = d3.geoMercator()
                .rotate([0, 0, _geometryDim.rotation])
                .fitExtent([startCorner, endCorner], _geometryDim.content);
            svgPath = d3.geoPath().projection(projection)
        } else {
            svgPath = function (path) {
                return path
            }
        }
        groupHigher = _geometryDim.content.features.filter(f => f.properties.hierarchical_level === 'parent')
        groupLower = _geometryDim.content.features.filter(f => f.properties.hierarchical_level !== 'parent')
        groupLower.forEach(f => {
            if (f.properties.coordinates) {
                _centroids[f.properties.uri] = svgPath.centroid({
                    type: "Feature",
                    geometry: {
                        type: "Point",
                        coordinates: f.properties.coordinates
                    }
                })
            } else {
                _centroids[f.properties.uri] = svgPath.centroid(f)
            }
        })

        const geometryLayout = geometryDiv
            .select('#' + _divId + '-geometry-svg')
            .attr('width', bboxW)
            .attr('height', bboxH)
            .style('background-color', '#f7f7f7')

        geometryLayout
            .select('.geometry-features')
            .selectAll('.geometry-path')
            .data(() => groupLower)
            .enter()
            .append('path')
            .attr('class', 'geometry-path')
            .attr('id', d => 'geometry-path-' + validCssSelector(d.properties.uri))
            .attr('d', svgPath)
            .style('stroke', '#000')
            .style('stroke-width', '1px')
            // COMMENT NEXT LINE FOR PAPER CONF
            .style('stroke-dasharray', 2)
            .style('fill', (d) => {
                return '#d9d9d9'
            })
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.properties.name))
            .on('mouseout', (event, d) => entityInteractions.mouseOut(event))
            .on('click', function (event, d) {
                entityInteractions.click(event, 'view', d.properties.node, _specificView.getDimName(), d.properties.name)
                d3.select(this).raise()
            })
            .on('contextmenu', (event, d) => {
                const entityMenu = entityInteractions.contextMenu('view', d.properties.node, _specificView.getDimName(), d.properties.name)
                if (entityMenu) d3.contextMenu(entityMenu)(event)
            })

        geometryLayout
            .select('.geometry-features-parent')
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

    return panel
}