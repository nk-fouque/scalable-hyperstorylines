import {alertError} from "./errors.js";
import {validCssSelector} from "../hsl-utils.js";

export default function dimensions() {
    var dimensions = {}

    var _active
    var _hsl
    var _dimsConfig
    var _allDimensions
    var _activeNames

    dimensions.hsl = function (hsl) {
        _hsl = hsl
        _active = {
            x: undefined,
            y: undefined,
            z: undefined,
        }
        _activeNames = {
            x: undefined,
            y: undefined,
            z: undefined,
        }
        createContainers()
        return dimensions
    }

    // INITIALIZATION
    function createContainers() {
        // X DIMENSION
        const bgXMain = d3.select('.hsl-xselector').append('div').attr('class', 'btn-group')
        const bgX = bgXMain.append('div').attr('class', 'btn-group')
        bgX
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'xDimSelects_label')
        const btXDrop = bgX.append('div').attr('class', 'dropdown-menu').attr('id', 'xDimSelects')
        bgXMain
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'reorderX')
            .attr('value', 'time')
            .html('Order X by abc')

        // Y DIMENSION
        const bgY = d3.select('.hsl-yselector').append('div').attr('class', 'btn-group')
        bgY
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'yDimSelects_label')
        const btYDrop = bgY.append('div').attr('class', 'dropdown-menu').attr('id', 'yDimSelects')


        // Z DIMENSION
        const bgZMain = d3.select('.hsl-zselector').append('div').attr('class', 'btn-group')
        const bgZ = bgZMain.append('div').attr('class', 'btn-group')
        bgZ
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'zDimSelects_label')
        const btZDrop = bgZ.append('div').attr('class', 'dropdown-menu').attr('id', 'zDimSelects')
        bgZMain
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'reorderZ')
            .attr('value', 'time')
            .html('Order nested entities by abc')
    }

    function addListeners() {
        for (let d in _activeNames) {
            d3.select('#' + d + 'DimSelects').selectAll('.dropdown-item')
                .on('click', (event) => {
                    d3.select('#' + d + 'DimSelects').selectAll('.dropdown-item').classed('active', false)
                    d3.select(event.target).classed('active', true)
                    const dimUri = d3.select(event.target).node().getAttribute('uri')
                    _activeNames[d] = dimensions.getSingleName(dimUri)
                    _active[d] = dimUri
                    updateAllDimensions()
                    _hsl.changeDimension()
                })
        }
        $('#reorderX').on('click', (event) => {
            var button = d3.select(event.target).node()
            if (button.value === 'time') {
                button.value = 'abc'
                button.innerText = 'Order X by time'
            } else {
                button.value = 'time'
                button.innerText = 'Order X by abc'
            }
            _hsl.changeOrder()
        })
        $('#reorderZ').on('click', (event) => {
            var button = d3.select(event.target).node()
            if (button.value === 'time') {
                button.value = 'abc'
                button.innerText = 'Order nested entities by time'
            } else {
                button.value = 'time'
                button.innerText = 'Order nested entities by abc'
            }
            _hsl.reorderExpandedScenes()
        })
    }

    dimensions.setConfig = function (dims) {
        _dimsConfig = dims
        _allDimensions = {}
        for (let d in dims) {
            _allDimensions[d] = dims[d].IRI
        }
        initActive()
        return dimensions
    }

    function initActive() {
        _activeNames = {}
        console.log(_dimsConfig)
        for (let d in _dimsConfig) {
            const dim = _dimsConfig[d]
            if (dim.default !== "") {
                _activeNames[dim.default] = dim.name
                _active[dim.default] = dim.IRI
            }
            for (let a of dim.available) {
                d3.select('#' + a + 'DimSelects')
                    .append('a')
                    .attr('class', 'dropdown-item')
                    .attr('id', validCssSelector(dim.IRI))
                    .attr('uri', dim.IRI)
                    .html(dim.name)
            }
        }
        if (_active.x === undefined|| _active.y === undefined|| _active.z === undefined) {
            alertError("No dimension for at least one of the axes")
            console.warn(_active)
        }
        addListeners()
        updateAllDimensions()
    }

    function updateAllDimensions() {
        clearAllDimensions()
        console.log(_active)
        d3.select('#xDimSelects').select('#' + validCssSelector(_active['y'])).classed('disabled', true)
        d3.select('#yDimSelects').select('#' + validCssSelector(_active['x'])).classed('disabled', true)
        d3.select('#zDimSelects').select('#' + validCssSelector(_active['y'])).classed('disabled', true)
        d3.select('#zDimSelects').select('#' + validCssSelector(_active['x'])).classed('disabled', true)
        d3.select('#xDimSelects').select('#' + validCssSelector(_active['x'])).classed('active', true)
        d3.select('#yDimSelects').select('#' + validCssSelector(_active['y'])).classed('active', true)
        d3.select('#zDimSelects').select('#' + validCssSelector(_active['z'])).classed('active', true)
        d3.select('#xDimSelects_label').node().innerHTML = 'Related-by entities (' + _activeNames['x'] + ') →'
        d3.select('#yDimSelects_label').node().innerHTML = '↓ Story entities (' + _activeNames['y'] + ')'
        d3.select('#zDimSelects_label').node().innerHTML = '<text class="inner-button-text"> &nbsp Nested entities (' + _activeNames['z'] + ') </text>'
    }

    function clearAllDimensions() {
        for (var currentDim in _allDimensions) {
            d3.select('#xDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('disabled', false)
            d3.select('#yDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('disabled', false)
            d3.select('#zDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('disabled', false)
            d3.select('#xDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('active', false)
            d3.select('#yDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('active', false)
            d3.select('#zDimSelects').select('#' + validCssSelector(_allDimensions[currentDim])).classed('active', false)
        }
        if (_active['z'] === _active['x'] || _active['z'] === _active['y']) {
            _active['z'] = ''
            for (var dim in _allDimensions) {
                if (dim !== _active['x'] && dim !== _active['y']) {
                    _activeNames['z'] = dim
                    _active['z'] = _allDimensions[dim]
                    break
                }
            }
        }
    }

    // GETTERS
    dimensions.getAll = function () {
        return _allDimensions
    }

    dimensions.active = function (axis) {
        return _active[axis]
    }

    dimensions.activeAll = function () {
        return _active
    }

    dimensions.getSingleActiveName = function (dim) {
        return _activeNames[dim]
    }

    dimensions.getActiveNames = function () {
        return _activeNames
    }

    dimensions.getSingleName = function (dimURI) {
        for (let dim in _allDimensions) {
            if (_allDimensions[dim] === dimURI) {
                return dim
            }
        }
    }

    return dimensions
}