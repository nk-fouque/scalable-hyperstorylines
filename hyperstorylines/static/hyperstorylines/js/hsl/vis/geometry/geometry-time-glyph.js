import * as style from "../style/stories.js";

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
        _geometryDimName = geometry['time-glyph'][0]
        return _uiSelectors.getGeometryDimension(_geometryDimName)
    }

    view.clean = function () {
    }

    view.prepareScroll = function () {
    }

    view.handleScrollLinks = function (path, yPos, t) {
    }

    view.updateScroll = function (entityInteractions, selections, geometrySize, centroids) {
    }

    view.updateSelected = function (data, selections) {
        const isSelectionActive = data.isSelectionActive()
        d3.select('#' + _divId)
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

        d3.select('#' + _divId)
            .selectAll('.link-scene-geometry')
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

    return view
}