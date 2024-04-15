export default function viewModes() {
    var modes = {}
    var _uiSelectors
    var _availableGeometry
    var _selectedDims
    var _sceneMode
    var _viewMode
    var _chartMode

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

    function createContainers() {
        // Z DIMENSION
        const bgZGeometry = d3
            .select('.hsl-zselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgZGeometry
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'geometryZ')
            .attr('disabled', true)
            .html('Activate Cluster Glyphs')

        bgZGeometry
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'coordinatedDimSelects_label')
        bgZGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'coordinatedDimSelects')

        bgZGeometry
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'timesplitDimSelects_label')
        const btYDrop = bgZGeometry.append('div').attr('class', 'dropdown-menu').attr('id', 'timesplitDimSelects')
    }

    function buttonsText() {
        d3.select('#geometryZ')
            .html(() => {
                if (_sceneMode === 'cluster-glyph') {
                    return 'Deactivate Cluster Glyphs'
                } else {
                    return 'Activate Cluster Glyphs'
                }
            })
        d3.select('#coordinatedDimSelects_label')
            .html(() => {
                if (_viewMode === 'coordinated-view') {
                    return 'Deactivate Coordinated View'
                } else {
                    return 'Activate Coordinated View'
                }
            })
        d3.select('#timesplitDimSelects_label')
            .html(() => {
                if (_viewMode === 'time-glyph') {
                    return 'Deactivate Time Glyph'
                } else {
                    return 'Activate Time Glyph'
                }
            })
    }

    function addListeners() {
        d3.select('#geometryZ')
            .on('click', (event) => {
                if (_sceneMode === 'default') {
                    _sceneMode = 'cluster-glyph'
                } else {
                    _sceneMode = 'default'
                }
                buttonsText()
                _uiSelectors.changeSceneMode()
            })
    }

    function initActive() {
        const bgZGeometry = d3.select('#geometryZ')
        const bgYGeometry = d3.select('#coordinatedDimSelects_label')
        const bgTimeGeometry = d3.select('#timesplitDimSelects_label')

        const zGeometry = getGeometry('z')
        bgZGeometry.attr('disabled', (zGeometry.geometry !== undefined) ? null : true)

        addListeners()
    }

    function getGeometry(dim) {
        const active = _uiSelectors.getActiveDimensions()
        const dimName = active[dim]
        console.log(_availableGeometry)
        console.log(dimName)
        return _availableGeometry[dimName]
    }

    modes.setConfig = function (dims) {
        console.log(dims)
        for (let d in dims) {
            _availableGeometry[d] = dims[d]
        }
        _selectedDims['cluster-glyph'] = getGeometry('z').geometry
        console.log(_availableGeometry)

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

    modes.getAvailableGeometry = function () {
        return _selectedDims
    }

    modes.getGeometryDimension = function (dim) {
        // return _availableGeometry[dim]
    }

    modes.getAvailableDimensions = function () {
        // var geometryDims = []
        // for (let dim of ['x', 'y', 'z']) {
        //     if (_availableGeometry[dim] !== undefined) {
        //         geometryDims.push(dim)
        //     }
        // }
        // return geometryDims
        return []
    }

    modes.getSceneGeometry = function () {
        if (_sceneMode === 'cluster-glyph') {
            return _uiSelectors.getActiveDimensions().z
        } else {
            return undefined
        }
    }

    modes.projectDimensionsGeometry = function (geometryData) {
        console.log(geometryData)
        var zDimName = _uiSelectors.getActiveDimensions().z
        var zDimGeometry = geometryData[zDimName]
        if (zDimGeometry !== undefined) {
            zDimGeometry.name = zDimName
        }
        _selectedDims['cluster-glyph'] = zDimGeometry
        // for (let dim of ['x', 'y', 'z']) {
        //     if (_availableGeometry[dim] !== undefined) {
        //         projected[dim] = geometryData[_availableGeometry[dim].name]
        //         projected[dim]['name'] = _availableGeometry[dim].name
        //     }
        // }
        return _selectedDims
    }

    modes.getSceneMode = function () {
        return _sceneMode
    }

    modes.getViewMode = function () {
        return 'default'
    }

    modes.getChartMode = function () {
        return 'default'
    }

    return modes

}