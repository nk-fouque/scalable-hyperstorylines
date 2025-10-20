export default function displays() {
    var modes = {}
    var _uiSelectors
    var _availableGeometry
    var _activeGeo
    var _selectedDims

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
            'time-glyph': undefined
        }
        return modes
    }

    modes.reset = function () {
        _selectedDims = {
            'cluster-glyph': undefined,
            'coordinated-view': undefined,
            'time-glyph': undefined
        }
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

        console.debug(activeGeos)

        _availableGeometry = {}
        if (activeGeos['coordinated-view']) {
            _selectedDims['coordinated-view'] = activeGeos['coordinated-view']
            _availableGeometry['coordinated-view'] = activeGeos['coordinated-view']
        } else {
            _selectedDims['coordinated-view'] = undefined
        }

        if (activeGeos['z']) {
            _selectedDims['cluster-glyph'] = activeGeos['z']
            _availableGeometry['z'] = activeGeos['z']
        } else {
            _selectedDims['cluster-glyph'] = undefined
        }

        _selectedDims['time-glyph'] = _uiSelectors.getSingleActiveDimension('time-glyph')
        if (activeGeos['time-glyph']) {
            _availableGeometry['time-glyph'] = activeGeos['time-glyph']
            _selectedDims['coordinated-view'] = activeGeos['time-glyph']
        }

        console.debug(_selectedDims)
        console.debug(_availableGeometry)
        return modes
    }

    modes.getAllGeometries = function () {
        return _availableGeometry
    }

    modes.getActiveDisplays = function () {
        return _selectedDims
    }

    modes.getActiveDisplayDims = function () {
        return []
    }

    modes.getActiveMaps = function () {
        var res = {}
        if (_selectedDims['coordinated-view']) {
            // TODO As of now time-glyph supercedes coordinated view, should be able to coexist if properly implement multiple coordinated panels
            if (_selectedDims['time-glyph']) {
                res['time-glyph'] = {
                    id: 'time-glyph',
                    file: _selectedDims['coordinated-view'].file
                }
            } else {
                res['coordinated-view'] = {
                    id: 'coordinated-view',
                    file: _selectedDims['coordinated-view'].file
                }
            }
        }
        if (_selectedDims['cluster-glyph']) {
            res['cluster-glyph'] = {
                id: 'cluster-glyph',
                file: _selectedDims['cluster-glyph'].file
            }
        }
        return res
    }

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
        if (_selectedDims['time-glyph']) {
            return 'time-glyph'
        } else {
            return 'default'
        }
    }

    return modes

}