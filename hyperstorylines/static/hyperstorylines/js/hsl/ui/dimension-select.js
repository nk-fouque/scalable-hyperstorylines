import {validCssSelector} from '../hsl-utils.js';
import {getDimensionsForAggrQuery, postBackend} from '../url-utils.js'
import {alertWarning} from './errors.js';
import {getMaxDate, getMinDate} from '../session/options.js';

export default function dimensionSelect() {

    var _hsl
    var _dimName
    var _dimDisplayName
    var _datasetName

    var _fetching

    var _canBeEmpty

    var _available
    var _active
    var _optional

    var _orderable
    var _activeOrder

    var _layoutOrderable
    var _activeLayoutOrder

    var _aggrOptional
    var _availableAggs = []
    var _activeAggs = []

    var _colorable
    var _availableColors = {}
    var _activeColors

    var _mappable
    var _availableGeo = {}
    var _activeGeo
    var _mapIsAggr

    var _filterable
    var _availableFilters = []
    var _activeFilters = [[]]

    var selector = {}

    // INIT
    selector.hsl = function (hsl, dimName, dimDisplayName) {
        _hsl = hsl
        _available = {}
        _active = undefined
        _dimName = dimName
        _dimDisplayName = dimDisplayName || _dimName + ' Axis'
        return selector
    }

    selector.show = function () {
        createContainers()
        return selector
    }

    selector.setCanBeEmpty = function (canBeEmpty) {
        _canBeEmpty = canBeEmpty
        return selector
    }

    selector.setOptional = function (optional) {
        _optional = optional
        return selector
    }

    selector.setOrderable = function (order) {
        _orderable = order
        return selector
    }

    selector.setOrderableLayout = function (orderable) {
        _layoutOrderable = orderable
        return selector
    }

    selector.setAggrOptional = function (optional) {
        _aggrOptional = optional
        return selector
    }

    selector.setColorable = function (colorable) {
        _colorable = colorable
        return selector
    }

    selector.setMappable = function (mappable, mapIsAggr) {
        _mappable = mappable
        _mapIsAggr = mapIsAggr
        return selector
    }

    selector.setFilterable = function (filterable) {
        _filterable = filterable
        return selector
    }

    function createContainers() {
        const bgMain = d3.select('.hsl-' + _dimName + 'selector').append('div').attr('class', 'btn-group')
        const bg = bgMain.append('div').attr('class', 'btn-group')
        bg.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', _dimName + 'DimSelects_label')
        bg.append('div').attr('class', 'dropdown-menu').attr('id', _dimName + 'DimSelects')
    }

    selector.setConfig = function (dims, datasetName) {
        _datasetName = datasetName
        _active = undefined
        for (let d in dims) {
            const dim = dims[d]
            if (dim.available.indexOf(_dimName) > -1) {
                _available[d] = dims[d]
                if (dim.default === _dimName) {
                    _active = dims[d].uri
                }
                d3.select('#' + _dimName + 'DimSelects')
                    .append('a')
                    .attr('class', 'dropdown-item')
                    .attr('id', validCssSelector(dim.uri))
                    .attr('uri', dim.uri)
                    .attr('name', dim.name)
                    .html(dim.name)
            }
        }
        if (_active === undefined) {
            if (!_canBeEmpty) {
                if (Object.keys(_available).length > 0) {
                    console.warn("Set default dimension for axis " + _dimName)
                    _active = _available[Object.keys(_available)[0]].uri
                } else {
                    alertWarning("No dimension for axis " + _dimName)
                    console.warn(dims)
                }
            }
        }
        if (_active !== undefined) {
            changeDimension(_active)
        }
        addListeners()
        updateActive()
    }

    function addListeners() {
        d3.select('#' + _dimName + 'DimSelects').selectAll('.dropdown-item')
            .on('click', (event) => {
                d3.select('#' + _dimName + 'DimSelects').selectAll('.dropdown-item').classed('active', false)
                d3.select(event.target).classed('active', true)
                const dimUri = d3.select(event.target).node().getAttribute('uri')
                changeDimension(dimUri)
                _hsl.changeDimension()
            })
        d3.select('#' + _dimName + 'DimSelects_label')
            .on('contextmenu', (event, d) => {
                const dimensionMenu = contextMenu(event.target, 0)
                d3.contextMenu(dimensionMenu)(event)
            })
    }

    function createContainerAggregation(agg) {
        const bgAgg = d3
            .select('.hsl-' + _dimName + 'selector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group aggr-drop')
        bgAgg
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', _dimName + 'AggrSelects_label' + agg.dimIndex)
            .attr('name', agg.name)
            .html('Aggregated by : ' + agg.name + ' ')
            .on('contextmenu', (event) => {
                const dimensionMenu = contextMenu(event.target, agg.dimIndex + 1)
                d3.contextMenu(dimensionMenu)(event)
            })
            .append('a')
            .attr('class', 'close-x')
            .style('color', '#fff')
            .style('float', 'right')
            .on('click', () => removeAggregation(agg.dimIndex))
            .html('x')

        const btAggrDrop = bgAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', _dimName + 'AggrSelects' + agg.dimIndex)

        const subitems = _availableAggs[agg.dimIndex]
        for (let a in subitems) {
            const otherAgg = subitems[a]
            var cssClass = 'dropdown-item'
            var onclick
            if (otherAgg.entity_type === agg.entity_type) {
                cssClass += ' active'
                onclick = function (event) {
                    removeAggregation(agg.dimIndex)
                }
            } else {
                onclick = function (event) {
                    changeAggregation(agg.dimIndex, otherAgg)
                }
            }
            btAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', validCssSelector(otherAgg.entity_type))
                .attr('uri', otherAgg.entity_type)
                .html(otherAgg.name)
                .on('click', onclick)
        }
    }

    function createContainerColor(color) {
        const bgAgg = d3
            .select('.hsl-' + _dimName + 'selector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgAgg.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', _dimName + 'ColorSelects_label')
            .html('Colored by : ' + color.name + ' ')
            .append('a')
            .attr('class', 'close-x')
            .style('color', '#fff')
            .style('float', 'right')
            .on('click', () => removeColor())
            .html('x')

        const btAggrDrop = bgAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', _dimName + 'ColorSelects')

        const subitems = _availableColors
        for (let a in subitems) {
            const otherColor = subitems[a]
            var cssClass = 'dropdown-item'
            var onclick
            if (otherColor.entity_type === color.entity_type) {
                cssClass += ' active'
                onclick = function (event) {
                    removeColor()
                }
            } else {
                onclick = function (event) {
                    changeColor(otherColor)
                }
            }
            btAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', validCssSelector(otherColor.entity_type))
                .attr('uri', otherColor.entity_type)
                .html(otherColor.name)
                .on('click', onclick)
        }
    }

    function createContainerMap(map) {
        const bgAgg = d3
            .select('.hsl-' + _dimName + 'selector')
            .select('.btn-group')
            .append('div')
            .attr('class', 'btn-group')
        bgAgg.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', _dimName + 'MapSelects_label')
            .html('Place on Map : ' + map.name + ' ')
            .append('a')
            .attr('id', 'map-x-' + _dimName)
            .style('border', '1px solid')
            .on('click', () => removeMapMode())
            .on('mouseover', () => {
                d3.select('#map-x-' + _dimName).style(
                    'border',
                    '3px solid',
                )
            })
            .on('mouseout', (event) => {
                d3.select('#map-x-' + _dimName).style(
                    'border',
                    '1px solid',
                )
            })
            .html('x')

        const btAggrDrop = bgAgg
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', _dimName + 'MapSelects')

        const subitems = _availableGeo
        for (let a in subitems) {
            const otherMap = subitems[a]
            var cssClass = 'dropdown-item'
            var onclick
            if (otherMap.entity_type === map.entity_type) {
                cssClass += ' active'
                onclick = function (event) {
                    removeMapMode()
                }
            } else {
                onclick = function (event) {
                    changeMapMode(map.dimIndex, otherMap)
                }
            }
            btAggrDrop
                .append('a')
                .attr('class', cssClass)
                .attr('id', validCssSelector(otherMap.id))
                .attr('uri', otherMap.entity_type)
                .html(otherMap.name)
                .on('click', onclick)
        }
    }

    // UTILS
    function updateActive() {
        clear()
        var innerHTML
        if (_active !== undefined) {
            d3.select('#' + _dimName + 'DimSelects').select('#' + validCssSelector(_active)).classed('active', true)
            innerHTML = _dimDisplayName + ' : ' + selector.getActiveName()
            if (_activeOrder) {
                innerHTML += ' ordered by ' + _activeOrder
            }
            if (_activeLayoutOrder) {
                innerHTML += _activeLayoutOrder.name
            }
            d3.select('#' + _dimName + 'DimSelects_label').attr('uri', _active).attr('name', selector.getActiveName())
        } else {
            innerHTML = 'Activate ' + _dimDisplayName
        }
        d3.select('#' + _dimName + 'DimSelects_label').node().innerHTML = innerHTML
        if (_canBeEmpty) {
            d3.select('#' + _dimName + 'DimSelects_label')
                .append('a')
                .attr('class', 'close-x')
                .style('color', '#fff')
                .style('float', 'right')
                .on('click', () => {
                    removeDimension()
                    _hsl.changeDimension()
                })
                .html('x')
        }

        for (let agg of _activeAggs) {
            createContainerAggregation(agg)
        }
        if (_activeColors !== undefined) {
            createContainerColor(_activeColors)
        }
        if (_activeGeo !== undefined) {
            createContainerMap(_activeGeo)
        }
        _hsl.updateDisplays()
    }

    function clear() {
        d3.select('#' + _dimName + 'DimSelects').selectAll('*').classed('disabled', false)
        d3.select('#' + _dimName + 'DimSelects').selectAll('*').classed('active', false)
        d3.select('.hsl-' + _dimName + 'selector').selectAll('.aggr-drop').remove()
        d3.select('.hsl-' + _dimName + 'selector').selectAll('#' + _dimName + 'AggrSelects').remove()
        d3.select('.hsl-' + _dimName + 'selector').selectAll('#' + _dimName + 'ColorSelects_label').remove()
        d3.select('.hsl-' + _dimName + 'selector').selectAll('#' + _dimName + 'ColorSelects').remove()
        d3.select('.hsl-' + _dimName + 'selector').selectAll('#' + _dimName + 'MapSelects_label').remove()
        d3.select('.hsl-' + _dimName + 'selector').selectAll('#' + _dimName + 'MapSelects').remove()
    }

    function contextMenu(target, targetIndex) {
        const menu = [{
            title: target.name,
        }]
        if (_orderable) {
            const orderMenu = {
                title: "Order by",
                children: [
                    {
                        title: 'None',
                        action: function () {
                            _activeOrder = undefined
                            updateActive()
                            _hsl.changeOrder()
                        },
                        disabled: _activeOrder === undefined
                    },
                    {
                        title: 'Chronological order',
                        action: function () {
                            _activeOrder = 'time'
                            updateActive()
                            _hsl.changeOrder()
                        },
                        disabled: _activeOrder === 'time'
                    },
                    {
                        title: 'Alphabetical order',
                        action: function () {
                            _activeOrder = 'abc'
                            updateActive()
                            _hsl.changeOrder()
                        },
                        disabled: _activeOrder === 'abc'
                    }
                ]
            }
            menu.push(orderMenu)
        }
        if (_layoutOrderable) {
            const orderLayoutMenu = {
                title: "Order Layout by",
                children: [
                    {
                        title: 'None',
                        action: function () {
                            _activeLayoutOrder = undefined
                            updateActive()
                            _hsl.changeLayout()
                        },
                        disabled: _activeLayoutOrder === undefined
                    },
                    {
                        title: 'Arbitrary',
                        action: function () {
                            _activeLayoutOrder = {
                                name: ' in an arbitrary order ',
                                sortFunc: function (groupA, groupB) {
                                    return Math.max(...groupA.characters.map(c => c.aggregated_nodes.length)) - Math.max(...groupB.characters.map(c => c.aggregated_nodes.length))
                                },
                                sortMode: 'maxTop'
                            }
                            updateActive()
                            _hsl.changeLayout()
                        }
                    }
                ]
            }
            if (_activeAggs.length > 0) {
                orderLayoutMenu.children.push(
                    {
                        title: 'Size of group',
                        action: function () {
                            _activeLayoutOrder = {
                                name: ' centered around biggest aggregation ',
                                sortFunc: function (groupA, groupB) {
                                    return Math.max(...groupA.map(g => Math.max(...g.characters.map(c => c.aggregated_nodes.length)))) - Math.max(...groupB.map(g => Math.max(...g.characters.map(c => c.aggregated_nodes.length))))
                                },
                                sortMode: 'maxExterior'
                            }
                            updateActive()
                            _hsl.changeLayout()
                        }
                    }
                )
            }
            menu.push(orderLayoutMenu)
        }
        const aggs = []
        const availableAggs = _availableAggs[targetIndex]
        for (let agg_level in availableAggs) {
            const agg = availableAggs[agg_level]
            if (agg.aggregator_type !== 'geojson') {
                aggs.push({
                    title: agg.name,
                    action: function () {
                        changeAggregation(targetIndex, agg)
                    },
                    disabled: _activeAggs.indexOf(agg) > -1
                })
            }
        }
        var aggregationMenu
        if (aggs.length > 0) {
            aggregationMenu = {
                title: "Aggregate by",
                children: aggs
            }
        } else {
            aggregationMenu = {
                title: "Aggregate by" + (_fetching ? ' ⏳' : ''),
                action: function () {
                },
                disabled: true
            }
        }
        menu.push(aggregationMenu)
        if (_colorable && targetIndex === _activeAggs.length) {
            const colors = []
            const availableColors = _availableColors
            for (let agg_level in availableColors) {
                const color = availableColors[agg_level]
                colors.push({
                    title: color.name,
                    action: function () {
                        changeColor(color)
                    },
                    disabled: _activeColors === color
                })
            }
            var colorsMenu
            if (colors.length > 0) {
                colorsMenu = {
                    title: "Color by",
                    children: colors
                }
            } else {
                colorsMenu = {
                    title: "Color by" + (_fetching ? ' ⏳' : ''),
                    action: function () {
                    },
                    disabled: true
                }
            }
            menu.push(colorsMenu)
        }
        if (_mappable) {
            const maps = []
            const availableAggsMap = _availableGeo
            for (let agg_level in availableAggsMap) {
                const agg = availableAggsMap[agg_level]
                maps.push({
                    title: agg.name,
                    action: function () {
                        changeMapMode(targetIndex, agg)
                    },
                    disabled: _activeAggs.indexOf(agg) > -1
                })
            }
            var mapByMenu
            if (maps.length > 0) {
                mapByMenu = {
                    title: "Place on Map",
                    children: maps
                }
            } else {
                mapByMenu = {
                    title: "Place on Map" + (_fetching ? ' ⏳' : ''),
                    action: function () {
                    },
                    disabled: true
                }
            }
            menu.push(mapByMenu)
        }
        if (_filterable) {
            const filt = []
            const availableFilt = _availableFilters[targetIndex]
            for (let agg_level in availableFilt) {
                const agg = availableFilt[agg_level]
                filt.push({
                    title: agg.name,
                    action: function () {
                        const property = serializeAgg([agg], [])
                        property.name = agg.name
                        _hsl.openDynSearch(_dimName, selector.getSerialized(), property, targetIndex)
                    }
                })
            }
            var filtMenu
            if (filt.length > 0) {
                filtMenu = {
                    title: "Filter by",
                    children: filt
                }
            } else {
                filtMenu = {
                    title: "Filter by" + (_fetching ? ' ⏳' : ''),
                    action: function () {
                    },
                    disabled: true
                }
            }
            menu.push(filtMenu)
        }
        if (_available[_active]?.type === 'date') {
            var filterMenu = {
                title: "Filter dates",
                action: function () {
                    _hsl.getOptions().open('dateOptions')
                }
            }
            menu.push(filterMenu)
        }

        return menu
    }

    // GETTERS
    selector.getColorable = function () {
        return _colorable
    }

    selector.getActive = function () {
        return _available[_active]
    }

    selector.getActiveName = function () {
        return _available[_active]?.name
    }

    selector.getActiveType = function () {
        return _available[_active]?.type
    }

    selector.getSingleName = function (dimURI) {
        return _available[dimURI].name
    }

    selector.getSingleType = function (dimURI) {
        return _available[dimURI].type
    }

    selector.getOrder = function () {
        return _activeOrder
    }

    selector.getLayoutMode = function () {
        return _activeLayoutOrder
    }

    selector.getAggregations = function () {
        if (_activeAggs.length === 0) {
            return undefined
        } else {
            return _activeAggs
        }
    }

    selector.getAggregationsTypes = function () {
        if (_activeAggs.length === 0) {
            return undefined
        } else {
            return _activeAggs.map((x) => {
                x.aggregator_type
            }).join('>')
        }
    }

    selector.getAvailableAggregations = function () {
        return _availableAggs
    }

    selector.getActiveGeo = function () {
        if (_activeGeo) {
            return _activeGeo
        } else {
            return undefined
        }
    }

    selector.getColor = function () {
        if (_activeColors === undefined) {
            return undefined
        } else {
            return _activeColors.entity_type
        }
    }

    selector.getColorType = function () {
        if (_activeColors === undefined) {
            return undefined
        } else {
            return _activeColors.aggregator_type
        }
    }

    selector.getSerialized = function (withMaps) {
        if (_active === undefined) return undefined
        const result = {}
        result['uri'] = _active
        result['type'] = _available[_active].type
        result['name'] = _available[_active].name
        if (_orderable) {
            if (_activeOrder !== undefined) {
                result['order'] = _activeOrder
            }
        }
        if (_optional) {
            result['optional'] = true
        }
        if (_available[_active].type === 'date') {
            const minDate = getMinDate()
            if (minDate !== '') {
                result['from'] = minDate
            }
            const maxDate = getMaxDate()
            if (maxDate !== '') {
                result['to'] = maxDate
            }
        }
        if (_activeFilters[0].length > 0) {
            result['property_filters'] = _.cloneDeep(_activeFilters[0])
            result['property_filters'].forEach(f => {
                var loop = f
                while (loop.aggr) {
                    loop.filtered_value = undefined
                    loop = loop.aggr
                }
                loop.filtered_value = undefined
            })
        }
        if (_activeAggs.length > 0) {
            result['aggr'] = serializeAgg(_activeAggs, _activeFilters.slice(1))
        } else {
            if (_colorable) {
                if (_activeColors !== undefined) {
                    result['color'] = {
                        uri: _activeColors.entity_type,
                        type: _activeColors.aggregator_type,
                    }
                }
            }
        }
        if (_activeGeo) {
            var recurAggr = result
            var i = 0
            while (i < _activeGeo.dimIndex) {
                recurAggr = recurAggr.aggr
                i++
            }
            if (withMaps || _mapIsAggr) {
                recurAggr['aggr'] = serializeAgg([_activeGeo], [])
                recurAggr['aggr']['id'] = _dimName
            } else {
                recurAggr['maps'] = serializeAgg([_activeGeo], [])
                recurAggr['maps']['id'] = _dimName
            }
        }
        return result
    }

    function serializeAgg(aggs, filters) {
        var result
        if (aggs.length > 0) {
            result = {
                uri: aggs[0].entity_type,
                type: aggs[0].aggregator_type,
                name: aggs[0].name
            }
            if (_aggrOptional !== undefined) {
                result['optional'] = _aggrOptional
            }
            if (filters[0] !== undefined) if (filters[0].length > 0) {
                result['property_filters'] = _.cloneDeep(filters[0])
                result['property_filters'].forEach(f => {
                    var loop = f
                    while (loop.aggr) {
                        loop.filtered_value = undefined
                        loop = loop.aggr
                    }
                    loop.filtered_value = undefined
                })
                result['optional'] = false
            }
            if (aggs.length > 1) {
                result['aggr'] = serializeAgg(aggs.slice(1), filters.slice(1))
            } else {
                if (_activeColors !== undefined) {
                    result['color'] = {
                        uri: _activeColors.entity_type,
                        type: _activeColors.aggregator_type,
                    }
                }
            }
        }
        return result
    }

    //SETTERS
    selector.setDimension = function (dimUri) {
        changeDimension(dimUri)
        _hsl.changeDimension()
    }

    function changeDimension(dimUri) {
        // if (dimUri === _active && _canBeEmpty) return removeDimension()
        _activeFilters.forEach(
            (f_arr, i) => f_arr.forEach(
                filter => {
                    _hsl.axisFilterToRelationshipFilter(filter, selector.getSerialized(), _dimName, i)
                }
            )
        )

        _active = dimUri
        _availableAggs = []
        _activeAggs = []
        _availableColors = {}
        _availableGeo = {}
        _activeColors = undefined
        _availableFilters = []
        _activeFilters = [[]]

        const query = getDimensionsForAggrQuery(_hsl.getSession().getActive(), _datasetName, selector.getSerialized())
        const dimCheck = dimUri
        _fetching = true
        postBackend(query[0], query[1])
            .then((jsonData) => {
                if (_active !== dimCheck) return
                const aggs = {}
                for (let a in jsonData.aggregations) {
                    if (jsonData.aggregations[a].aggregator_type !== 'geojson') {
                        aggs[a] = jsonData.aggregations[a]
                    } else {
                        _availableGeo[a] = jsonData.aggregations[a]
                    }
                }
                _availableAggs.push(aggs)
                _availableColors = aggs
                _availableFilters.push(jsonData.aggregations)
                _fetching = false
            })
        updateActive()
    }

    function removeDimension() {
        _activeFilters.forEach(
            (f_arr, i) => f_arr.forEach(
                filter => {
                    _hsl.axisFilterToRelationshipFilter(filter, selector.getSerialized(), _dimName, i)
                }
            )
        )
        _active = undefined
        _availableAggs = []
        _activeAggs = []
        _availableColors = {}
        _availableGeo = {}
        _activeGeo = undefined
        _activeColors = undefined
        _availableFilters = []
        _activeFilters = [[]]
        updateActive()
    }

    selector.addAggregation = function (agg) {
        changeAggregation(_activeAggs.length - 1, agg)
    }

    function changeAggregation(dimIndex, agg) {
        if (_activeFilters.length > dimIndex + 1) {
            _activeFilters.slice(dimIndex + 1).forEach(
                (f_arr, i) => f_arr.forEach(
                    filter => {
                        _hsl.axisFilterToRelationshipFilter(filter, selector.getSerialized(), _dimName, dimIndex + 1 + i)
                    }
                )
            )
        }

        agg.dimIndex = dimIndex
        _activeAggs.splice(dimIndex)
        _activeAggs.push(agg)
        if (_activeGeo?.dimIndex > dimIndex) {
            _activeGeo = undefined
        }

        _availableAggs.splice(dimIndex + 1)
        _availableColors = {}
        _availableGeo = {}
        _activeColors = undefined
        _availableFilters.splice(dimIndex + 1)
        _activeFilters.splice(dimIndex + 1)

        const query = getDimensionsForAggrQuery(_hsl.getSession().getActive(), _datasetName, selector.getSerialized())
        const dimCheck = agg.entity_type
        postBackend(query[0], query[1])
            .then((jsonData) => {
                if (_activeAggs[dimIndex].entity_type !== dimCheck) return
                _availableAggs.push(jsonData.aggregations)
                _availableColors = jsonData.aggregations
                for (let a in jsonData.aggregations) {
                    if (jsonData.aggregations[a].aggregator_type === 'geojson') {
                        _availableGeo[a] = jsonData.aggregations[a]
                        _availableGeo[a].id = a
                    }
                }
                _availableFilters.push(jsonData.aggregations)
                _activeFilters.push([])
            })
        updateActive()
        _hsl.changeAggregation()
    }

    function removeAggregation(dimIndex) {
        if (_activeFilters.length > dimIndex + 1) {
            _activeFilters.slice(dimIndex + 1).forEach(
                (f_arr, i) => f_arr.forEach(
                    filter => {
                        _hsl.axisFilterToRelationshipFilter(filter, selector.getSerialized(), _dimName, dimIndex + 1 + i)
                    }
                )
            )
        }
        if (_activeGeo?.dimIndex > dimIndex) {
            _activeGeo = undefined
        }

        _activeAggs.splice(dimIndex)
        _availableAggs.splice(dimIndex + 1)
        _availableColors = _availableAggs[dimIndex]
        _availableGeo = {}
        for (let a in _availableAggs[dimIndex]) {
            if (_availableAggs[dimIndex][a].aggregator_type === 'geojson') {
                _availableGeo[a] = _availableAggs[dimIndex][a]
            }
        }
        _availableFilters.splice(dimIndex + 1)
        _activeFilters.splice(dimIndex + 1)

        // Will be useful if one day we set different things in different aggregations
        // const query = getDimensionsForAggrQuery(_hsl.getSession().getActive(), _datasetName, selector.getSerialized())
        // postBackend(query[0], query[1])
        //     .then((jsonData) => {
        //         _availableColors = jsonData.aggregations
        //     })
        updateActive()
        _hsl.changeAggregation()
    }

    selector.changeColor = function (agg) {
        changeColor(agg)
    }

    function changeColor(agg) {
        _activeColors = agg
        updateActive()
        _hsl.changeColor()
    }

    function removeColor() {
        _activeColors = undefined
        updateActive()
        _hsl.changeColor()
    }

    function changeMapMode(dimIndex, agg) {
        agg.dimIndex = dimIndex
        _activeGeo = agg
        updateActive()
        _hsl.changeViewMode()
    }

    function removeMapMode() {
        _activeGeo = undefined
        updateActive()
        _hsl.changeViewMode()
    }

    selector.filterByProperty = function (property, index, value) {
        var prop = property
        while (prop.aggr) {
            prop = prop.aggr
        }
        prop.filtered = value.id
        prop.filtered_value = value
        _activeFilters[index].push(property)
    }

    selector.removeFilterByProperty = function (property, index, value) {
        _activeFilters[index] = _activeFilters[index].filter(f => {
            var dimloop = f
            while (dimloop.aggr) {
                if (dimloop.uri === property.uri && dimloop.filtered === property.filtered) return false
                dimloop = dimloop.aggr
            }
            if (dimloop.uri === property.uri && dimloop.filtered === property.filtered) return false
            else return true
        })
    }

    selector.resetFilterAndSearch = function () {
        for (let i in _activeFilters) {
            _activeFilters[i] = []
        }
    }

    return selector
}