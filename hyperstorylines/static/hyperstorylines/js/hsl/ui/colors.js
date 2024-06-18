export default function colors() {
    var colors = {}

    var _yActiveColor
    var _activeType
    var _hsl
    var _AggrsConfig
    var _allAggregations
    var _uiSelectors

    colors.init = function (uiSelectors) {
        //_hsl = hsl
        _uiSelectors = uiSelectors
        _activeType = undefined
        _yActiveColor = undefined
        createContainers()
        return colors
    }

    // INITIALIZATION
    function createContainers() {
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
            .attr('id', 'yColorSelects_label')
            .html('Colors')

        const btYAggrDrop = bgYAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', 'yColorSelects')

    }

    function addListeners(yType) {
        d3.select('#yColorSelects')
            .selectAll('.dropdown-item')
            .on('click', (event) => {
                const activeDim = _uiSelectors.getActiveDimensions()
                d3.select('#yColorSelects')
                    .selectAll('.dropdown-item')
                    .classed('active', false)
                d3.select(event.target).classed('active', true)
                _yActiveColor = d3.select(event.target).node().id
                d3.select('#yColorSelects_label').node().innerHTML =
                    'Colors (' + _AggrsConfig[yType].getLevels()[_yActiveColor] + ')'
                _uiSelectors.changeColor()
            })
    }

    colors.setConfig = function (aggrs) {
        _AggrsConfig = aggrs
        _allAggregations = []
        for (let a in aggrs) {
            _allAggregations.push(a)
        }
    }

    colors.updateColors = function (dim) {
        initActive(dim)
    }

    function initActive(dim) {
        const activeDim = _uiSelectors.getActiveDimensions()
        console.log(_AggrsConfig)
        // Y
        console.log(dim)
        const yType = dim !== undefined ? dim : activeDim['y']
        console.log(yType)
        const btYAggrDrop = d3
            .selectAll('.hsl-yselector')
            .selectAll('#yColorSelects')
        btYAggrDrop.selectAll('.dropdown-item').remove()
        const yLevels = _AggrsConfig[yType].getLevels()
        var first = true
        for (let a in yLevels) {
            var cssClass = 'dropdown-item'
            if (first) {
                cssClass += ' active'
                _yActiveColor = a
                first = false
            }
            btYAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', a)
                .html(yLevels[a])
        }
        d3.select('#yColorSelects_label').node().innerHTML =
            'Colors (' + yLevels[_yActiveColor] + ')'

        addListeners(yType)
    }

    // GETTERS
    colors.getAll = function () {
        return _allAggregations
    }

    colors.active = function () {
        return _yActiveColor
    }

    colors.activeTypes = function () {
        const dims = _uiSelectors.getActiveDimensions()
        var r = {}
        for (let d in dims) {
            r[d] = _AggrsConfig[dims[d]].aggregatorType()
        }
        return r
    }
    return colors
}
