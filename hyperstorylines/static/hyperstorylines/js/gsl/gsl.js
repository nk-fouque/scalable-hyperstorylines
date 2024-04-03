import data from './data/manager.js'
import chart from './vis/chart.js'
import uiSelectors from './ui/selectors.js'
import {getScenesURL, ready} from './hsl-utils.js'
import entityInteractions from './interactions/entity.js'
import backgroundInteractionsDemo from './interactions/background-demo.js'
import scenesInteractions from './interactions/scenes.js'

export default function hsl() {
    var _data
    var _uiSelectors
    var _chart
    var _entityInteractions
    var _backgroundInteractions
    var _scenesInteractions
    var _highlighted_location
    var _rotation = 0

    //////////////////////////////////////////////////////////////////////////////
    // INITIALIZE
    //////////////////////////////////////////////////////////////////////////////
    var hsl = {}
    hsl.init = function () {
        _backgroundInteractions = backgroundInteractionsDemo().hsl(hsl)
        _entityInteractions = entityInteractions().hsl(hsl)
        _scenesInteractions = scenesInteractions().hsl(hsl)
        _chart = chart()
        _uiSelectors = uiSelectors().hsl(hsl)
        d3.json('/geostorylines/datasets-available').then(function (data) {
            _highlighted_location = data.highlighted_location
            // PAPER CONF:
            //_rotation = 30
            hsl.changeDataset(data.datasets[0])
            ready()
        })
        return hsl
    }

    hsl.show = function () {
        hsl.createContainers()
        _uiSelectors = uiSelectors()
            .hsl(hsl)
            .dimensions(_data.dimensions())
            .aggregations(_data.aggregations())
            .addHelp()
        // THIS IS VERY UGLY
        //_chart.axes().yAxis().uiSelectors(_uiSelectors)
        _chart.dataAndSelectors(_data, _uiSelectors)
        hsl.updateNarrative()
        return hsl
    }

    hsl.data = function (name, dimensions) {
        _data = data().init(name, dimensions)
        //_chart.axes().yAxis().data(_data)
        return hsl
    }

    hsl.createContainers = function () {
        const main = d3.select('.hsl-container')
        main
            .append('div')
            .attr('class', 'hsl-extraselector')
            .append('button')
            .attr('id', 'help')
            .attr('class', 'btn btn-secondary helpContent_open')
            .html('Help')
        main.append('div').attr('class', 'hsl-legend-x')
        main.append('div').attr('class', 'hsl-legend-y')
        main.append('div').attr('class', 'hsl-scene')
        main.append('div').attr('class', 'hsl-vertical-scroll')
        main.append('div').attr('class', 'hsl-horizontal-scroll')
        _chart.createContainers()
        d3.select('#hsl-main').select('#hsl-legend-y-g').raise()
    }

    hsl.addSearchByKeywordsListeners = function () {
        document
            .getElementById('searchKeywordButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                hsl.searchByKeyword(text)
            })
        document
            .getElementById('searchEntityButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                hsl.searchByEntity(text)
            })
        d3.selectAll('#clearSearchButton').on('click', function () {
            const text = d3.select('#searchInput').node().value
            hsl.clearSearchByKeyword()
        })
    }

    hsl.addSearchKeywordBox = function (text, stats, type) {
        const regex = new RegExp(' ', 'g')
        const text_no_spaces = text.replace(regex, '-')
        const div = d3
            .select('#searchKeywordsContainer')
            .append('div')
            .attr('id', 'search-kw-' + text_no_spaces + '_' + type)
            .style('padding', '3px')
            .style('margin', '3px')
            .style('background-color', () => {
                if (type == 'keyword') {
                    return '#d94801'
                } else {
                    return '#3182bd'
                }
            })
            .style('display', 'inline-block')
            .style('color', '#fff')
        div
            .append('div')
            .style('float', 'right')
            .style('display', 'inline-block')
            .style('margin-left', '3px')
            .append('a')
            .attr('id', 'search-kw-x-' + text_no_spaces)
            .on('click', (event, d) => hsl.removeSearchKeyword(text, type))
            .on('mouseover', (event, d) => {
                d3.select('#search-kw-x-' + text_no_spaces).style(
                    'text-decoration',
                    'underline',
                )
            })
            .on('mouseout', (event, d) => {
                d3.select('#search-kw-x-' + text_no_spaces).style(
                    'text-decoration',
                    'none',
                )
            })
            .style('color', '#fff')
            .html('x')
        var statsString = ''
        for (let type in stats) {
            statsString += ', ' + stats[type] + ' ' + type
        }
        if (statsString == '') {
            statsString = '  0 results'
        }
        div
            .append('div')
            .style('display', 'inline-block')
            .html(text + ' (' + statsString.substring(2) + ')')
    }

    //////////////////////////////////////////////////////////////////////////////
    // DRAWING AND CLEAN
    //////////////////////////////////////////////////////////////////////////////
    hsl.draw = function () {
        d3.select('#hsl-scene-svg').attr('visibility', 'hidden')
        if (_data.narrative().scenes().length == 0) {
            _chart.drawNoData(_backgroundInteractions)
        } else {
            _chart.draw(
                _data.narrative(),
                _entityInteractions,
                _backgroundInteractions,
                _scenesInteractions,
                _data.map(),
                _rotation
            )
        }
        hsl.updateSelected()
        _chart.resetScrollbars()
        d3.select('#hsl-scene-svg').attr('visibility', 'visible')
        setTimeout(() => {
            _chart.axes().yAxis().updateScroll(_data.narrative(), _data, false)
        }, 100);
        return hsl
    }

    hsl.reset = function () {
        d3.select('.hsl-container').selectAll('*').remove()
        _uiSelectors.reset()
        return hsl
    }

    //////////////////////////////////////////////////////////////////////////////
    // UPDATE
    //////////////////////////////////////////////////////////////////////////////
    hsl.updateNarrative = function () {
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections, datasetName)
        d3.json(url)
            .then(function (data) {
                _data.map(data.geometry.locations.content, _highlighted_location)
                hsl.constructScenes(data)
                _data.setNodesDict(data.nodes_dict)
                const newScenes = data.scenes
                const nScenes = newScenes.length
                const chartDimensions = _chart.getDimensions(nScenes)
                _chart.size(chartDimensions[0], chartDimensions[1])
                _data.updateNarrative(newScenes, _chart.width, _chart.height)
                _chart.updateSizeNarrative(_data.narrative())
                hsl.draw()
            })
    }
    hsl.constructScenes = function (data) {
        console.log(data)
        const nodes = data.nodes_dict
        const locations = {}
        for (let nId in nodes) {
            const node = nodes[nId]
            if (!node.aggregated_nodes_ids) continue
            nodes[nId].aggregated_nodes = []
            node.aggregated_nodes_ids.forEach(aggrId => {
                nodes[nId].aggregated_nodes.push(nodes[aggrId])
            })
            if (nodes[nId].type == 'locations') {
                locations[node.name] = node
            }
        }
        const rawScenes = data.scenes
        rawScenes.forEach(e => {
            e.characters = []
            e.charactersIds.forEach(c_id => {
                if (nodes[c_id] != undefined)
                    e.characters.push(nodes[c_id])
            })
            e.keyEntity = nodes[e.keyEntity['id']]
            e.locations = []
            e.edge.nodes_ids.forEach(nId => {
                const node = nodes[nId]
                if (node.type == 'locations') {
                    e.locations.push(node)
                }
            })
        })

        data.geometry.locations.content.features.forEach(f => {
            if (f.properties.name in locations) {
                f.properties.node = locations[f.properties.name]
            } else {
                const firstKey = Object.keys(nodes)[0]
                const extraNode = JSON.parse(JSON.stringify(nodes[firstKey]))
                extraNode.id = f.properties.name
                extraNode.name = f.properties.name
                extraNode.type = 'locations'
                extraNode.related_edges = []
                for (let dim in extraNode.related_nodes) {
                    extraNode.related_nodes[dim] = []
                }
                f.properties.node = extraNode
            }
        })
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO UI SELECTORS
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeDimension = function () {
        _uiSelectors.updateAggregators()
        hsl.updateNarrative()
    }

    hsl.changeAggregation = function () {
        hsl.updateNarrative()
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SELECTION
    //////////////////////////////////////////////////////////////////////////////
    hsl.select = function (entity) {
        _data.toggleSelection(entity)
        hsl.updateSelected()
    }

    hsl.updateSelected = function () {
        _chart.updateSelected(_data, _uiSelectors.getAllSelections())
    }

    hsl.resetSelected = function () {
        _data.resetSelected()
        hsl.updateSelected()
    }

    //////////////////////////////////////////////////////////////////////////////
    // DATASET SELECTOR
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeDataset = function (name) {
        d3.json('/geostorylines/get_data/?q=' + name).then((data) => {
            hsl.data(name, data).reset().show();
            d3.select('#dataset-selector-label').node().innerHTML = name
        })
    }
    return hsl
}