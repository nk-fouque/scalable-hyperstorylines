export default function displays() {
    var modes = {}
    var _uiSelectors
    var _availableGeometry
    var _selectedDims
    var _sceneMode

    modes.init = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _availableGeometry = {}
        _selectedDims = {
            'cluster-glyph': undefined,
            'coordinated-view': [],
            'time-glyph': []
        }
        _sceneMode = 'default'
        createContainers()
        return modes
    }

    modes.reset = function () {
        _selectedDims = {
            'cluster-glyph': undefined,
            'coordinated-view': [],
            'time-glyph': []
        }
    }

    function createContainers() {
        // TODO move somewhere other than Z selectors
        const bgGeometry = d3
            .select('.hsl-zselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgGeometry
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'geometryZ')
            .attr('disabled', true)
            .html('Activate Cluster Glyphs')

        bgGeometry
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'coordinatedDimSelects_label')
        bgGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'coordinatedDimSelects')

        bgGeometry
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'timesplitDimSelects_label')
        const btYDrop = bgGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'timesplitDimSelects')
    }

    function buttonsText() {
        d3.select('#timesplitDimSelects_label')
    }

    function addListeners() {
        d3.select('#geometryZ')
            .on('click', (event) => {
                if (_sceneMode === 'default') {
                    _sceneMode = 'cluster-glyph'
                } else {
                    _sceneMode = 'default'
                }
                updateAllDimensions()
                _uiSelectors.changeSceneMode()
            })
        d3.select('#coordinatedDimSelects').selectAll('.dropdown-item')
            .on('click', (event) => {
                const dim = event.target.id
                const idx = _selectedDims['coordinated-view'].indexOf(dim)
                if (idx > -1) {
                    _selectedDims['coordinated-view'].splice(idx, 1)
                } else {
                    _selectedDims['coordinated-view'].push(dim)
                }
                updateAllDimensions()
                _uiSelectors.changeViewMode()
            })
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item')
            .on('click', (event) => {
                const dim = event.target.id
                const idx = _selectedDims['time-glyph'].indexOf(dim)
                if (idx > -1) {
                    _selectedDims['time-glyph'].splice(idx, 1)
                } else {
                    _selectedDims['time-glyph'].push(dim)
                }
                updateAllDimensions()
                _uiSelectors.changeChartMode()
            })
    }

    function initActive() {
        for (let d in _availableGeometry) {
            d3.select('#coordinatedDimSelects')
                .append('a')
                .attr('class', 'dropdown-item')
                .attr('id', d)
                .html(d)
        }
        for (let d of _uiSelectors.getAllDimensions()) {
            d3.select('#timesplitDimSelects')
                .append('a')
                .attr('class', 'dropdown-item')
                .attr('id', d)
                .html(d)
        }
        updateAllDimensions()
        addListeners()
    }

    function updateAllDimensions() {
        clearAllDimensions()
        const zGeometry = _selectedDims['cluster-glyph']

        d3.select('#geometryZ')
            .attr('disabled', (zGeometry !== undefined) ? null : true)
            .html(() => {
                if (_sceneMode === 'cluster-glyph') {
                    return 'Deactivate Cluster Glyphs'
                } else {
                    return 'Activate Cluster Glyphs'
                }
            })

        d3.select('#coordinatedDimSelects_label')
            .html(() => {
                if (modes.getViewMode() === 'coordinated-view') {
                    return 'Deactivate Coordinated View'
                } else {
                    return 'Activate Coordinated View'
                }
            })
            .attr('disabled', (Object.keys(_availableGeometry).length > 0) ? null : true)
        const bgYGeometry = d3.select('#coordinatedDimSelects')
        for (let dim of _selectedDims['coordinated-view']) {
            console.log(dim)
            bgYGeometry.select('#'+dim).classed('active', true)
        }

        d3.select('#timesplitDimSelects_label')
            .html(() => {
                if (modes.getViewMode() === 'time-glyph') {
                    return 'Deactivate Time Glyph'
                } else {
                    return 'Activate Time Glyph'
                }
            })
            .attr('disabled', (_uiSelectors.getAllDimensions().length > 0) ? null : true)
        const bgTimeGeometry = d3.select('#timesplitDimSelects')
        for (let dim of _selectedDims['time-glyph']) {
            bgTimeGeometry.select('#'+dim).classed('active', true)
        }
        const activeXDim = _uiSelectors.getSingleActiveDimension('x')
        bgTimeGeometry.select('#'+activeXDim).classed('disabled', true)
    }

    function clearAllDimensions() {
        d3.select('#coordinatedDimSelects').selectAll('.dropdown-item').classed('disabled', false)
        d3.select('#coordinatedDimSelects').selectAll('.dropdown-item').classed('active', false)
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item').classed('disabled', false)
        d3.select('#timesplitDimSelects').selectAll('.dropdown-item').classed('active', false)
    }


    modes.setGeometryData = function (geometryData) {
        for (let dimName in geometryData) {
            _availableGeometry[dimName].content = geometryData[dimName].content
        }
        return _selectedDims
    }

    modes.setConfig = function (dims) {
        for (let d in dims) {
            if (dims[d].geometry !== undefined) {
                _availableGeometry[d] = dims[d].geometry
                _availableGeometry[d].name = d
            }
        }
        const zDimName = _uiSelectors.getActiveDimensions().z
        _selectedDims['cluster-glyph'] = _availableGeometry[zDimName]
        // const active = _uiSelectors.getActiveDimensions()
        // for (let dim of ['x', 'y', 'z']) {
        //     const dimName = active[dim]
        //     if (dims[dimName].geometry) {
        //         _availableGeometry[dim] = dims[dimName].geometry
        //         _availableGeometry[dim]['name'] = dimName
        //     } else {
        //         _availableGeometry[dim] = undefined
        //     }
        // }
        initActive()
        return modes
    }

    modes.getAllGeometries = function () {
        return _availableGeometry
    }

    modes.getActiveDisplays = function () {
        return _selectedDims
    }

    modes.getGeometryDimension = function (dim) {
        return _availableGeometry[dim]
    }

    modes.getSceneGeometry = function () {
        if (_sceneMode === 'cluster-glyph') {
            return _selectedDims['cluster-glyph']
        } else {
            return undefined
        }
    }

    modes.projectDimensionsGeometry = function () {
    }

    modes.getSceneMode = function () {
        return _sceneMode
    }

    modes.getViewMode = function () {
        if (_selectedDims['coordinated-view'].length > 0) {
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