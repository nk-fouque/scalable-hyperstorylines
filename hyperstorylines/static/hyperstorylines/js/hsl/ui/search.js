import {getSearchEntitiesUrl, validCssSelector} from "../hsl-utils.js";

export default function search() {
    var search = {}

    var _hsl
    var _uiSelectors
    var _data

    var _delay

    search.hsl = function (hsl, uiSelectors) {
        _hsl = hsl
        _uiSelectors = uiSelectors
        _delay = Date.now()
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

        const content = div.append('div')
            .attr('id', 'searchModal')
            .attr('class', 'modal fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')

        const header = content.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Search")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('data-bs-dismiss', 'modal')
            .attr('aria-label', 'Close')

        const body = content.append('div').attr('class', 'modal-body')
        body.append('input').attr('id', 'searchInput')
            .attr('type', 'search')
            .attr('placeholder', 'Search...')
        body.append('div').attr('id', 'searchResults')
            .append('table').attr('class', 'table table-hover')

        const footer = content.append('div').attr('class', 'modal-footer')
        footer.append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Close')
        addListeners()
    }

    function addListeners() {
        d3.select('#searchInput')
            .on('input', (event) => {
                runSearch(event.target.value)
                if (Date.now() - _delay > 1000) {
                    _delay = Date.now()
                }
            })
    }

    function runSearch(input) {

        if (input !== '') {
            const url = getSearchEntitiesUrl(_data.datasetName(), _uiSelectors.getBaseType(), input)
            d3.json(url).then((jsonData) => {
                d3.selectAll('.search-entity-result').remove()
                d3.select('#results-header').remove()
                const head_row = d3.select('#searchResults')
                    .select('table')
                    .append('thead')
                    .append('tr')
                    .attr('id', 'results-header')
                head_row.append('th').attr('scope', 'col').html('Name')
                head_row.append('th').attr('scope', 'col').html('Type')
                head_row.append('th').attr('scope', 'col').html('Number of Relationships')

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
                res_rows.append('td').html(d => d.entity_type)
                res_rows.append('td').html(d => d.count)
            })
        } else {
            d3.selectAll('.search-entity-result').remove()
            d3.select('#results-header').remove()
        }
    }

    return search
}