export default function aggregations() {
    var aggregations = {}

    var _active
    var _activeType
    var _hsl
    var _AggrsConfig
    var _allAggregations
    var _uiSelectors

    aggregations.init = function (uiSelectors) {
        //_hsl = hsl
        _uiSelectors = uiSelectors
        _activeType = undefined
        _active = {
            x: undefined,
            y: undefined,
            z: undefined,
        }
        createContainers()
        return aggregations
    }

    // INITIALIZATION
    function createContainers() {
        // X DIMENSION
        const bgXAgg = d3
            .select('.hsl-xselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgXAgg
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'xAggrSelects_label')
            .html('Aggregation')

        const btXAggrDrop = bgXAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', 'xAggrSelects')

        // Y DIMENSION
        const bgYAgg = d3
            .select('.hsl-yselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgYAgg.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'yAggrSelects_label')
            .html('Aggregation')

        const btYAggrDrop = bgYAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', 'yAggrSelects')

        // Z DIMENSION
        const bgZAgg = d3
            .select('.hsl-zselector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgZAgg
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'zAggrSelects_label')
            .html('Aggregation')

        const btZAggrDrop = bgZAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', 'zAggrSelects')
    }

    function addListeners() {
        for (let d in _active) {
            d3.select('#' + d + 'AggrSelects')
                .selectAll('.dropdown-item')
                .on('click', (event) => {
                    const activeDim = _uiSelectors.getActiveDimensions()
                    d3.select('#' + d + 'AggrSelects')
                        .selectAll('.dropdown-item')
                        .classed('active', false)
                    d3.select(event.target).classed('active', true)
                    _active[d] = d3.select(event.target).node().id
                    d3.select('#' + d + 'AggrSelects_label').node().innerHTML =
                        'Aggregation (' + _AggrsConfig[activeDim[d]].getLevels()[_active[d]] + ')'
                    if (_AggrsConfig[activeDim[d]].ignoredLevels().indexOf(_active[d]) >= 0) {
                        _uiSelectors.changeAggregation(d)
                    } else {
                        _uiSelectors.changeAggregation(d, _active[d])
                    }
                })
        }
    }

    aggregations.setConfig = function (aggrs) {
        _AggrsConfig = aggrs
        _allAggregations = []
        for (let a in aggrs) {
            _allAggregations.push(a)
        }
        initActive()
    }

    aggregations.updateAggregators = function () {
        initActive()
    }

    function initActive() {
        const activeDim = _uiSelectors.getActiveDimensions()
        // X
        const xType = activeDim['x']
        const btXAggrDrop = d3
            .selectAll('.hsl-xselector')
            .selectAll('#xAggrSelects')
        btXAggrDrop.selectAll('.dropdown-item').remove()
        const xLevels = _AggrsConfig[xType].getLevels()
        var first = true
        for (let a in xLevels) {
            var cssClass = 'dropdown-item'
            if (first) {
                cssClass += ' active'
                _active['x'] = a
                first = false
            }
            btXAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', a)
                .html(xLevels[a])
        }
        d3.select('#xAggrSelects_label').node().innerHTML =
            'Aggregation (' + xLevels[_active['x']] + ')'

        // Y
        const yType = activeDim['y']
        const btYAggrDrop = d3
            .selectAll('.hsl-yselector')
            .selectAll('#yAggrSelects')
        btYAggrDrop.selectAll('.dropdown-item').remove()
        const yLevels = _AggrsConfig[yType].getLevels()
        first = true
        for (let a in yLevels) {
            var cssClass = 'dropdown-item'
            if (first) {
                cssClass += ' active'
                _active['y'] = a
                first = false
            }
            btYAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', a)
                .html(yLevels[a])
        }
        d3.select('#yAggrSelects_label').node().innerHTML =
            'Aggregation (' + yLevels[_active['y']] + ')'

        // Z
        const zType = activeDim['z']
        const btZAggrDrop = d3
            .selectAll('.hsl-zselector')
            .selectAll('#zAggrSelects')
        btZAggrDrop.selectAll('.dropdown-item').remove()
        const zLevels = _AggrsConfig[zType].getLevels()
        first = true
        for (let a in zLevels) {
            var cssClass = 'dropdown-item'
            if (first) {
                cssClass += ' active'
                _active['z'] = a
                first = false
            }
            btZAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', a)
                .html(zLevels[a])
        }
        d3.select('#zAggrSelects_label').node().innerHTML =
            'Aggregation (' + zLevels[_active['z']] + ')'
        addListeners()
    }

    // GETTERS
    aggregations.getAll = function () {
        return _allAggregations
    }

    aggregations.active = function (axis) {
        return _active[axis]
    }

    aggregations.activeAll = function () {
        return _active
    }

    aggregations.activeTypes = function () {
        const dims = _uiSelectors.getActiveDimensions()
        var r = {}
        for (let d in dims) {
            r[d] = _AggrsConfig[dims[d]].aggregatorType()
        }
        return r
    }
    return aggregations
}
