import * as style from "../style/stories.js";
import {cleanName, narrativeLink} from "../../hsl-utils.js";
import {getLineOpacity} from "../style/stories.js";

export default function geometryTimeGlyph() {
    var view = {}
    var _data
    var _uiSelectors
    var _geometryDimName
    var _divId

    view.init = function (data, uiselectors) {
        _data = data
        _uiSelectors = uiselectors
        return view
    }

    view.setDiv = function (divId) {
        _divId = divId
    }

    view.createContainers = function () {
        return view
    }

    view.geometry = function (geometry) {
        for (let dimName of geometry['time-glyph']) {
            if (_uiSelectors.getGeometryDimension(dimName)) {
                _geometryDimName = dimName
                return _uiSelectors.getGeometryDimension(_geometryDimName)
            }
        }
    }

    view.draw = function (entityInteractions, centroids) {
        // const geometry = _uiSelectors.getGeometryDimension(_geometryDimName)
    }

    view.clean = function () {
        const divSvg = d3.select('#' + _divId + '-geometry-svg')
        divSvg
            .selectAll('circle')
            .remove()
    }

    view.prepareScroll = function () {
    }

    view.handleScrollLinks = function (path, yPos, t) {
    }

    view.updateScroll = function (entityInteractions, selections, geometrySize, centroids) {
        const geometry = _uiSelectors.getGeometryDimension(_geometryDimName)
        d3
            .select('#' + _divId + '-geometry-svg')
            .selectAll('circle')
            .data(() => {
                const newData = []
                geometry.content.features.forEach(f => {
                    if (f.properties.node.isFake) return
                    const tmp = {}
                    tmp.coords = centroids[f.properties.node.name]
                    tmp.name = f.properties.name
                    tmp.character = f.properties.node
                    newData.push(tmp)
                })
                return newData
            })
            .enter()
            .append('circle')
            .attr('r', 3)
            .attr('class', 'appearance')
            .attr('cx', d => d.coords[0])
            .attr('cy', d => d.coords[1])
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.name))
            .on('mouseout', d => entityInteractions.mouseOut())
            .on('click', (event, d) => entityInteractions.click(event, 'geometry', d.node, 'yDimLine'))

        const top = $('#' + _divId + '-geometry-svg').offset().top
        var domainV = 0
        d3.selectAll('.link-geometry').remove()
        d3
            .select('#' + _divId + '-geometry-svg')
            .selectAll('.link-geometry')
            .data(() => {
                const newData = []
                geometry.content.features.forEach(f => {
                    const div = d3.select('#storyline-' + cleanName(f.properties.name, ' ', '_')).select('.hsl-storyline-label').node()
                    if (div === null) return
                    const bbox = div.getBoundingClientRect()
                    const coords = centroids[f.properties.node.name]
                    const point = []
                    point[0] = [coords[0], coords[1]] // source
                    point[1] = [bbox.x + 10, bbox.y - top + 15] // target
                    const tmp = {}
                    tmp.point = point
                    tmp.name = f.properties.name
                    tmp.node = f.properties.node
                    newData.push(tmp)
                    domainV += bbox.height
                })
                return newData
            })
            .enter()
            .append('path')
            .attr('class', 'link-geometry')
            .attr('d', d => narrativeLink(d.point))
            .style('fill', 'none')
            .style('stroke', style.getLineColor())
            .style('stroke-width', '3px')
            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('mouseover', (event, d) => entityInteractions.mouseOver(event, d.name))
            .on('mouseout', () => entityInteractions.mouseOut())
            .on('click', (event, d) => entityInteractions.click(event, 'geometry', d.node, 'yDimLine'))

        view.updateSelected(_data, selections)
    }

    view.scrollIntoView = function (entity, storylines) {
        if (entity.type === _geometryDimName) {
            storylines.forEach(c => c.scrollIntoView(entity))
        }
    }

    view.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        const div = d3.select('.' + _divId)
        div
            .selectAll('.geometry-path')
            .style('stroke', (d) => {
                if (d.properties.highlighted) return 'red'
                const isSelected = data.isEntitySelected(d.properties.node, selections)
                const isProxySelected = data.isEntityProxySelected(d.properties.node)
                return style.getSceneCircleFillColor(isSelected)
            })
            .style('fill-opacity', (d) => {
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
                if (isSelectionActive && (isSelected || isRelatedSelected)) return 3
                // PAPER CONF
                //if (isSelectionActive && (isSelected || isRelatedSelected)) return 2
                return 1
            })

        div
            .selectAll('.link-geometry')
            .style('stroke', (d) => {
                const isSelected = data.isEntitySelected(d.node, selections)
                const lineC = style.getLineColor(isSelected)
                if (isSelected) {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', '5px solid ' + lineC)
                } else {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', 'none')
                }
                return lineC
            })
            .style('opacity', (d) => {
                const isSelected = data.isEntitySelected(d.node, selections)
                const isRelatedSelected = data.isEntityRelatedSelected(
                    d.node,
                    selections,
                )
                return style.getLineOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
    }

    return view
}