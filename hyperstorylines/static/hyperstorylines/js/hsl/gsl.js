import data from './data/manager.js'
import chart from './vis/chart.js'
import uiSelectors from './ui/selectors.js'
import {getDatasetsAvailableURL, getScenesURL, loading, ready} from './hsl-utils.js'
import entityInteractions from './interactions/entity.js'
import backgroundInteractions from './interactions/background.js'
import scenesInteractions from './interactions/scenes.js'
import barchart from "./vis/barchart.js";
import {getChartDimensions} from "./vis/style/chart.js";

export default function gsl() {
    var _data
    var _uiSelectors
    var _chart
    var _entityInteractions
    var _backgroundInteractions
    var _scenesInteractions
    var _barchart
    var _highlighted_location
    var _rotation = 0
    var _sceneMode = 'map-glyph'

    //////////////////////////////////////////////////////////////////////////////
    // INITIALIZE
    //////////////////////////////////////////////////////////////////////////////
    var gsl = {}
    gsl.init = function () {
        _barchart = barchart().hsl(gsl)
        _backgroundInteractions = backgroundInteractions().hsl(gsl)
        _entityInteractions = entityInteractions().hsl(gsl)
        _scenesInteractions = scenesInteractions().hsl(gsl)
        gsl.addColorListener()
        _chart = chart()
        _uiSelectors = uiSelectors().hsl(gsl)
        const url = getDatasetsAvailableURL()
        loading()
        d3.json(url).then(function (data) {
            _highlighted_location = data.highlighted_location
            _rotation = data.map_rotation
            // PAPER CONF
            //_rotation = 30
            gsl.changeDataset(data.datasets[0])
            ready()
        })
        return gsl
    }

    gsl.show = function () {
        gsl.createContainers()
        _uiSelectors = uiSelectors()
            .hsl(gsl)
            .dimensions(_data.dimensions())
            .aggregations(_data.aggregations())
            .addHelp()
        _chart.dimensions(_uiSelectors.getAllDimensions())
        _barchart.dimensions(
            _uiSelectors.getAllDimensions(),
            _uiSelectors.getAllSelections(),
        )
        gsl.updateNarrative()
        return gsl
    }

    gsl.data = function (name, dimensions) {
        _data = data().init(name, dimensions)
        return gsl
    }

    gsl.createContainers = function () {
        const main = d3.select('.hsl-container')
        const selectors = main
            .append('div')
            .attr('class', 'hsl-selectors')
            .attr('id', 'dimension-select')
        const dims = ['x', 'y', 'z']
        dims.forEach((d) => {
            selectors.append('div').attr('class', 'hsl-' + d + 'selector')
        })
        const extraSelectors = selectors
            .append('div')
            .attr('class', 'hsl-extraselector')
        extraSelectors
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

    //////////////////////////////////////////////////////////////////////////////
    // DRAWING AND CLEAN
    //////////////////////////////////////////////////////////////////////////////
    gsl.draw = function () {
        d3.select('#hsl-scene-svg').attr('visibility', 'hidden')
        if (_data.narrative().scenes().length === 0) {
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
        _barchart.draw(
            _data.entitiesDictionary(),
            _backgroundInteractions,
            _entityInteractions,
        )
        gsl.updateSelected()
        _chart.resetScrollbars()
        d3.select('#hsl-scene-svg').attr('visibility', 'visible')
        setTimeout(() => {
            _chart.axes().yAxis().updateScroll()
        }, 100);
        return gsl
    }

    gsl.reset = function () {
        d3.select('.hsl-container').selectAll('*').remove()
        _uiSelectors.reset()
        return gsl
    }

    gsl.drawSummary = function () {
        _barchart.draw(
            _data.entitiesDictionary(),
            _backgroundInteractions,
            _entityInteractions,
        )
        _barchart.updateAfterFilterAndSearch(_data.filteredEntities())
        _barchart.updateSelected(_data)
    }

    //////////////////////////////////////////////////////////////////////////////
    // UPDATE
    //////////////////////////////////////////////////////////////////////////////
    gsl.updateNarrative = function () {
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections,
            datasetName,
            _data.filteredEntities(),
            _data.searchedTermsForEntities(),
            _data.searchedTermsForRelationships())
        loading()
        d3.json(url)
            .then(function (data) {
                gsl.constructScenes(data)
                _data.map(data.maps)
                _data.nodesDict(data.nodes_dict)
                const newScenes = data.scenes
                const nScenes = newScenes.length
                const chartDimensions = getChartDimensions(nScenes, _sceneMode)
                _chart.size(chartDimensions[0], chartDimensions[1])
                _data.updateNarrative(newScenes, _chart.width, _chart.height, _sceneMode)
                _chart.updateSizeNarrative(_data.narrative())
                gsl.draw()
                ready()
            })
    }
    gsl.constructScenes = function (data) {
        console.log('_highlighted_location')
        console.log(_highlighted_location)
        const nodes = data.nodes_dict
        const firstKey = Object.keys(nodes)[0]
        const extraNode = JSON.parse(JSON.stringify(nodes[firstKey]))
        extraNode.id = 'non-mentioned-location'
        extraNode.name = 'non-mentioned-location'
        extraNode.type = 'locations'
        extraNode.related_edges = []
        for (let dim in extraNode.related_nodes) {
            extraNode.related_nodes[dim] = []
        }
        const locations = {}

        for (let nId in nodes) {
            const node = nodes[nId]
            if (!node.aggregated_nodes_ids) continue
            nodes[nId].aggregated_nodes = []
            node.aggregated_nodes_ids.forEach(aggrId => {
                nodes[nId].aggregated_nodes.push(nodes[aggrId])
            })
            if (nodes[nId].type === 'locations') {
                locations[node.name] = node
            }
        }
        const rawScenes = data.scenes
        rawScenes.forEach(e => {
            e.characters = []
            e.charactersIds.forEach(c_id => {
                if (nodes[c_id] !== undefined)
                    e.characters.push(nodes[c_id])
            })
            e.keyEntity = nodes[e.keyEntity['id']]
            e.locations = []
            e.edge.nodes_ids.forEach(nId => {
                const node = nodes[nId]
                if (node.type === 'locations') {
                    e.locations.push(node)
                }
            })
        })
        // TODO THIS DIM MIGHT NOT ALWAYS BE Z
        const activeMapDimension = _uiSelectors.getSingleActiveDimension('z')
        data.maps[activeMapDimension].features.forEach(f => {
            if (f.properties.name in locations) {
                f.properties.node = locations[f.properties.name]
            } else {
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
            if (f.properties.name === _highlighted_location) {
                f.properties.highlighted = true
                console.log(f.properties.name)
            } else {
                f.properties.highlighted = false
            }
        })
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO UI SELECTORS
    //////////////////////////////////////////////////////////////////////////////
    gsl.changeDimension = function () {
        _uiSelectors.updateAggregators()
        gsl.updateNarrative()
    }

    gsl.changeAggregation = function () {
        gsl.updateNarrative()
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SELECTION
    //////////////////////////////////////////////////////////////////////////////
    gsl.select = function (entity) {
        _data.toggleSelection(entity)
        gsl.updateSelected()
    }

    gsl.updateSelected = function () {
        _chart.updateSelected(_data, _uiSelectors.getAllSelections())
    }

    gsl.resetSelected = function () {
        _data.resetSelected()
        gsl.updateSelected()
    }

    //////////////////////////////////////////////////////////////////////////////
    // SEARCH AND FILTER COMMON
    //////////////////////////////////////////////////////////////////////////////
    gsl.addSearchKeywordBox = function (text, stats, type) {
        const regex = new RegExp(' ', 'g')
        const text_no_spaces = text.replace(regex, '-')
        const div = d3
            .select('#searchKeywordsContainer')
            .append('div')
            .attr('id', 'search-kw-' + text_no_spaces + '_' + type)
            .style('padding', '3px')
            .style('margin', '3px')
            .style('background-color', () => {
                if (type === 'keyword') {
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
            .on('click', (d) => gsl.removeSearchKeyword(text, type))
            .on('mouseover', (d) => {
                d3.select('#search-kw-x-' + text_no_spaces).style(
                    'text-decoration',
                    'underline',
                )
            })
            .on('mouseout', (d) => {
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
        if (statsString === '') {
            statsString = '  0 results'
        }
        div
            .append('div')
            .style('display', 'inline-block')
            .html(text + ' (' + statsString.substring(2) + ')')
    }

    gsl.addSearchByKeywordsListeners = function () {
        document
            .getElementById('searchKeywordButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                gsl.searchByKeyword(text)
            })
        document
            .getElementById('searchEntityButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                gsl.searchByEntity(text)
            })
        d3.selectAll('#clearSearchButton').on('click', function () {
            const text = d3.select('#searchInput').node().value
            gsl.clearSearchByKeyword()
        })
    }


    //////////////////////////////////////////////////////////////////////////////
    // DATASET SELECTOR
    //////////////////////////////////////////////////////////////////////////////
    gsl.changeDataset = function (name) {
        d3.json('/geostorylines/get_data/?q=' + name).then((data) => {
            gsl.data(name, data).reset().show()
            d3.select('#dataset-selector-label').node().innerHTML = name
        })
    }

    //////////////////////////////////////////////////////////////////////////////
    // COLORS
    //////////////////////////////////////////////////////////////////////////////
    gsl.addColorListener = function () {
        d3.selectAll('#clearAllColorsButton').on('click', function () {
            hsl.resetColors()
            hsl.updateSelected()
        })
    }

    gsl.addColor = function (entity, color) {
        return _data.addColor(entity, color)
    }

    gsl.removeColor = function (entity) {
        return _data.removeColor(entity)
    }

    gsl.isColored = function (entity) {
        return _data.isColored(entity)
    }

    gsl.resetColors = function () {
        _data.resetColors()
    }


    //////////////////////////////////////////////////////////////////////////////
    // Getters
    //////////////////////////////////////////////////////////////////////////////
    gsl.isEntitySelected = function (entity) {
        return _data.isEntitySelected(entity)
    }

    gsl.isEntityFiltered = function (entity) {
        return _data.filteredEntities().includes(entity.id)
    }


    return gsl
}