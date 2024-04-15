import dimensions from './dimensions.js'
import aggregations from './aggregations.js'
import order from './order.js'
import datasets from './dataset.js'
import {helpText} from './help.js'
import geometries from './geometries.js'
import viewModes from "./view-modes.js";

export default function uiSelectors() {
    var _dimensions
    var _aggregations
    var _order
    var _hsl
    var _geometries
    var uiSelectors = {}

    // INIT
    uiSelectors.hsl = function (hsl) {
        _hsl = hsl
        _dimensions = dimensions().hsl(hsl)
        _aggregations = aggregations().init(uiSelectors)
        _order = order().init()
        datasets().hsl(hsl)
        _geometries = viewModes().init(uiSelectors)
        return uiSelectors
    }

    uiSelectors.dimensions = function (values) {
        _dimensions.setConfig(values)
        uiSelectors.geometries(values)
        return uiSelectors
    }

    uiSelectors.aggregations = function (values) {
        _aggregations.setConfig(values)
        return uiSelectors
    }

    uiSelectors.updateAggregators = function () {
        _aggregations.updateAggregators()
        return uiSelectors
    }

    uiSelectors.geometries = function (dims) {
        _geometries.setConfig(dims)
        return uiSelectors
    }

    // GETTERS
    uiSelectors.getAllDimensions = function () {
        return _dimensions.getAll()
    }

    uiSelectors.getActiveDimensions = function () {
        return _dimensions.activeAll()
    }

    uiSelectors.getSingleActiveDimension = function (axis) {
        return _dimensions.active(axis)
    }

    uiSelectors.getActiveAggregations = function () {
        return _aggregations.activeAll()
    }

    uiSelectors.getAllSelections = function () {
        const r = {}
        r['dim'] = _dimensions.activeAll()
        r['aggr'] = _aggregations.activeAll()
        r['order'] = _order.activeAll()
        r['geometries'] = _geometries.getActiveGeometries()
        return r
    }

    uiSelectors.getSceneMode = function () {
        return _geometries.getSceneMode()
    }

    uiSelectors.getViewMode = function () {
        return _geometries.getViewMode()
    }

    uiSelectors.getChartMode = function () {
        return _geometries.getChartMode()
    }

    uiSelectors.getAllGeometries = function () {
        return _geometries.getAllGeometries()
    }

    uiSelectors.getActiveGeometries = function () {
        return _geometries.getActiveGeometries()
    }

    uiSelectors.getSceneGeometry = function () {
        return _geometries.getSceneGeometry()
    }

    uiSelectors.getGeometryDimension = function (dim) {
        return _geometries.getGeometryDimension(dim)
    }

    // SETTERS
    uiSelectors.setGeometryData = function (geometryData) {
        return _geometries.setGeometryData(geometryData)
    }

    uiSelectors.changeAggregation = function () {
        _hsl.changeAggregation()
    }

    uiSelectors.changeSceneMode = function () {
        _hsl.changeSceneMode()
    }

    uiSelectors.changeViewMode = function () {
        _hsl.changeViewMode()
    }

    uiSelectors.changeChartMode = function () {
        _hsl.changeChartMode()
    }

    uiSelectors.addHelp = function () {
        d3.select('body')
            .selectAll('#helpContent')
            .data([1])
            .enter()
            .append('section')
            .attr('id', 'helpContent')
            .html(helpText())
        $('#helpContent').popup({
            pagecontainer: '#hsl-main',
            escape: false,
        })
        return uiSelectors
    }

    uiSelectors.reset = function () {
        d3.select('.datasets-panel').remove()
        _geometries.reset()
    }
    return uiSelectors
}
