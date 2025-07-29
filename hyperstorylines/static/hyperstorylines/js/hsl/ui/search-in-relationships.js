import {validCssSelector} from "../hsl-utils.js";
import {getEntityRelationshipsQuery, getSearchEntitiesUrl, postBackend} from "../url-utils.js";
import {defaultHighlightColor, termColor} from "../vis/style/constants.js";

export default function searchInRelationships() {
    var search = {}

    var _hsl
    var _uiSelectors
    var _data

    var _last_search
    var _selected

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
        d3.select('#openSearchButton').attr('disabled', null)
    }

    function createContainers() {
        const div = d3.select('#searchByTerm-panel')

        const content = div.append('div')
            .attr('id', 'searchModal')
            .attr('class', 'modal modal-lg fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'hidden')

        const header = content.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Search entities in relationships")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('data-bs-dismiss', 'modal')
            .attr('aria-label', 'Close')

        const body = content.append('div')
            .attr('class', 'modal-body')
        body.append('ul')
            .attr('class', 'nav nav-tabs')
            .attr('id', 'searchTab')
            .attr('role', 'tablist')
        body.append('div')
            .attr('class', 'tab-content')
            .attr('id', 'searchTabContent')

        createSearchMenu(body, 'filter')

        const footer = content.append('div').attr('class', 'modal-footer')

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .attr('disabled', true)
            .attr('id', 'searchFilterButton')
            .html('Add to filter')
            .on('click', () => {
                _selected.forEach(d => {
                    _hsl.filter(d, undefined, true)
                })
                search.close()
                _hsl.animatedTransition()
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .attr('disabled', true)
            .attr('id', 'searchFilterGroupButton')
            .html('Group before filtering')
            .on('click', () => {
                _hsl.getSession().userKnowledge().handleManualGroupAndFilter(_selected, _selected[0].type)
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .attr('disabled', true)
            .attr('id', 'searchTrackButton')
            .html('Track selected entities')
            .on('click', () => {
                _selected.forEach(d => {
                    _hsl.track(d, undefined, true)
                })
                search.close()
                _hsl.animatedTransition()
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .attr('disabled', true)
            .attr('id', 'searchTrackGroupButton')
            .html('Group before tracking')
            .on('click', () => {
                _hsl.getSession().userKnowledge().handleManualGroupAndTrack(_selected, _selected[0].type)
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Clear All Search')
            .on('click', () => {
                _hsl.clearAllSearchs()
                resetSelected()
            })

        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Close')

        div.append('button')
            .attr('type', 'button')
            .attr('id', 'openSearchButton')
            .attr('class', 'btn btn-secondary')
            .attr('disabled', true)
            .on('click', () => {
                search.open()
            })
            .html('Search Entities (Filter / Track)')

    }


    function createSearchMenu(div, id) {
        div.append('input')
            .attr('id', id + 'SearchInput')
            .attr('type', 'search')
            .attr('placeholder', 'Search...')
            .on('input', (event) => {
                runSearch(id)
            })
        div.append('input')
            .attr('type', 'checkbox')
            .attr('class', 'form-check-input')
            .attr('id', id + 'SearchStringsCheck')
            .attr('name', id + 'SearchStringsCheck')
            .on('input', (event) => {
                runSearch(id)
            })

        div.append('label')
            .attr('class', 'form-check-label')
            .attr('for', id + 'SearchStringsCheck')
            .html('Also search in text labels')

        div.append('div')
            .attr('class', 'loading-search')
            .style('display', 'none')
            .append('img')
            .attr('src', 'https://gitlab.inria.fr/ilda/hyperstorylines/-/raw/master/hyperstorylines/static/hyperstorylines/images/loading.gif?ref_type=heads')
            .attr('alt', 'Loading')
            .attr('width', 150)
            .attr('height', 150)

        div.append('div')
            .attr('id', id + 'SearchResults')
            .style('overflow', 'scroll')
            .append('table')
            .attr('class', 'table table-hover')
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
        d3.select('#searchModal')
            .selectAll('.selected, .disabled')
            .classed('selected', false)
            .classed('disabled', d => _hsl.isEntityDirectlyFiltered(d))
        updateActive()
    }

    function updateActive() {
        d3.select('#searchFilterButton')
            .attr('disabled', () => _selected.length > 0 ? null : true)
        d3.select('#searchTrackButton')
            .attr('disabled', () => _selected.length > 0 ? null : true)
        d3.select('#searchFilterGroupButton')
            .attr('disabled', () => _selected.length > 1 ? null : true)
        d3.select('#searchTrackGroupButton')
            .attr('disabled', () => _selected.length > 1 ? null : true)
    }

    // Modal Control
    search.open = function (tab) {
        resetSelected()
        bootstrap.Modal.getOrCreateInstance('#searchModal').show()
        if (tab !== undefined) {
            search.selectTab(tab)
        }
    }

    search.close = function () {
        bootstrap.Modal.getOrCreateInstance('#searchModal').hide()
    }

    search.selectTab = function (tab) {
        d3.select('#searchTab').selectAll('.nav-link').classed('active', false)
        d3.select('#searchTab').select('#' + tab + '-tab').classed('active', true)
        d3.select('#searchTabContent').selectAll('.tab-pane').classed('active', false)
        d3.select('#searchTabContent').selectAll('.tab-pane').classed('show', false)
        d3.select('#searchTabContent').select('#' + tab).classed('active', true)
        d3.select('#searchTabContent').select('#' + tab).classed('show', true)
    }

    //Search boxes
    search.addEntitySearchBox = function (entity, dimension) {
        search.addSearchedTermBox(entity.name, entity.id, 'entity')
        search.updateStatsEntity(entity, 'entity', dimension)
    }

    search.addEntityTrackBox = function (entity) {
        search.addSearchedTermBox(entity.name, entity.id, 'entity_track')
        search.updateStatsEntity(entity, 'entity_track')
    }

    search.addTermTrackBox = function (text) {
        search.addSearchedTermBox(text, undefined, 'term_track')
        search.updateStatsEntity(text, 'term_track')
    }

    search.addSearchedTermBox = function (text, uri, type) {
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
                .style('background-color', () => {
                    if (type === 'entity_track' || type === 'term_track') {
                        return termColor()
                    } else {
                        return defaultHighlightColor()
                    }
                })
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
                    _hsl.removeSearchedTerm(text, uri, type)
                    box.remove()
                })
                .style('color', '#fff')
                .html('x')

            const statsLine = box
                .append('div')
                .attr('class', 'search-stats')
                .style('display', 'inline-block')


            statsLine.append('text').attr('class', 'filter-axis')
            statsLine.append('text').attr('class', 'filter-semi-column')
            statsLine.append('text').attr('class', 'filter-dimension')
            statsLine.append('text').attr('class', 'filter-name')
            statsLine.append('text').attr('class', 'filter-equals')
            statsLine.append('text').attr('class', 'filter-value').html(text)

            statsLine.append('text').attr('class', 'filter-open-bracket')
            statsLine.append('text').attr('class', 'filter-aggr-content')
            statsLine.append('text').attr('class', 'filter-rel-stats')
            statsLine.append('text').attr('class', 'filter-close-bracket')
        }
    }

    search.updateStatsEntity = function (entity, type, dimension) {
        const stats = {}
        if (entity.filterAggregator) {
            stats[entity.filterAggregator.uri] = entity.count_ent ? entity.count_ent : '?'
        } else if (entity.aggr) {
            stats[entity.type] = entity.aggregated_nodes.length
        } else {
            stats[entity.type] = 1
        }

        const query = getEntityRelationshipsQuery(_hsl.getOptions(), _data.dataset(), _uiSelectors.getBaseType(), entity.id, _data.getFilterAggregator(entity.id))
        postBackend(query[0], query[1]).then(jsonData => {
            entity.original_edges_ids = jsonData.edges
            entity.related_edges = jsonData.edges
            stats['relationships'] = _data.getNumberOfRelationships(entity) + '/' + entity.related_edges.length

            var statsString = ''
            for (let aType in stats) {
                if (aType !== 'relationships' && aType !== 'term') statsString += stats[aType] + ' ' + _uiSelectors.getDimensionName(aType) + ', '
            }

            const relStats = stats['relationships'] + ' ' + _uiSelectors.getBaseTypeName() + '(s)'

            const box = d3.select('#searchbyTermContainer')
                .select('#search-kw-' + validCssSelector(entity.id) + '_' + type)

            const div = box.select('.search-stats')

            div.select('.filter-axis').html(_uiSelectors.getBaseTypeName())
            div.select('.filter-semi-column').html(' : ')

            var termString = ''
            if (dimension === undefined) dimension = entity.filterAggregator
            if (dimension !== undefined) {
                termString += dimension.name
                var dimLoop = dimension
                while (dimLoop.aggr) {
                    dimLoop = dimLoop.aggr
                    termString += ' - ' + dimLoop.name
                }
            } else {
                if (entity.type !== 'term') termString += _uiSelectors.getDimensionName(entity.type)
            }
            div.select('.filter-name').html(termString)
            div.select('.filter-equals').html(' = ')
            div.select('.filter-value')
                .html(entity.name)
                .style('text-decoration', 'underline')
                .on('click', (event) => {
                    const entityMenu = _hsl.getEntityInteractions().contextMenu('filter', entity, 'filterBox', undefined, dimension)
                    if (entityMenu) d3.contextMenu(entityMenu)(event)
                })

            div.select('.filter-open-bracket').html('(')
            div.select('.filter-aggr-content').html(statsString)
                .style('text-decoration', () => dimension !== undefined ? 'underline' : '')
                .on('click', (event) => {
                    if (dimension === undefined) return
                    const filterContextMenu = []
                    const activeDims = _uiSelectors.getActiveDimensions()
                    const activeAggs = _uiSelectors.getActiveAggregations()

                    for (let axis in activeDims) {
                        filterContextMenu.push({
                            title: 'Restrict ' + axis + ' axis to only these ' + dimension.name + '(s)',
                            action: () => {
                                _hsl.relationshipFilterToAxisFilter(entity, dimension, axis, 0)
                                _hsl.filterByAggrEntity(entity, axis + 'DimFilter')
                                _hsl.animatedTransition()
                            },
                            disabled: activeDims[axis].uri !== dimension.uri
                        })

                        var dimloop = dimension
                        var aggloop = dimension.aggr

                        // Allow also for aggregation
                        // Get dimIndex from there
                        for (let i in activeAggs[axis]) {
                            dimloop = aggloop
                            aggloop = aggloop.aggr
                            if (aggloop !== undefined) {
                                if (activeAggs[axis][i].entity_type === dimloop.uri) {
                                    const dimLoopC = dimloop
                                    filterContextMenu.push({
                                        title: 'Restrict ' + axis + ' axis to only these ' + dimloop.name + '(s) aggregations',
                                        action: () => {
                                            _hsl.relationshipFilterToAxisFilter(entity, dimLoopC, axis, Number(i) + 1)
                                            _hsl.filterByAggrEntity(entity, axis + 'DimFilter')
                                            _hsl.animatedTransition()
                                        }
                                    })
                                }
                            }
                        }
                    }

                    d3.contextMenu(filterContextMenu)(event)
                })
            div.select('.filter-rel-stats').html(relStats)
            div.select('.filter-close-bracket').html(')')
        })
    }

    //Run Search
    function runSearch(id) {
        const input = d3.select('#' + id + 'SearchInput').property('value')
        const strings = d3.select('#' + id + 'SearchStringsCheck').property('checked')

        _last_search = input
        if (input !== '') {
            setTimeout(() => {
                // Wait for a timeout delay and check the box hasn't changed
                // This means we only send a search query to the server once the user has paused their typing
                if (_last_search !== input) return
                loadingSearch()
                const url = getSearchEntitiesUrl(_hsl.getSession().getActive(), _data.dataset(), _uiSelectors.getBaseType(), input, strings)
                d3.json(url).then((jsonData) => {
                    // Check again in case the request answer comes too late and another search has been sent since, ignore new results
                    if (_last_search !== input) return
                    readySearch()
                    d3.select('#' + id + 'SearchResults').select('table').selectAll('*').remove()
                    d3.select('#' + id + 'Results-header').remove()
                    d3.select('#' + id + 'TrackKeyword').remove()
                    const head_row = d3.select('#' + id + 'SearchResults')
                        .select('table')
                        .append('thead')
                        .append('tr')
                        .attr('id', id + 'Results-header')
                    head_row.append('th').attr('scope', 'col').html('Name')
                    head_row.append('th').attr('scope', 'col').html('Type')
                    head_row.append('th').attr('scope', 'col').html(_uiSelectors.getBaseTypeName() + '(s)')

                    d3.select('#' + id + 'SearchResults')
                        .select('table')
                        .append('tbody')
                        .selectAll('tr')
                        .data(jsonData)
                        .enter()
                        .append('tr')
                        .attr('class', 'search-entity-result')

                    const res_rows = d3.selectAll('.search-entity-result')
                        .attr('id', d => id + 'result_' + validCssSelector(d.id))
                        .style('cursor', 'pointer')
                        .classed('disabled', (d) => _hsl.isEntityDirectlyFiltered(d))
                        .on('click', (event, d) => {
                            selectEntity(d)
                            d3.select('#' + id + 'result_' + validCssSelector(d.id))
                                .classed('selected', _selected.indexOf(d) > -1)
                        })
                    res_rows.append('th')
                        .attr('scope', 'row')
                        .html(d => d.name)
                    res_rows.append('td').html(d => d.type_label)
                    res_rows.append('td').html(d => d.count)

                    const track_kw = d3.select('#' + id + 'Search')
                        .append('table')
                        .attr('class', 'table table-hover')
                        .attr('id', id + 'trackKeyword')
                        .append('tbody')
                        .append('tr')
                        .style('cursor', 'pointer')
                        .attr('data-bs-dismiss', 'modal')
                        .on('click', () => {
                            selectEntity(input)
                        })

                    track_kw.append('th')
                        .attr('scope', 'row')
                        .html('Find "' + input + '" in full texts')
                    track_kw.append('td')
                    track_kw.append('td')

                    displayTruncate(id)
                })
            }, 400)
        } else {
            d3.selectAll('.search-entity-result').remove()
            d3.select('#' + id + 'Results-header').remove()
            d3.select('#' + id + 'TrackKeyword').remove()
        }
    }

    // UTILS
    function loadingSearch() {
        d3.select('#searchModal').style('cursor', 'progress')
        d3.select('#searchModal').select('.loading-search').style('display', 'block').style('pointer-events', 'all')
        d3.select('#searchModal').select('#filterSearchResults').style('pointer-events', 'none')
            .select('.table').style('--bs-table-color-state', 'var(--bs-secondary)')
    }

    function readySearch() {
        d3.select('#searchModal').style('cursor', null)
        d3.select('#searchModal').select('.loading-search').style('display', 'none').style('pointer-events', 'none')
        d3.select('#searchModal').select('#filterSearchResults').style('pointer-events', null)
            .select('.table').style('--bs-table-color-state', null)
    }

    function displayTruncate(id) {
        d3.select('#' + id + 'SearchResults')
            .style('max-height', 'calc( 100vh - 2 * var(--bs-modal-margin) - ' + ($('#searchModal .modal-header').outerHeight() + $('#searchModal .modal-footer').outerHeight() + $('#' + id + 'SearchInput').height()) + 'px - 2 * var(--bs-modal-padding) - 3rem )')
    }

    return search
}