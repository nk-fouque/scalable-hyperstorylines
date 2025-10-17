import {validCssSelector} from "../hsl-utils.js";

export default function displays() {
    var modes = {}
    var _uiSelectors
    var _availableGeometry
    var _activeGeo
    var _selectedDims
    // var _sceneMode

    modes.init = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _availableGeometry = {}
        _activeGeo = {
            'cluster-glyph': undefined,
            'coordinated-view': undefined,
        }
        _selectedDims = {
            'cluster-glyph': undefined,
            'coordinated-view': undefined,
            'time-glyph': []
        }
        // _sceneMode = 'default'
        createContainers()
        return modes
    }

    modes.reset = function () {
        _selectedDims = {
            'cluster-glyph': undefined,
            'coordinated-view': undefined,
            'time-glyph': []
        }
    }

    function createContainers() {
        const bgGeometry = d3
            .select('.hsl-timelineselector')
            .append('btn-group')
            .append('div')
            .attr('class', 'btn-group')
        // bgGeometry
        //     .append('button')
        //     .attr('class', 'btn btn-secondary')
        //     .attr('id', 'geometryZ')
        //     .attr('disabled', true)
        //     .html('Activate Cluster Glyphs')

        // bgGeometry
        //     .append('button')
        //     .attr('type', 'button')
        //     .attr('class', 'btn btn-secondary dropdown-toggle')
        //     .attr('data-bs-toggle', 'dropdown')
        //     .attr('aria-haspopup', 'true')
        //     .attr('aria-expanded', 'false')
        //     .attr('id', 'coordinatedDimSelects_label')
        // bgGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'coordinatedDimSelects')
        //
        // bgGeometry
        //     .append('button')
        //     .attr('type', 'button')
        //     .attr('class', 'btn btn-secondary dropdown-toggle')
        //     .attr('data-bs-toggle', 'dropdown')
        //     .attr('aria-haspopup', 'true')
        //     .attr('aria-expanded', 'false')
        //     .attr('id', 'zGlyphDimSelects_label')
        // bgGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'zGlyphDimSelects')

        bgGeometry
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'timesplitDimSelects_label')
        bgGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'timesplitDimSelects')
    }

    function buttonsText() {
        d3.select('#timesplitDimSelects_label')
    }

    function addListeners() {
        // d3.select('#geometryZ')
        //     .on('click', (event) => {
        //         if (_sceneMode === 'default') {
        //             _sceneMode = 'cluster-glyph'
        //         } else {
        //             _sceneMode = 'default'
        //         }
        //         updateAllDimensions()
        //         _uiSelectors.changeSceneMode()
        //     })
        // d3.select('#coordinatedDimSelects').selectAll('.dropdown-item')
        //     .on('click', (event) => {
        //         const dim = event.target.attributes.uri.nodeValue
        //         if (_selectedDims['coordinated-view'] === dim) {
        //             _selectedDims['coordinated-view'] = undefined
        //         } else {
        //             _selectedDims['coordinated-view'] = dim
        //         }
        //         updateAllDimensions()
        //         _uiSelectors.changeViewMode()
        //     })
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item')
            .on('click', (event) => {
                const dim = event.target.attributes.uri.nodeValue
                const idx = _selectedDims['time-glyph'].indexOf(dim)
                if (idx > -1) {
                    _selectedDims['time-glyph'].splice(idx, 1)
                } else {
                    _selectedDims['time-glyph'].push(dim)
                }
                updateAllDimensions()
                _uiSelectors.changeChartMode()
            })
        // d3.select('#zGlyphDimSelects').selectAll('.dropdown-item')
        //     .on('click', (event) => {
        //         const dim = event.target.attributes.uri.nodeValue
        //         if (_selectedDims['cluster-glyph'] === dim) {
        //             _selectedDims['cluster-glyph'] = undefined
        //         } else {
        //             _selectedDims['cluster-glyph'] = dim
        //         }
        //         updateAllDimensions()
        //         _uiSelectors.changeSceneMode()
        //     })
    }

    function initActive() {
        const allDims = _uiSelectors.getAllDimensions()
        // for (let d in _availableGeometry) {
        //     d3.select('#coordinatedDimSelects')
        //         .append('a')
        //         .attr('class', 'dropdown-item')
        //         .attr('id', 'coordinated_' + validCssSelector(d))
        //         .attr('uri', d)
        //         .html(_availableGeometry[d].name)
        //
        //     d3.select('#zGlyphDimSelects')
        //         .append('a')
        //         .attr('class', 'dropdown-item')
        //         .attr('id', 'zGlyph_' + validCssSelector(d))
        //         .attr('uri', d)
        //         .html(_availableGeometry[d].name)
        // }
        for (let d in allDims) {
            d3.select('#timesplitDimSelects')
                .append('a')
                .attr('class', 'dropdown-item')
                .attr('id', validCssSelector(allDims[d].uri))
                .attr('uri', allDims[d].uri)
                .html(allDims[d].name)
        }
        updateAllDimensions()
        addListeners()
    }

    function updateAllDimensions() {
        clearAllDimensions()
        // const zGeometry = _selectedDims['cluster-glyph']
        //
        // d3.select('#geometryZ')
        //     .attr('disabled', (zGeometry !== undefined) ? null : true)
        //     .html(() => {
        //         if (_sceneMode === 'cluster-glyph') {
        //             return 'Deactivate Cluster Glyphs'
        //         } else {
        //             return 'Activate Cluster Glyphs'
        //         }
        //     })

        // d3.select('#coordinatedDimSelects_label')
        //     .html(() => {
        //         if (modes.getViewMode() === 'coordinated-view') {
        //             return 'Deactivate Coordinated View'
        //         } else {
        //             return 'Activate Coordinated View'
        //         }
        //     })
        //     .attr('disabled', _activeGeo['coordinated-view'] ? null : true)
        // if (_selectedDims['coordinated-view']) {
        //     d3.select('#coordinatedDimSelects')
        //         .select('#' + validCssSelector(_selectedDims['coordinated-view']))
        //         .classed('active', true)
        // }
        //
        // d3.select('#zGlyphDimSelects_label')
        //     .html(() => {
        //         if (modes.getSceneMode() === 'cluster-glyph') {
        //             return 'Deactivate Z Glyph'
        //         } else {
        //             return 'Activate Z Glyph'
        //         }
        //     })
        //     .attr('disabled', _activeGeo['cluster-glyph'] ? null : true)
        // if (_selectedDims['cluster-glyph']) {
        //     d3.select('#zGlyphDimSelects')
        //         .select('#' + validCssSelector(_selectedDims['cluster-glyph']))
        //         .classed('active', true)
        // }

        d3.select('#timesplitDimSelects_label')
            .html(() => {
                if (modes.getViewMode() === 'time-glyph') {
                    return 'Deactivate Time Glyph'
                } else {
                    return 'Activate Time Glyph'
                }
            })
            .attr('disabled', (Object.keys(_uiSelectors.getAllDimensions()).length > 0) ? null : true)
        const bgTimeGeometry = d3.select('#timesplitDimSelects')
        for (let dim of _selectedDims['time-glyph']) {
            bgTimeGeometry.select('#' + validCssSelector(dim)).classed('active', true)
        }
        const activeXDim = _uiSelectors.getSingleActiveDimensionName('x')
        bgTimeGeometry.select('#' + activeXDim).classed('disabled', true)
    }

    function clearAllDimensions() {
        // d3.select('#coordinatedDimSelects').selectAll('.dropdown-item').classed('disabled', false)
        // d3.select('#coordinatedDimSelects').selectAll('.dropdown-item').classed('active', false)
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item').classed('disabled', false)
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item').classed('active', false)
    }

    modes.setGeometryData = function (geometryData) {
        for (let dimName in geometryData) {
            _availableGeometry[dimName].content = geometryData[dimName].content
            _availableGeometry[dimName].type = geometryData[dimName].type
            _availableGeometry[dimName].rotation = geometryData[dimName].rotation
            _availableGeometry[dimName].id = dimName
        }
        return _selectedDims
    }

    modes.setConfig = function () {
        const activeGeos = _uiSelectors.getActiveGeo()
        const availableMaps = _uiSelectors.getAvailableMaps()

        console.debug(activeGeos)
        console.debug(availableMaps)

        _availableGeometry = {}
        if (activeGeos['coordinated']) {
            // _activeGeo['coordinated-view'] = true
            // for (let geoDim in availableMaps['coordinated']) {
            //     _availableGeometry[geoDim] = availableMaps['coordinated'][geoDim]
            // }
            _selectedDims['coordinated-view'] = activeGeos['coordinated']
            _availableGeometry[activeGeos['coordinated'].id] = activeGeos['coordinated']
        } else {
            _selectedDims['coordinated-view'] = undefined
        }

        if (activeGeos['z']) {
            // _activeGeo['cluster-glyph'] = true
            // for (let geoDim in availableMaps['z']) {
            //     _availableGeometry[geoDim] = availableMaps['z'][geoDim]
            // }
            _selectedDims['cluster-glyph'] = activeGeos['z']
            _availableGeometry[activeGeos['z'].id] = activeGeos['z']
        } else {
            _selectedDims['cluster-glyph'] = undefined
        }

        console.debug(_selectedDims)
        console.debug(_availableGeometry)

        initActive()
        return modes
    }

    modes.getAllGeometries = function () {
        return _availableGeometry
    }

    modes.getActiveDisplays = function () {
        return _selectedDims
    }

    modes.getActiveDisplayDims = function () {
        var res = []
        const activeGeos = _uiSelectors.getActiveGeo()
        // if (_selectedDims['coordinated-view']) {
        //     const geoDim = _.cloneDeep(activeGeos['y'])
        //     var recurDimY = geoDim
        //     while (recurDimY.aggr) {
        //         recurDimY = recurDimY.aggr
        //     }
        //     recurDimY['aggr'] = {
        //         uri: _availableGeometry[_selectedDims['coordinated-view']].entity_type,
        //         type: _availableGeometry[_selectedDims['coordinated-view']].aggregator_type,
        //         name: _availableGeometry[_selectedDims['coordinated-view']].name,
        //     }
        //     geoDim.id = _selectedDims['coordinated-view']
        //     res.push(geoDim)
        // }
        // if (_selectedDims['cluster-glyph']) {
        //     const geoDim = _.cloneDeep(activeGeos['z'])
        //     var recurDimZ = geoDim
        //     while (recurDimZ.aggr) {
        //         recurDimZ = recurDimZ.aggr
        //     }
        //     recurDimZ['aggr'] = {
        //         uri: _availableGeometry[_selectedDims['cluster-glyph']].entity_type,
        //         type: _availableGeometry[_selectedDims['cluster-glyph']].aggregator_type,
        //         name: _availableGeometry[_selectedDims['cluster-glyph']].name,
        //     }
        //     geoDim.id = _selectedDims['cluster-glyph']
        //     res.push(geoDim)
        // }
        // if (_selectedDims['time-glyph'].length > 0) res = res.concat(_selectedDims['time-glyph'])
        return res
    }

    modes.getActiveMaps = function () {
        var res = {}
        if (_selectedDims['coordinated-view']) {
            res['coordinated-view'] = {
                id: _selectedDims['coordinated-view'].id,
                file: _selectedDims['coordinated-view'].file
            }
        }
        if (_selectedDims['cluster-glyph']) {
            res['cluster-glyph'] = {
                id: _selectedDims['cluster-glyph'].id,
                file: _selectedDims['cluster-glyph'].file
            }
        }
        return res
    }

    // modes.getActiveGeometries = function () {
    //     var res = {}
    //     if (_selectedDims['coordinated-view']) {
    //         res[_selectedDims['coordinated-view']] = _availableGeometry[_selectedDims['coordinated-view']]
    //     }
    //     if (_selectedDims['cluster-glyph']) {
    //         res[_selectedDims['cluster-glyph']] = _availableGeometry[_selectedDims['cluster-glyph']]
    //     }
    //     return res
    // }

    modes.getGeometryDimension = function (dim) {
        return _availableGeometry[dim]
    }

    modes.getSceneGeometry = function () {
        if (modes.getSceneMode() === 'cluster-glyph') {
            return _selectedDims['cluster-glyph']
        } else {
            return undefined
        }
    }

    modes.projectDimensionsGeometry = function () {
    }

    modes.getSceneMode = function () {
        if (_selectedDims['cluster-glyph']) {
            return 'cluster-glyph'
        } else {
            return 'default'
        }
    }

    modes.getViewMode = function () {
        if (_selectedDims['coordinated-view']) {
            return 'coordinated-view'
        } else {
            return 'default'
        }
    }

    modes.getChartMode = function () {
        if (_selectedDims['time-glyph'].length > 0) {
            return 'time-glyph'
        } else {
            return 'default'
        }
    }

    return modes

}