import dimensions from './dimensions.js'
import aggregations from './aggregations.js'
import order from './order.js'
import datasets from './dataset.js'
import {helpText} from './help.js'
import displays from "./displays.js";
import colors from "./colors.js";

export default function uiSelectors() {
    var _dimensions
    var _aggregations
    var _colors
    var _order
    var _hsl
    var _displays
    var uiSelectors = {}

    // INIT
    uiSelectors.hsl = function (hsl) {
        _hsl = hsl
        _dimensions = dimensions().hsl(hsl)
        _aggregations = aggregations().init(uiSelectors)
        _colors = colors().init(uiSelectors)
        _order = order().init()
        datasets().hsl(hsl)
        _displays = displays().init(uiSelectors)
        return uiSelectors
    }

    uiSelectors.dimensions = function (values) {
        _dimensions.setConfig(values)
        uiSelectors.displays(values)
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

    uiSelectors.colors = function (values) {
        _colors.setConfig(values)
        return uiSelectors
    }

    uiSelectors.updateColors = function (dim) {
        _colors.updateColors(dim)
        return uiSelectors
    }

    uiSelectors.displays = function (dims) {
        _displays.setConfig(dims)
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

    uiSelectors.getAllAggregations = function () {
        return _aggregations.getAll()
    }

    uiSelectors.getActiveColors = function () {
        return _colors.active()
    }

    uiSelectors.getAllSelections = function () {
        const r = {}
        r['dim'] = _dimensions.activeAll()
        r['dimNames'] = _dimensions.getActiveNames()
        r['aggr'] = _aggregations.activeAll()
        r['aggrTypes'] = _aggregations.activeTypes()
        r['colors'] = _colors.active()
        r['order'] = _order.activeAll()
        r['displays'] = _displays.getActiveDisplays()
        return r
    }

    uiSelectors.getSceneMode = function () {
        return _displays.getSceneMode()
    }

    uiSelectors.getViewMode = function () {
        return _displays.getViewMode()
    }

    uiSelectors.getChartMode = function () {
        return _displays.getChartMode()
    }

    uiSelectors.getAllGeometries = function () {
        return _displays.getAllGeometries()
    }

    uiSelectors.getActiveDisplays = function () {
        return _displays.getActiveDisplays()
    }

    uiSelectors.getSceneGeometry = function () {
        return _displays.getSceneGeometry()
    }

    uiSelectors.getGeometryDimension = function (dim) {
        return _displays.getGeometryDimension(dim)
    }

    // SETTERS
    uiSelectors.setGeometryData = function (geometryData) {
        return _displays.setGeometryData(geometryData)
    }

    uiSelectors.changeAggregation = function (dim, dim_id) {
        _hsl.changeAggregation(dim, dim_id)
    }

    uiSelectors.changeColor = function () {
        _hsl.changeColor()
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
        _displays.reset()
    }

    uiSelectors.getActiveDimensionsNames = function () {
        return _dimensions.getActiveNames()
    }

    uiSelectors.getSingleActiveDimensionName = function (d) {
        return _dimensions.getSingleActiveName(d)
    }

    uiSelectors.getSingleDimensionName = function (d) {
        return _dimensions.getSingleName(d)
    }
    return uiSelectors
}
