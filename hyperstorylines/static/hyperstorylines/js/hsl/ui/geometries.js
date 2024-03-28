export default function geometries() {
    var geometries = {}
    var _uiSelectors
    var _availableGeometry
    var _sceneMode

    geometries.init = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _sceneMode = 'default'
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
    }

    function addListeners() {
        d3.select('#geometryZ')
            .on('click', (event) => {
                if (_sceneMode === 'default') {
                    _sceneMode = 'cluster-glyph'
                    d3.select(event.target)
                        .html('Deactivate Cluster Glyphs')
                } else {
                    _sceneMode = 'default'
                    d3.select(event.target)
                        .html('Activate Cluster Glyphs')
                }
                _uiSelectors.changeSceneMode()
            })
    }

    function initActive() {
        const bgZGeometry = d3.select('#geometryZ')
        if (_availableGeometry['z'] !== undefined) {
            bgZGeometry
                .attr('disabled', null)
        } else {
            bgZGeometry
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

    return geometries

}