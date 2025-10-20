import datasets from './dataset.js'
import displays from "./displays.js";
import baseType from "./base-type.js";
import dimensionSelect from "./dimension-select.js";
import {getMaxDate, getMinDate} from "../session/options.js";

export default function uiSelectors() {
    var _datasets
    var _base
    var _xDimension
    var _yDimension
    var _zDimension

    var _coordinated
    var _timesplit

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
        return uiSelectors
    }

    uiSelectors.show = function () {
        _xDimension = dimensionSelect().hsl(_hsl, 'x').setOrderable(true).setAggrOptional(false).show()
        _yDimension = dimensionSelect().hsl(_hsl, 'y').setColorable(true).setFilterable(true).show()
        _zDimension = dimensionSelect().hsl(_hsl, 'z').setOrderable(true).setOptional(true).setMappable(true).show()
        _coordinated = dimensionSelect().hsl(_hsl, 'coordinated-view', 'Coordinated View').setOptional(true).setMappable(true).setCanBeEmpty(true).show()
        _timesplit = dimensionSelect().hsl(_hsl, 'time-glyph', 'Timeline Split').setOptional(true).setMappable(true, true).setCanBeEmpty(true).setOrderable(true).setAggrOptional(false).show()
        _displays = displays().init(uiSelectors)
        return uiSelectors
    }

    uiSelectors.createContainers = function () {
        _datasets.createContainers()
        _base.createContainers()
        return uiSelectors
    }

    uiSelectors.loadDatasetList = function (data) {
        _datasets.loadDatasetList(data)
        return uiSelectors
    }

    uiSelectors.baseType = function (dataset, types, defaultType) {
        _base.types(dataset, types, defaultType)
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
        _coordinated.setConfig(values, datasetName)
        _timesplit.setConfig(values, datasetName)
        uiSelectors.displays()
        _hsl.changeDimension()
        return uiSelectors
    }

    uiSelectors.aggregations = function () {
        return uiSelectors
    }

    uiSelectors.colors = function () {
        return uiSelectors
    }

    uiSelectors.displays = function () {
        _displays.setConfig()
        return uiSelectors
    }

    uiSelectors.getDims = function () {
        return {
            'x': _xDimension,
            'y': _yDimension,
            'z': _zDimension,
            'coordinated-view': _coordinated,
            'time-glyph': _timesplit
        }
    }

    uiSelectors.propertyDimensionMenu = function (propertyUri, label, event) {
        const dims = uiSelectors.getDims()
        const contextMenu = [{title: 'Use ' + label + ' as Dimension'}]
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

    uiSelectors.propertyAggregationMenu = function (propertyUri, label, event) {
        const dims = uiSelectors.getDims()
        const contextMenu = [{title: 'Use as aggregation'}]

        for (let d in dims) {
            const availableAggs = dims[d].getAvailableAggregations()
            for (let aggDim in availableAggs[availableAggs.length - 1]) {
                if (aggDim === propertyUri) {
                    contextMenu.push(
                        {
                            title: 'Aggregate ' + dims[d].getActiveName() + ' (' + d + ') by ' + label,
                            action: () => {
                                dims[d].addAggregation(availableAggs[availableAggs.length - 1][aggDim])
                            }
                        })
                    if (dims[d].getColorable()) {
                        contextMenu.push(
                            {
                                title: 'Color ' + dims[d].getActiveName() + ' (' + d + ') by ' + label,
                                action: () => {
                                    dims[d].changeColor(availableAggs[availableAggs.length - 1][aggDim])
                                }
                            })
                    }
                }
            }
        }
        return d3.contextMenu(contextMenu)(event)
    }

    // GETTERS
    uiSelectors.getAllSelections = function () {
        const r = {}
        r['baseType'] = _base.getActive()
        r['dim'] = uiSelectors.getActiveDimensions()
        r['aggr'] = uiSelectors.getActiveAggregations()
        r['displays'] = _displays.getActiveDisplays()
        r['layoutMode'] = uiSelectors.getActiveLayoutMode()
        r['serialized'] = uiSelectors.getAllSerialized()
        r['geometry'] = _displays.getActiveMaps()
        return r
    }

    uiSelectors.getBaseType = function () {
        return _base.getActive()
    }

    uiSelectors.getBaseTypeName = function () {
        return _base.getActiveName()
    }

    uiSelectors.getAllDimensions = function () {
        return _allDims
    }

    uiSelectors.getActiveDimensions = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getActive()
        }
        return result
    }

    uiSelectors.getActiveDimensionNames = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getActiveName()
        }
        return result
    }

    uiSelectors.getActiveDimensionTypes = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getActiveType()
        }
        return result
    }

    uiSelectors.getSingleActiveDimension = function (axis) {
        const dims = uiSelectors.getDims()
        return dims[axis].getActive()
    }

    uiSelectors.getSingleActiveDimensionName = function (axis) {
        const dims = uiSelectors.getDims()
        return dims[axis].getActiveName()
    }

    uiSelectors.getDimensionName = function (uri) {
        return _allDims[uri].name
    }

    uiSelectors.getActiveAggregations = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getAggregations()
        }
        return result
    }

    uiSelectors.getActiveGeo = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getActiveGeo()
        }
        return result
    }

    uiSelectors.getAvailableMaps = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getAvailableMaps()
        }
        return result
    }

    uiSelectors.getSingleSerialized = function (axis, withMaps) {
        const dims = uiSelectors.getDims()
        return dims[axis].getSerialized(withMaps)
    }

    uiSelectors.getAllSerialized = function () {
        const dims = uiSelectors.getDims()
        const result = {}
        for (let d in dims) {
            result[d] = dims[d].getSerialized()
        }
        const activeDims = uiSelectors.getActiveDimensions()
        const activeDimsArray = Object.keys(activeDims).map(d => activeDims[d]?.uri)
        result['optional'] = _displays.getActiveDisplayDims().filter(d => activeDimsArray.indexOf(d) < 0)
        return result
    }

    uiSelectors.getAllAggregations = function () {
        return []
    }

    uiSelectors.getActiveLayoutMode = function () {
        return _yDimension.getLayoutMode()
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

    uiSelectors.getDates = function () {
        var result = {}
        const xFrom = getMinDate()
        if (xFrom !== undefined && xFrom !== '') {
            result['xFrom'] = xFrom
        }
        const xTo = getMaxDate()
        if (xTo !== undefined && xTo !== '') {
            result['xTo'] = xTo
        }
        return result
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

    uiSelectors.filterAxisByProperty = function (axis, property, index, value) {
        const dims = uiSelectors.getDims()
        dims[axis].filterByProperty(property, index, value)
    }

    uiSelectors.removeFilterAxisByProperty = function (axis, property, index, value) {
        const dims = uiSelectors.getDims()
        dims[axis].removeFilterByProperty(property, index, value)
    }

    uiSelectors.resetFilterAndSearch = function () {
        const dims = uiSelectors.getDims()
        dims.forEach(d => d.resetFilterAndSearch())
    }

    uiSelectors.reset = function () {
        // baseType().reset()
        // _xDimension.reset()
        // _yDimension.reset()
        // _zDimension.reset()
        _displays.reset()
        return uiSelectors
    }

    return uiSelectors
}
