export default function geometries() {
    var geometries = {}
    var _uiSelectors
    var _availableGeometry
    var _sceneMode
    var _viewMode
    var _chartMode

    geometries.init = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _sceneMode = 'default'
        _viewMode = 'default'
        _chartMode = 'default'
        _availableGeometry = {}
        _availableGeometry['x'] = undefined
        _availableGeometry['y'] = undefined
        _availableGeometry['z'] = undefined
        createContainers()
        return geometries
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
            .attr('class', 'btn btn-secondary')
            .attr('id', 'geometryY')
            .attr('disabled', true)
            .html('Activate Coordinated View')
        bgZGeometry
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'geometryTime')
            .attr('disabled', true)
            .html('Activate Time Glyph')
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
        d3.select('#geometryY')
            .html(() => {
                if (_viewMode === 'coordinated-view') {
                    return 'Deactivate Coordinated View'
                } else {
                    return 'Activate Coordinated View'
                }
            })
        d3.select('#geometryTime')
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
        d3.select('#geometryY')
            .on('click', (event) => {
                if (_viewMode !== 'coordinated-view') {
                    _viewMode = 'coordinated-view'
                } else {
                    _viewMode = 'default'
                }
                buttonsText()
                _uiSelectors.changeViewMode()
            })
        d3.select('#geometryTime')
            .on('click', (event) => {
                if (_viewMode !== 'time-glyph') {
                    _viewMode = 'time-glyph'
                } else {
                    _viewMode = 'default'
                }
                buttonsText()
                _uiSelectors.changeViewMode()
            })
    }

    function initActive() {
        const bgZGeometry = d3.select('#geometryZ')
        const bgYGeometry = d3.select('#geometryY')
        const bgTimeGeometry = d3.select('#geometryTime')
        if (_availableGeometry['z'] !== undefined) {
            bgZGeometry
                .attr('disabled', null)
            bgYGeometry
                .attr('disabled', null)
            bgTimeGeometry
                .attr('disabled', null)
        } else {
            bgZGeometry
                .attr('disabled', true)
            bgYGeometry
                .attr('disabled', true)
            bgTimeGeometry
                .attr('disabled', true)
        }
        addListeners()
    }

    geometries.setConfig = function (dims) {
        const active = _uiSelectors.getActiveDimensions()
        for (let dim of ['x', 'y', 'z']) {
            const dimName = active[dim]
            if (dims[dimName].geometry) {
                _availableGeometry[dim] = dims[dimName].geometry
                _availableGeometry[dim]['name'] = dimName
            } else {
                _availableGeometry[dim] = undefined
            }
        }
        initActive()
        return geometries
    }

    geometries.getAvailableGeometry = function () {
        return _availableGeometry
    }

    geometries.getGeometryDimension = function (dim) {
        return _availableGeometry[dim]
    }

    geometries.getAvailableDimensions = function () {
        var geometryDims = []
        for (let dim of ['x', 'y', 'z']) {
            if (_availableGeometry[dim] !== undefined) {
                geometryDims.push(dim)
            }
        }
        return geometryDims
    }

    geometries.projectDimensionsGeometry = function (geometryData) {
        var projected = {}
        for (let dim of ['x', 'y', 'z']) {
            if (_availableGeometry[dim] !== undefined) {
                projected[dim] = geometryData[_availableGeometry[dim].name]
                projected[dim]['name'] = _availableGeometry[dim].name
            }
        }
        return projected
    }

    geometries.getSceneMode = function () {
        return _sceneMode
    }

    geometries.getViewMode = function () {
        return _viewMode
    }

    geometries.getChartMode = function () {
        return _chartMode
    }

    return geometries

}