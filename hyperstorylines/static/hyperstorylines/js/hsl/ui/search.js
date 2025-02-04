import {validCssSelector} from "../hsl-utils.js";
import {
    getEntityRelationshipsQuery,
    getSearchEntitiesUrl,
    postBackend
} from "../url-utils.js";

export default function search() {
    var search = {}

    var _hsl
    var _uiSelectors
    var _data

    var _last_search

    // Setup
    search.hsl = function (hsl, uiSelectors) {
        _hsl = hsl
        _uiSelectors = uiSelectors
        createContainers()
        return search
    }

    search.data = function (data) {
        _data = data
    }

    function createContainers() {
        const div = d3.select('#searchByTerm-panel')
        div.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-toggle', 'modal')
            .attr('data-bs-target', '#searchModal')
            .html('Search')

        div.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('id', 'clearAllSearchsMainButton')
            .html('Clear All Search')
            .on('click', () => _hsl.clearAllSearchs())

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

        body.append('input').attr('id', 'searchInput')
            .attr('type', 'search')
            .attr('placeholder', 'Search...')
        body.append('input')
            .attr('type', 'checkbox')
            .attr('class', 'form-check-input')
            .attr('id', 'searchStringsCheck')
            .attr('name', 'searchStringsCheck')
        body.append('label')
            .attr('class', 'form-check-label')
            .attr('for', 'searchStringsCheck')
            .html('Also search in text labels')
        body.append('div')
            .attr('id', 'searchResults')
            .style('overflow', 'scroll')
            .append('table')
            .attr('class', 'table table-hover')

        const footer = content.append('div').attr('class', 'modal-footer')
        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Close')

        $('#searchModal').on('shown.bs.modal', () => {
            $('#searchInput').focus()
        })
        addListeners()
    }

    function addListeners() {
        d3.select('#searchInput')
            .on('input', (event) => {
                runSearch(event.target.value, d3.select('#searchStringsCheck').property('checked'))
            })
        d3.select('#searchStringsCheck')
            .on('input', (event) => {
                runSearch(d3.select('#searchInput').property('value'), event.target.checked)
            })
    }

    //Search boxes
    search.addEntitySearchBox = function (entity) {
        search.addSearchedTermBox(entity.name, entity.id, 'entity')
        search.updateStatsEntity(entity)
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
                    if (type === 'term_relationship') {
                        return '#d94801'
                    } else {
                        return '#3182bd'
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

            box
                .append('div')
                .attr('class', 'search-stats')
                .style('display', 'inline-block')
                .html(text)
        }
    }

    search.updateStatsEntity = function (entity) {
        const stats = {}
        if (entity.aggr) {
            stats[entity.type] = entity.aggregated_nodes.length
        } else {
            stats[entity.type] = 1
        }

        const query = getEntityRelationshipsQuery(_hsl.session().getActive(), _data.dataset(), _uiSelectors.getBaseType(), entity.id, _data.getFilterAggregator(entity.id))
        postBackend(query[0], query[1]).then(jsonData => {
            entity.original_edges_ids = jsonData.edges
            entity.related_edges = jsonData.edges
            stats['relationships'] = _data.getNumberOfRelationships(entity) + '/' + entity.related_edges.length

            var statsString = ''
            for (let type in stats) {
                if (type !== 'relationships') statsString += ', ' + stats[type] + ' ' + _uiSelectors.getDimensionName(type)
                else statsString += ', ' + stats[type] + ' relationships'
            }

            d3.select('#searchbyTermContainer')
                .select('#search-kw-' + validCssSelector(entity.id) + '_entity')
                .select('.search-stats')
                .html(entity.name + ' (' + statsString.substring(2) + ')')
        })
    }

    function loadingSearch() {
        d3.select('#searchModal').style('cursor', 'progress')
    }

    function readySearch() {
        d3.select('#searchModal').style('cursor', null)
    }

    //Run Search
    function runSearch(input, strings) {
        _last_search = input
        if (input !== '') {
            setTimeout(() => {
                // Wait for a timeout delay and check the box hasn't changed
                // This means we only send a search query to the server once the user has paused their typing
                if (_last_search !== input) return
                loadingSearch()
                const url = getSearchEntitiesUrl(_hsl.session().getActive(), _data.dataset(), _uiSelectors.getBaseType(), input, strings)
                d3.json(url).then((jsonData) => {
                    // Check again in case the request answer comes too late and another search has been sent since, ignore new results
                    if (_last_search !== input) return
                    readySearch()
                    d3.select('#searchResults').select('table').selectAll('*').remove()
                    d3.select('#results-header').remove()
                    d3.select('#trackKeyword').remove()
                    const head_row = d3.select('#searchResults')
                        .select('table')
                        .append('thead')
                        .append('tr')
                        .attr('id', 'results-header')
                    head_row.append('th').attr('scope', 'col').html('Name')
                    head_row.append('th').attr('scope', 'col').html('Type')
                    head_row.append('th').attr('scope', 'col').html('Relationships')

                    d3.select('#searchResults')
                        .select('table')
                        .append('tbody')
                        .selectAll('tr')
                        .data(jsonData)
                        .enter()
                        .append('tr')
                        .attr('class', 'search-entity-result')

                    const res_rows = d3.selectAll('.search-entity-result')
                        .attr('id', d => 'result_' + validCssSelector(d.id))
                        .attr('data-bs-dismiss', 'modal')
                        .style('cursor', 'pointer')
                        .on('click', (event, d) => {
                            _hsl.filter(d)
                        })
                    res_rows.append('th')
                        .attr('scope', 'row')
                        .html(d => d.name)
                    res_rows.append('td').html(d => d.type)
                    res_rows.append('td').html(d => d.count)

                    const track_kw = d3.select('.modal-body')
                        .append('table')
                        .attr('class', 'table table-hover')
                        .attr('id', 'trackKeyword')
                        .append('tbody')
                        .append('tr')
                        .style('cursor', 'pointer')
                        .attr('data-bs-dismiss', 'modal')
                        .on('click', () => {
                            _hsl.searchRelationshipsByTerm(input)
                        })

                    track_kw.append('th')
                        .attr('scope', 'row')
                        .html('Track keyword : "' + input + '"')
                    track_kw.append('td')
                    track_kw.append('td')

                    d3.select('#searchResults')
                        .style('max-height', 'calc( 100vh - 2 * var(--bs-modal-margin) - ' + ($('.modal-header').outerHeight() + $('.modal-footer').outerHeight() + $('#searchInput').height()) + 'px - 2 * var(--bs-modal-padding) - 3rem )')
                })
            }, 400)
        } else {
            d3.selectAll('.search-entity-result').remove()
            d3.select('#results-header').remove()
            d3.select('#trackKeyword').remove()
        }
    }

    return search
}