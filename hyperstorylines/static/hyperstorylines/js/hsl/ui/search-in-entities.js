import {getSearchEntitiesFeatureQuery, postBackend} from "../url-utils.js";
import {validCssSelector} from "../hsl-utils.js";
import {defaultHighlightColor} from "../vis/style/constants.js";

export default function searchInEntities() {
    var _hsl
    var _data
    var _uiSelectors

    var _dynSearchAxis
    var _dynSearchDimIndex
    var _dynSearchName
    var _dynSearchProperty

    var _searchResults
    var _selected
    var _last_search

    var search = {}


    // Setup
    search.hsl = function (hsl, uiSelectors) {
        _hsl = hsl
        _uiSelectors = uiSelectors
        createContainers()
        return search
    }

    search.data = function (data) {
        _data = data
        _selected = []
    }

    function createContainers() {
        const div = d3.select('#searchByTerm-panel')

        const content = div.append('div')
            .attr('id', 'dynamicSearchModal')
            .attr('class', 'modal modal-lg fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'hidden')
            .on('shown.bs.modal', displayTruncate)

        const header = content.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Filter Entities by")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('data-bs-dismiss', 'modal')
            .attr('aria-label', 'Close')

        const body = content.append('div')
            .attr('class', 'modal-body')

        body.append('input')
            .attr('id', 'filterByFeatureSearchInput')
            .attr('type', 'search')
            .attr('placeholder', 'Search...')
            .on('input', (event) => {
                filterResults(event.target.value)
            })

        body.append('div')
            .attr('id', 'filterByFeatureSearchResults')
            .style('overflow', 'scroll')
            .append('table')
            .attr('class', 'table table-hover')

        const footer = content.append('div')
            .attr('class', 'modal-footer')

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .attr('disabled', true)
            .attr('id', 'dynamicSearchFilterButton')
            .html('Filter selected entities')
            .on('click', () => {
                _selected.forEach(d => {
                    search.filterAxisByProperty(d, true)
                })
                _hsl.animatedTransition()
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Close')
    }

    search.open = function (axis, dimension, aggregation, targetIndex) {
        _dynSearchName = dimension.name + ' - '
        var i = 0
        dimension.color = undefined
        dimension.property_filters = undefined
        dimension.optional = false
        aggregation.optional = false
        var agg = dimension
        while (i < targetIndex) {
            agg = agg.aggr
            agg.optional = false
            _dynSearchName += agg.name + ' - '
            i++
        }
        agg.aggr = aggregation

        _dynSearchAxis = axis
        _dynSearchDimIndex = targetIndex
        _dynSearchProperty = aggregation

        runSearch(dimension)
        d3.select('#dynamicSearchModal')
            .select('h5')
            .html("Filter " + _dynSearchName + " Entities on " + axis + " axis by : " + aggregation.name)

        bootstrap.Modal.getOrCreateInstance('#dynamicSearchModal').show()
    }

    function runSearch(dimension) {
        d3.select('#filterByFeatureSearchResults').select('table').selectAll('*').remove()
        d3.select('#filterByFeatureResults-header').remove()
        loadingSearch()
        const query = getSearchEntitiesFeatureQuery(_hsl.getSession().getActive(), _data.dataset(), _uiSelectors.getBaseType(), _uiSelectors.getSingleActiveDimension('x'), dimension)
        postBackend(query[0], query[1])
            .then((jsonData) => {
                _searchResults = jsonData || []
                readySearch()

                const head_row = d3.select('#filterByFeatureSearchResults')
                    .select('table')
                    .append('thead')
                    .append('tr')
                    .attr('id', 'filterByFeatureResults-header')
                head_row.append('th').attr('scope', 'col').html('Name')
                head_row.append('th').attr('scope', 'col').html(dimension.name + '(s)')
                head_row.append('th').attr('scope', 'col').html(_uiSelectors.getBaseTypeName() + '(s)')
                head_row.append('th').attr('scope', 'col').html('Min ' + _uiSelectors.getSingleActiveDimensionName('x'))
                head_row.append('th').attr('scope', 'col').html('Max ' + _uiSelectors.getSingleActiveDimensionName('x'))

                d3.select('#filterByFeatureSearchResults')
                    .select('table')
                    .append('tbody')

                filterResults()
            })
    }

    function sortResults(a, b) {
        var diff
        diff = b.count_ent - a.count_ent
        if (diff !== 0) return diff

        diff = b.count_rel - a.count_rel
        if (diff !== 0) return diff

        if (a.name < b.name) return -1
        else return 1
    }

    function filterResults() {
        resetSelected()
        const input = d3.select('#filterByFeatureSearchInput').property('value')

        _last_search = input
        d3.select('#filterByFeatureSearchResults').selectAll('.search-entity-result').remove()
        d3.select('#filterByFeatureSearchResults')
            .select('tbody')
            .selectAll('tr')
            .data(_searchResults.filter(aRes => aRes.name.toLowerCase().includes(input.toLowerCase())).sort(sortResults))
            .enter()
            .append('tr')
            .attr('class', 'search-entity-result')

        const res_rows = d3.selectAll('.search-entity-result')
            .attr('id', d => 'filterByFeatureresult_' + validCssSelector(d.id))
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                selectEntity(d)
                d3.select('#filterByFeatureresult_' + validCssSelector(d.id))
                    .classed('selected', _selected.indexOf(d) > -1)
            })
        res_rows.append('th')
            .attr('scope', 'row')
            .html(d => d.name)
        res_rows.append('td').html(d => d.count_ent)
        res_rows.append('td').html(d => d.count_rel)
        res_rows.append('td').html(d => d.minx)
        res_rows.append('td').html(d => d.maxx)

        displayTruncate()
    }

    search.filterAxisByProperty = function (value, silent) {
        const property = _.cloneDeep(_dynSearchProperty)
        search.addSearchedTermBox(value.name, value.id, 'property_filter_' + _dynSearchAxis, _dynSearchAxis, _dynSearchName, property, _dynSearchDimIndex, value)
        _uiSelectors.filterAxisByProperty(_dynSearchAxis, property, _dynSearchDimIndex, value)
        if (!silent) _hsl.animatedTransition()
    }

    function selectEntity(entity) {
        if (_selected.indexOf(entity) === -1) {
            _selected.push(entity)
        } else {
            _selected.splice(_selected.indexOf(entity), 1)
        }
        updateActive()
    }

    function resetSelected() {
        _selected = []
        d3.select('#dynamicSearchModal')
            .selectAll('.selected')
            .classed('selected', false)
            .classed('disabled', d => _hsl.isEntityDirectlyFiltered(d))
        updateActive()
    }

    function updateActive() {
        d3.select('#dynamicSearchFilterButton')
            .attr('disabled', () => _selected.length > 0 ? null : true)
    }

    // SEARCH BOXES
    search.addSearchedTermBox = function (text, uri, type, axis, dimension, property, index, value) {
        const clean_text = (uri === undefined) ? validCssSelector(text) : validCssSelector(uri)
        // Don't add a new box if there is already one
        var box = d3.select('#searchbyTermContainer')
            .select('#search-kw-' + clean_text + '_' + validCssSelector(type))
        if (box.empty()) {
            box = d3
                .select('#searchByTermContainer')
                .append('div')
                .attr('id', 'search-kw-' + clean_text + '_' + validCssSelector(type))
                .style('padding', '3px')
                .style('margin', '3px')
                .style('background-color', defaultHighlightColor())
                .style('display', 'inline-block')
                .style('color', '#fff')

            box
                .append('div')
                .style('float', 'right')
                .style('display', 'inline-block')
                .style('margin-left', '3px')
                .append('a')
                .attr('class', 'close-x')
                .on('click', () => {
                    _uiSelectors.removeFilterAxisByProperty(axis, property, index, value)
                    box.remove()
                    _hsl.animatedTransition()
                })
                .style('color', '#fff')
                .html('x')

            var propName
            if (property.aggr) {
                propName = ''
                var propLoop = property
                while (propLoop.aggr) {
                    propLoop = propLoop.aggr
                    propName += propLoop.name
                    if (propLoop.aggr) propName += ' - '
                }
            } else {
                propName = property.name
            }


            const statsLine = box
                .append('div')
                .attr('class', 'search-stats')
                .style('display', 'inline-block')

            statsLine.append('text').attr('class', 'filter-axis').html(axis)
            statsLine.append('text').attr('class', 'filter-semi-column').html(' : ')
            statsLine.append('text').attr('class', 'filter-dimension').html(dimension)
            statsLine.append('text').attr('class', 'filter-name').html(propName)
            statsLine.append('text').attr('class', 'filter-equals').html(' = ')
            statsLine.append('text').attr('class', 'filter-value').html(text)

            box
                .append('div')
                .style('float', 'right')
                .style('display', 'inline-block')
                .style('margin-left', '3px')
                .append('a')
                .attr('class', 'close-x')
                .on('click', function (event) {
                    const filterContextMenu = [
                        {
                            title: 'Filter on y axis '
                        },
                        {
                            title: `Apply filter to ${_uiSelectors.getBaseTypeName()}(s) instead of filtering entities on y axis`,
                            action: () => {
                                _hsl.axisFilterToRelationshipFilter(property, _uiSelectors.getSingleSerialized(axis), axis, index)
                                _uiSelectors.removeFilterAxisByProperty(axis, property, index, value)
                                _hsl.animatedTransition()
                            }
                        },
                    ]
                    d3.contextMenu(filterContextMenu)(event)
                })
                .style('color', '#fff')
                .html('⎆')
        }
    }

    search.axisFilterToRelationshipFilter = function (filter, dim, axis, dimIndex) {
        var agg = _.cloneDeep(filter)
        var aggloop = agg
        while (aggloop.aggr) {
            aggloop = aggloop.aggr
        }
        delete aggloop.filtered
        var entity = aggloop.filtered_value
        aggloop.filtered_value = undefined

        var i = 0
        var dimloop = dim
        while (i < dimIndex) {
            dimloop = dimloop.aggr
            i += 1
        }
        dimloop.aggr = agg

        entity.aggregated_nodes = []
        entity.aggregated_nodes_ids = []
        entity.aggr = true

        return [entity, dim]
    }

    search.relationshipFilterToAxisFilter = function (filter, dimension, axis, dimIndex) {
        var dimloop = dimension
        var filterProperty = dimension
        var i = 0
        var dynSearchName = ''
        while (dimloop.aggr) {
            if (i >= dimIndex) {
                dynSearchName += dimloop.name + ' - '
            }
            if (i <= dimIndex) {
                filterProperty = filterProperty.aggr
            }
            dimloop = dimloop.aggr
            i += 1
        }

        search.addSearchedTermBox(filter.name, filter.id, 'property_filter_' + axis, axis, dynSearchName, filterProperty, dimIndex, filter)
        _uiSelectors.filterAxisByProperty(axis, filterProperty, dimIndex, filter)
    }

    // UTILS
    function loadingSearch() {
        d3.select('#dynamicSearchModal').style('cursor', 'progress')
        d3.select('#dynamicSearchModal').select('.loading-search').style('display', 'block').style('pointer-events', 'all')
        d3.select('#dynamicSearchModal').select('#filterByFeatureSearchResults').style('pointer-events', 'none')
            .select('.table').style('--bs-table-color-state', 'var(--bs-secondary)')
    }

    function readySearch() {
        d3.select('#dynamicSearchModal').style('cursor', null)
        d3.select('#dynamicSearchModal').select('.loading-search').style('display', 'none').style('pointer-events', 'none')
        d3.select('#dynamicSearchModal').select('#filterByFeatureSearchResults').style('pointer-events', null)
            .select('.table').style('--bs-table-color-state', null)
    }

    function displayTruncate() {
        d3.select('#filterByFeatureSearchResults')
            .style('max-height', 'calc( 100vh - 2 * var(--bs-modal-margin) - ' + ($('#dynamicSearchModal .modal-header').outerHeight() + $('#dynamicSearchModal .modal-footer').outerHeight() + $('#filterByFeatureSearchInput').height()) + 'px - 2 * var(--bs-modal-padding) - 3rem )')
    }

    return search
}