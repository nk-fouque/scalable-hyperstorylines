export default function maps() {
    var maps = {}
    var _uiSelectors
    var _availableMaps
    var _sceneMode

    maps.init = function (uiSelectors) {
        _uiSelectors = uiSelectors
        _sceneMode = 'default'
        _availableMaps = {}
        _availableMaps['x'] = undefined
        _availableMaps['y'] = undefined
        _availableMaps['z'] = undefined
        createContainers()
        return maps
    }

    function createContainers() {
        // Z DIMENSION
        const bgZMap = d3
            .select('.hsl-zselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgZMap
            .append('button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'mapZ')
            .attr('disabled', true)
            .html('Activate Map Glyphs')
    }

    function addListeners() {
        d3.select('#mapZ')
            .on('click', function () {
                if (_sceneMode === 'default') {
                    _sceneMode = 'map-glyph'
                } else {
                    _sceneMode = 'default'
                }
                _uiSelectors.changeSceneMode()
            })
    }

    function initActive() {
        const bgZMap = d3.select('#mapZ')
        if (_availableMaps['z'] !== undefined) {
            bgZMap
                .attr('disabled', null)
        } else {
            bgZMap
                .attr('disabled', true)
        }
        addListeners()
    }

    maps.setConfig = function (dims) {
        const active = _uiSelectors.getActiveDimensions()
        for (let dim of ['x', 'y', 'z']) {
            const dimName = active[dim]
            _availableMaps[dim] = dims[dimName].mapName
        }
        initActive()
        return maps
    }

    maps.getAvailableMaps = function () {
        return _availableMaps
    }

    maps.getMapDimension = function (dim) {
        return _availableMaps[dim]
    }

    maps.getAvailableDimensions = function () {
        var mapDims = []
        for (let dim of ['x', 'y', 'z']) {
            if (_availableMaps[dim] !== undefined) {
                mapDims.push(dim)
            }
        }
        return mapDims
    }

    maps.getSceneMode = function () {
        return _sceneMode
    }

    return maps

}