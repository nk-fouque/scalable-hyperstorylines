import datasets from './dataset.js'
import displays from "./displays.js";
import baseType from "./base-type.js";
import dimensionSelect from "./dimension-select.js";
import {helpText} from "./help.js";

export default function uiSelectors() {
    var _datasets
    var _base
    var _xDimension
    var _yDimension
    var _zDimension
    var _allDims
    var _displays
    var _hsl
    var uiSelectors = {}

    // INIT
    uiSelectors.hsl = function (hsl) {
        _hsl = hsl
        _datasets = datasets().hsl(hsl)
        _base = baseType().hsl(hsl)
        _displays = displays().init(uiSelectors)
        uiSelectors.addHelp()
        return uiSelectors
    }

    uiSelectors.show = function () {
        _xDimension = dimensionSelect().hsl(_hsl, 'x', true, false)
        _yDimension = dimensionSelect().hsl(_hsl, 'y', false, true)
        _zDimension = dimensionSelect().hsl(_hsl, 'z', true, false)
        _displays = displays().init(uiSelectors)
        return uiSelectors
    }

    uiSelectors.createContainers = function () {
        _datasets.createContainers()
        _base.createContainers()
        return uiSelectors
    }

    uiSelectors.baseType = function (dataset, types) {
        _base.types(dataset, types)
        return uiSelectors
    }

    uiSelectors.dimensions = function (values, datasetName) {
        _allDims = {}
        for (let d in values) {
            _allDims[d] = values[d]
        }
        _xDimension.setConfig(values, datasetName)
        _yDimension.setConfig(values, datasetName)
        _zDimension.setConfig(values, datasetName)
        uiSelectors.displays(values, datasetName)
        _hsl.changeDimension()
        return uiSelectors
    }

    uiSelectors.aggregations = function () {
        return uiSelectors
    }

    uiSelectors.colors = function () {
        return uiSelectors
    }

    uiSelectors.displays = function (dims) {
        _displays.setConfig(dims)
        return uiSelectors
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

    uiSelectors.propertyDimensionMenu = function (propertyUri, event) {
        const dims = {'x': _xDimension, 'y': _yDimension, 'z': _zDimension}
        const contextMenu = [{title: 'Use as Dimension'}]
        for (let d of _allDims[propertyUri].available) {
            contextMenu.push(
                {
                    title: 'Use as ' + d + ' axis',
                    action: () => {
                        dims[d].setDimension(propertyUri)
                    }
                })
        }

        return d3.contextMenu(contextMenu)(event)
    }

    // GETTERS
    uiSelectors.getAllSelections = function () {
        const r = {}
        r['baseType'] = _base.getActive()
        r['dim'] = uiSelectors.getActiveDimensions()
        r['aggr'] = uiSelectors.getActiveAggregations()
        r['colors'] = uiSelectors.getActiveColor()
        r['colorType'] = uiSelectors.getActiveColorType()
        r['order'] = uiSelectors.getActiveOrders()
        r['displays'] = _displays.getActiveDisplays()
        return r
    }

    uiSelectors.getAllDimensions = function () {
        return _allDims
    }

    uiSelectors.getActiveDimensions = function () {
        const result = {}
        result['x'] = _xDimension.getActive()
        result['y'] = _yDimension.getActive()
        result['z'] = _zDimension.getActive()
        return result
    }

    uiSelectors.getActiveDimensionNames = function () {
        const result = {}
        result['x'] = _xDimension.getActiveName()
        result['y'] = _yDimension.getActiveName()
        result['z'] = _zDimension.getActiveName()
        return result
    }

    uiSelectors.getActiveDimensionTypes = function () {
        const result = {}
        result['x'] = _xDimension.getActiveType()
        result['y'] = _yDimension.getActiveType()
        result['z'] = _zDimension.getActiveType()
        return result
    }

    uiSelectors.getSingleActiveDimension = function (axis) {
        var _dimension = {
            'x': _xDimension,
            'y': _yDimension,
            'z': _zDimension
        }
        return _dimension[axis].getActive()
    }

    uiSelectors.getSingleActiveDimensionName = function (axis) {
        var _dimension = {
            'x': _xDimension,
            'y': _yDimension,
            'z': _zDimension
        }
        return _dimension[axis].getActiveName()
    }

    uiSelectors.getDimensionName = function (uri) {
        return Object.keys(_allDims).find(key => _allDims[key] === uri);
    }

    uiSelectors.getActiveOrders = function () {
        const result = {}
        result['x'] = _xDimension.getOrder()
        result['y'] = _yDimension.getOrder()
        result['z'] = _zDimension.getOrder()
        return result
    }

    uiSelectors.getActiveAggregations = function () {
        const result = {}
        result['x'] = _xDimension.getAggregations()
        result['y'] = _yDimension.getAggregations()
        result['z'] = _zDimension.getAggregations()
        return result

    }

    uiSelectors.getAllAggregations = function () {
        return []
    }

    uiSelectors.getActiveColor = function () {
        return _yDimension.getColor()
    }

    uiSelectors.getActiveColorType = function () {
        return _yDimension.getColorType()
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

    uiSelectors.changeSceneMode = function () {
        _hsl.changeSceneMode()
    }

    uiSelectors.changeViewMode = function () {
        _hsl.changeViewMode()
    }

    uiSelectors.changeChartMode = function () {
        _hsl.changeChartMode()
    }

    uiSelectors.reset = function () {
        // baseType().reset()
        // _xDimension.reset()
        // _yDimension.reset()
        // _zDimension.reset()
        _displays.reset()
        return uiSelectors
    }

    uiSelectors.getSingleDimensionName = function (type) {
        return _zDimension.getSingleName(type)
    }

    return uiSelectors
}
