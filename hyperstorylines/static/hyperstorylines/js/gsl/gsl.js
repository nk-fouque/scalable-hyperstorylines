import data from '../hsl/data/manager.js'
import chart from './vis/chart.js'
import uiSelectors from '../hsl/ui/selectors.js'
import entityInteractions from '../hsl/interactions/entity.js'
import backgroundInteractions from '../hsl/interactions/background.js'
import scenesInteractions from '../hsl/interactions/scenes.js'
import * as style from '../hsl/vis/style/stories.js'
import xAxis from './vis/axis-x.js'
import scrollbars from './vis/scrollbars.js'
import {
    loading,
    ready,
    getDatasetsAvailableURL,
    narrativeLink,
    cleanName,
    removeSpecialCharacters,
    getDataURL, getScenesURL, getNestedScenesURL
} from "../hsl/hsl-utils.js";
import {getChartDimensions} from "../hsl/vis/style/layout.js";
import sidebar from "../hsl/ui/sidebar.js";
import barchart from "../hsl/vis/barchart.js";


export default function hsl() {
    var _data
    var _uiSelectors
    var _charts
    var _entityInteractions
    var _backgroundInteractions
    var _scenesInteractions
    var _barchart
    var _sidebar
    var _scrollbars
    var _xAxis
    var _commonNarrative
    var _projection
    var _centroids = {}
    // PAPER CONF
    //var _rotation = 30
    var _rotation = 0
    var _mapSize = parseInt(window.screen.width * 0.33) // 850


    //////////////////////////////////////////////////////////////////////////////
    // INITIALIZE
    //////////////////////////////////////////////////////////////////////////////
    var hsl = {}
    hsl.init = function () {
        // SETUP INTERNAL VARIABLES
        _sidebar = sidebar().hsl(hsl)
        _barchart = barchart().hsl(hsl)
        _backgroundInteractions = backgroundInteractions().hsl(hsl)
        _entityInteractions = entityInteractions().hsl(hsl)
        _scenesInteractions = scenesInteractions().hsl(hsl)
        hsl.addSidebarListener()
        hsl.addSearchByTermListeners()
        hsl.addColorListener()
        _uiSelectors = uiSelectors().hsl(hsl)
        const url = getDatasetsAvailableURL()
        loading()
        d3.json(url).then(function (data) {
            hsl.changeDataset(data.datasets[0])
            ready()
        })
        d3
            .select('body')
            .append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
        return hsl
    }

    hsl.show = function () {
        _charts = {}
        hsl.createContainers()
        _scrollbars = scrollbars().createContainers()
        _uiSelectors = uiSelectors()
            .hsl(hsl)
            .dimensions(_data.dimensions())
            .aggregations(_data.aggregations())
            .addHelp()
        hsl.updateNarrative()
        return hsl
    }

    hsl.data = function (name, dimensions) {
        _data = data().init(name, dimensions)
        return hsl
    }

    hsl.createContainers = function () {
        const main = d3.select('.hsl-container')
        const selectors = main
            .append('div')
            .attr('class', 'hsl-selectors')
            .attr('id', 'dimension-select')
        const dims = ['x', 'y', 'z']
        dims.forEach((d) => {
            selectors.append('div').attr('class', 'hsl-' + d + 'selector')
        })
        // const extraSelectors = selectors
        //     .append('div')
        //     .attr('class', 'hsl-extraselector')
        // extraSelectors
        //     .append('button')
        //     .attr('id', 'help')
        //     .attr('class', 'btn btn-secondary helpContent_open')
        //     .html('Help')

        main
            .append('div')
            .attr('class', 'hsl-map')
            .append('svg')
            .attr('width', 1500)
            .attr('height', 1225)

        main
            .append('div')
            .attr('class', 'hsl-legend-x-main')

        main
            .append('div')
            .attr('class', 'hsl-storylines')
        main
            .append('div')
            .attr('class', 'hsl-horizontal-scroll-main')

        main
            .append('div')
            .attr('class', 'hsl-vertical-scroll-main')
    }

    hsl.addSidebarListener = function () {
        d3.selectAll('.sidebar-btn')
            .on('click', function () {
                _sidebar.toggle()
            })
    }

    hsl.createAllConatinersperLocation = function (locations, scenes, nodes) {
        scenes.forEach(e => {
            e.characters = []
            e.charactersIds.forEach(c_id => {
                if (nodes[c_id] != undefined)
                    e.characters.push(nodes[c_id])
            })
        })
        const dummyChart = chart()
        const chartDimensions = dummyChart.getDimensions(scenes.length)
        _commonNarrative = _data.createNarrative(scenes, chartDimensions[0], chartDimensions[1])
        var last = ''
        const locsDict = {}
        for (let nId in locations) {
            locsDict[nId] = _centroids[nodes[nId].name]
        }
        // Create items array
        var items = Object.keys(locsDict).map(function (key) {
            return [key, locsDict[key], locsDict[key][1]];
        });

        // Sort the array based on the second element
        items = items.sort(function (first, second) {
            return first[2] - second[2];
        });

        for (let index in items) {
            const nId = items[index][0]
            if (locations[nId].length > 0) {
                const subsetScenes = []
                const scenesIds = locations[nId]
                scenes.forEach(e => {
                    if (scenesIds.indexOf(e.id) >= 0) {
                        subsetScenes.push(e)
                    }
                })
                subsetScenes.forEach(e => {
                    e.characters = []
                    e.charactersIds.forEach(c_id => {
                        if (nodes[c_id] != undefined)
                            e.characters.push(nodes[c_id])
                    })
                })
                hsl.createContainerPerLocation(nId, subsetScenes, nodes[nId].name, _commonNarrative, chartDimensions, nodes[nId])
            }
            last = nId
        }
        // COMPUTE NO LOCATIONS
        const subsetScenes = []
        scenes.forEach(e => {
            if (e.edge.node_types_ids.locations.length == 0) {
                subsetScenes.push(e)
            }
        })
        subsetScenes.forEach(e => {
            e.characters = []
            e.charactersIds.forEach(c_id => {
                if (nodes[c_id] != undefined)
                    e.characters.push(nodes[c_id])
            })
        })
        hsl.createContainerPerLocation('no-locations', subsetScenes, 'no-locations', _commonNarrative, chartDimensions)

        _charts[last].updateSelected(_data, _uiSelectors.getAllSelections())
        _xAxis = xAxis()
            .createContainers()
            .updateSize(chartDimensions[0])
            .draw(_commonNarrative, chartDimensions[1], _entityInteractions, _backgroundInteractions)
        _scrollbars.updateSize(chartDimensions[0], chartDimensions[1])
        _scrollbars.chart(_charts)
        _scrollbars.reset()
    }

    hsl.createContainerPerLocation = function (locationId, newScenes, name, commonNarrative, chartDimensions, character) {
        if (newScenes.length == 0) return
        const divId = 'storyline-' + cleanName(name, ' ', '_')
        const main = d3.select('.hsl-container').select('.hsl-storylines')
        const locationStoryDiv = main.append('div')

        const locationStory = locationStoryDiv.attr('id', divId).attr('class', 'hsl-storylines-container')
        const legendX = locationStory
            .append('div')
            .attr('class', 'hsl-legend-x hsl-legend-x-' + locationId)

        legendX.html(name)
        locationStory.append('div').attr('class', 'hsl-legend-y')
        locationStory.append('div').attr('class', 'hsl-scene')
        if (locationId != 'no-locations') {
            locationStory
                .append('div')
                .attr('class', 'hsl-legend-x-extra')
            legendX
                .on('click', d => _entityInteractions.click(event, character, 'yDimName', locationId))
                .on('mouseover', (event, d) => _entityInteractions.mouseOver(event, name))
                .on('mouseout', d => _entityInteractions.mouseOut())
        } else {
            locationStory
                .append('div')
                .attr('class', 'hsl-legend-x-extra-no-locations')
        }
        if (locationId in _charts) return
        _charts[locationId] = chart(character, newScenes)
        _charts[locationId].createContainers(divId)
        const nScenes = newScenes.length
        const chartDimensionsNew = _charts[locationId].getDimensions(nScenes)
        _charts[locationId].size(chartDimensions[0], chartDimensions[1])
        const newNarrative = _data.createNarrative(newScenes, chartDimensions[0], chartDimensionsNew[1])
        newNarrative.scenes().forEach(s => {
            const commonScene = commonNarrative.getScene(s.id)
            s.x = commonScene.x
        })
        _charts[locationId].updateSizeNarrative(commonNarrative)
        _charts[locationId].draw(
            newNarrative,
            _entityInteractions,
            _backgroundInteractions,
            _scenesInteractions,
        )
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
            .on('click', (d) => hsl.removeSearchKeyword(text, type))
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
        // d3.select('#hsl-scene-svg').attr('visibility', 'hidden')
        // if (_data.narrative().scenes().length === 0) {
        //     _chart.drawNoData(_backgroundInteractions)
        // } else {
        //     _chart.draw(
        //         _data.narrative(),
        //         _entityInteractions,
        //         _backgroundInteractions,
        //         _scenesInteractions,
        //         _data.geometry()
        //     )
        // }
        _barchart.draw(
            _data.entitiesDictionary(),
            _backgroundInteractions,
            _entityInteractions,
        )
        hsl.updateAfterFilterAndSearch()
        hsl.updateSelected()
        _chart.resetScrollbars()
        d3.select('#hsl-scene-svg').attr('visibility', 'visible')
        // TODO: when reopen scenes open those articles too
        hsl.removeArticles()
        hsl.expandAllScenes()
        return hsl
    }

    hsl.reset = function () {
        d3.select('.hsl-container').remove()
        d3.select('.vis-container').append('div').attr('class', 'hsl-container')
        _uiSelectors.reset()
        return hsl
    }

    hsl.drawSummary = function () {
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
    hsl.updateNarrative = function () {
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections,
            datasetName,
            _data.filteredEntities(),
            _data.searchedTermsForEntities(),
            _data.searchedTermsForRelationships())
        loading()
        d3.json(url)
            .then(function (fdata) {
                _data.geometry(_uiSelectors.projectDimensionsGeometry(fdata.geometry))
                const entitiesDict = hsl.constructScenes(fdata)
                _data.updateEntitiesDict(entitiesDict)
                const termsStats = _data.getStats(fdata)
                hsl.updateFilterAndSearchBoxes(termsStats)
                const newScenes = fdata.scenes
                const nScenes = newScenes.length
                const chartDimensions = getChartDimensions(nScenes, _uiSelectors.getSceneMode())
                // _chart.size(chartDimensions[0], chartDimensions[1])
                _data.updateNarrative(newScenes, chartDimensions[0], chartDimensions[1], _uiSelectors.getSceneMode())
                // _chart.updateSizeNarrative(_data.narrative())
                _data.colorAggregation(fdata)
                const locations = hsl.constructScenesLegacy(fdata)
                hsl.drawMap(fdata.geometry.locations.content)
                hsl.createAllConatinersperLocation(locations, fdata.scenes, fdata.nodes_dict)
                hsl.drawMapLines(fdata.geometry.locations.content)
                $(".hsl-storylines").scroll(function () {
                    hsl.drawMapLines(fdata.geometry.locations.content)
                });

                // hsl.draw()
                ready()
            })
    }

    hsl.update = function (narrative) {
        const animationDuration = 1000
        return _chart.update(narrative, animationDuration)
    }

    hsl.constructScenesLegacy = function (data) {
        const locations = {}
        const locationsNames = {}
        const nodes = data.nodes_dict
        for (let nId in nodes) {
            if (nodes[nId].type == 'locations') {
                locations[nId] = []
                locationsNames[nodes[nId].name] = nodes[nId]
            }
        }
        data.scenes.forEach(e => {
            e.allRelatedEntities.forEach(nId => {
                if (nId in locations && locations[nId].indexOf(e.id) < 0) {
                    locations[nId].push(e.id)
                }
            })
        })
        console.log(data)
        // data.geometry.locations.content.features.forEach(f => {
        //     if (f.properties.name in locationsNames) {
        //         f.properties.node = locationsNames[f.properties.name]
        //     } else {
        //         const firstKey = Object.keys(nodes)[0]
        //         const extraNode = JSON.parse(JSON.stringify(nodes[firstKey]))
        //         extraNode.id = f.properties.name
        //         extraNode.name = f.properties.name
        //         extraNode.type = 'locations'
        //         extraNode.isFakeLocation = true
        //         extraNode.related_edges = []
        //         for (let dim in extraNode.related_nodes)
        //             extraNode.related_nodes[dim] = []
        //         f.properties.node = extraNode
        //     }
        // })
        return locations
    }

    hsl.constructScenes = function (data) {
        return _data.constructScenes(data, _uiSelectors.getSceneMode(), _uiSelectors.getSceneGeometry())
    }

    hsl.updateFilterAndSearchBoxes = function (termsStats) {
        hsl.addAllSearchedEntitiesTermBoxes(termsStats['entities'])
        hsl.addAllSearchedRelationshipsTermBoxes(termsStats['relationships'])
        hsl.addAllFilteredEntitiesBoxes()
    }

    hsl.animatedTransition = function () {
        d3.selectAll('#hsl-main').attr('transform', 'translate(-195, 25)')
        d3.select('#hsl-legend-y-svg')
            .selectAll('#hsl-legend-y-g')
            .attr('transform', 'translate(0, 25)')
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections,
            datasetName,
            _data.filteredEntities(),
            _data.searchedTermsForEntities(),
            _data.searchedTermsForRelationships())
        d3.json(url)
            .then(function (fdata) {
                _data.geometry(_uiSelectors.projectDimensionsGeometry(fdata.geometry))
                const entitiesDict = hsl.constructScenes(fdata)
                _data.updateEntitiesDict(entitiesDict)
                const termsStats = _data.getStats(fdata)
                hsl.updateFilterAndSearchBoxes(termsStats)
                const newScenes = fdata.scenes
                const nScenes = newScenes.length
                const chartDimensions = getChartDimensions(nScenes, _uiSelectors.getSceneMode())
                _chart.size(chartDimensions[0], chartDimensions[1])
                _data.colorAggregation(fdata)
                const oldNarrative = _data.narrative()
                const newNarrative = _data.updateNarrative(newScenes, _chart.width, _chart.height, _uiSelectors.getSceneMode())
                _chart.transitionFilter(_data.visibleEntities())
                setTimeout(function () {
                    if (oldNarrative.scenes().length === 0) {
                        _chart.updateSizeNarrative(newNarrative)
                        hsl.draw()
                    } else {
                        oldNarrative.translateAll(newNarrative)
                        Promise.all(hsl.update(oldNarrative)).then(() => {
                            _chart.updateSizeNarrative(newNarrative)
                            hsl.draw()
                        })
                    }
                }, 200)
            })
    }

    hsl.drawMap = function (map) {
        _projection = d3.geoMercator()
            .rotate([0, 0, _rotation])
            // PAPER CONF
            //.fitExtent([[250, 40], [_mapSize+250, _mapSize-160]], map);
            .fitExtent([[10, 100], [_mapSize - 10, _mapSize]], map);
        const path = d3.geoPath().projection(_projection)
        map.features.forEach(f => {
            if (f.properties.hierarchical_level == 'parent') return
            const c = path.centroid(f)
            _centroids[f.properties.name] = c
            if (f.properties.name == "United States")
                _centroids[f.properties.name] = _projection([-101.68, 41.08])
            if (f.properties.name == "Argentina")
                _centroids[f.properties.name] = _projection([-65.62, -36.25])
        })

        d3
            .select('.hsl-map')
            .select('svg')
            .on('click', (event, d) => _backgroundInteractions.click(event))

        d3
            .select('.hsl-map')
            .select('svg')
            .append('g')
            .attr('id', 'map-locations')
            .selectAll('path')
            .data(() => map.features.filter(f => f.properties.hierarchical_level == 'child'))
            .enter()
            .append('path')
            .attr('class', 'path-map-location')
            .attr('d', path)
            .style('stroke', d => {
                if (d.properties.highlighted) return 'red'
                return '#252525'
            })
            .style('stroke-width', d => {
                if (d.properties.highlighted) return '3'
                else return 1
            })
            .style('stroke-dasharray', 2)
            .style('fill', d => {
                return '#d9d9d9'
            })
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(event, d.properties.name))
            .on('mouseout', d => _entityInteractions.mouseOut())
            .on('click', function (event, d) {
                _entityInteractions.click(event, 'map', d.properties.node)
                d3.select(this).raise()
            })
        d3
            .select('.hsl-map')
            .select('svg')
            .append('g')
            .attr('class', 'map-features-parent')
            .selectAll('.path')
            .data(() => map.features.filter(f => f.properties.hierarchical_level == 'parent'))
            .enter()
            .append('path')
            .attr('d', path)
            .style('stroke', d => d.properties.color)
            .style('stroke', '#000')
            .style('stroke-width', '2px')
            .style('fill', 'none')
            .style('fill-opacity', 0)
            .style('stroke-opacity', 1)
            .style('pointer-events', 'none')

        d3
            .select('.hsl-map')
            .select('svg')
            .selectAll('circle')
            .data(() => {
                const newData = []
                map.features.forEach(f => {
                    if (f.properties.node.isFakeLocation) return
                    const tmp = {}
                    tmp.coords = _centroids[f.properties.node.name]
                    tmp.name = f.properties.name
                    tmp.character = f.properties.node
                    newData.push(tmp)
                })
                return newData
            })
            .enter()
            .append('circle')
            .attr('r', 3)
            .attr('class', 'appearance')
            .attr('cx', d => d.coords[0])
            .attr('cy', d => d.coords[1])
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(event, d.name))
            .on('mouseout', d => _entityInteractions.mouseOut())
            .on('click', (event, d) => _entityInteractions.click(event, d.character, 'map'))

    }
    hsl.drawMapLines = function (map) {
        const isSelectionActive = _data.isSelectionActive()
        const selections = _uiSelectors.getAllSelections()
        d3.selectAll('.link-map').remove()
        var domainV = 0
        d3
            .select('.hsl-map')
            .select('svg')
            .selectAll('.link-map')
            .data(() => {
                const newData = []
                map.features.forEach(f => {
                    if (f.properties.node.isFakeLocation) return
                    const div = d3.select('#storyline-' + cleanName(f.properties.name, ' ', '_')).node()
                    if (div === null) return
                    const bbox = div.getBoundingClientRect()
                    const coords = _centroids[f.properties.node.name]
                    const point = []
                    point[0] = [coords[0], coords[1]] // source
                    point[1] = [bbox.x + 10, bbox.y - 100] // target
                    const tmp = {}
                    tmp.point = point
                    tmp.name = f.properties.name
                    tmp.node = f.properties.node
                    newData.push(tmp)
                    domainV += bbox.height
                })
                return newData
            })
            .enter()
            .append('path')
            .attr('class', 'link-map')
            .attr('d', d => narrativeLink(d.point))
            .style('fill', 'none')
            .style('stroke', (d) => {
                if (d.node.highlighted) return 'red'
                const isSelected = _data.isEntitySelected(d.node, selections)
                const lineC = style.getLineColor(isSelected, false)
                if (isSelected) {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', '5px solid ' + lineC)
                } else {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', 'none')
                }
                return lineC
            })
            .style('opacity', (d) => {
                if (d.node.highlighted) return 1
                const isSelected = _data.isEntitySelected(d.node, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-width', '3px')

            .style('cursor', 'pointer')
            .style('pointer-events', 'visibleStroke')
            .on('mouseover', (event, d) => _entityInteractions.mouseOver(event, d.name))
            .on('mouseout', d => _entityInteractions.mouseOut())
            .on('click', (event, d) => _entityInteractions.click(event, d.node, 'map'))


        _scrollbars.updateSize(_scrollbars.horizontalDomain(), domainV)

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

    hsl.changeOrder = function () {
        hsl.updateNarrative()
    }

    hsl.changeSceneMode = function () {
        hsl.updateNarrative()
    }

    hsl.changeViewMode = function () {
        hsl.updateNarrative()
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SELECTION
    //////////////////////////////////////////////////////////////////////////////
    hsl.select = function (entity) {
        _data.toggleSelection(entity)
        if (entity.type == 'locations' && _data.isEntitySelected(entity)) {
            const div = d3
                .select('#storyline-' + cleanName(entity.name))
            if (!div.empty()) {
                _scrollbars.scrollIntoView(div.node())
            }
        }
        hsl.updateSelected()
    }

    hsl.updateSelected = function () {
        const isSelectionActive = _data.isSelectionActive()
        const selections = _uiSelectors.getAllSelections()
        for (let locId in _charts) {
            _charts[locId].updateSelected(_data, selections)
        }
        _xAxis.updateSelected(_data, selections)
        _scrollbars.updateSelected(_data, selections, _commonNarrative.scenes())

        d3
            .select('.hsl-map')
            .select('svg')
            .selectAll('.path-map-location')
            .style('stroke', (d) => {
                if (d.properties.highlighted) return 'red'
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                return style.getSceneCircleFillColor(isSelected)
            })
            .style('fill-opacity', (d) => {
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-opacity', d => {
                if (d.properties.highlighted) return 'red'
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
            .style('stroke-width', (d) => {
                if (d.properties.highlighted) return '3'
                const isSelected = _data.isEntitySelected(d.properties.node, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.properties.node,
                    selections,
                )
                if (isSelectionActive && isSelected) return '3'
                return '1'
            })

        d3
            .select('.hsl-map')
            .select('svg')
            .selectAll('.link-map')
            .style('stroke', (d) => {
                if (d.node.highlighted) return 'red'
                const isSelected = _data.isEntitySelected(d.node, selections)
                const lineC = style.getLineColor(isSelected, false)
                if (isSelected) {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', '5px solid ' + lineC)
                } else {
                    d3
                        .select('#storyline-' + cleanName(d.node.name))
                        .select('.hsl-legend-y')
                        .style('border-left', 'none')
                }
                return lineC
            })
            .style('opacity', (d) => {
                if (d.node.highlighted) return 1
                const isSelected = _data.isEntitySelected(d.node, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.node,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
        d3
            .select('.hsl-map')
            .select('svg')
            .selectAll('.appearance')
            .style('fill', (d) => {
                if (d.characterhighlighted) return 'red'
                const isSelected = _data.isEntitySelected(d.character, selections)
                return style.getSceneCircleFillColor(isSelected, false)
            })
            .style('opacity', (d) => {
                if (d.character.highlighted) return 1
                const isSelected = _data.isEntitySelected(d.character, selections)
                const isRelatedSelected = _data.isEntityRelatedSelected(
                    d.character,
                    selections,
                )
                return style.getOpacity(
                    isSelectionActive,
                    isSelected,
                    isRelatedSelected,
                )
            })
    }

    hsl.resetSelected = function () {
        _data.resetSelected()
        hsl.updateSelected()
    }

    //////////////////////////////////////////////////////////////////////////////
    // SEARCH AND FILTER COMMON
    //////////////////////////////////////////////////////////////////////////////
    hsl.addSearchedTermBox = function (text, entityId, stats, type) {
        const clean_text = removeSpecialCharacters(text)
        // Don't add a new box if there is already one
        var box = d3.select('#searchbyTermContainer').select('#search-kw-' + clean_text + '_' + type)
        if (box.empty()) {
            box = d3
                .select('#searchByTermContainer')
                .append('div')
                .attr('id', 'search-kw-' + clean_text + '_' + type)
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
                .attr('id', 'search-kw-x-' + clean_text)
                .on('click', () => hsl.removeSearchedTerm(text, entityId, type))
                .on('mouseover', () => {
                    d3.select('#search-kw-x-' + clean_text).style(
                        'text-decoration',
                        'underline',
                    )
                })
                .on('mouseout', () => {
                    d3.select('#search-kw-x-' + clean_text).style(
                        'text-decoration',
                        'none',
                    )
                })
                .style('color', '#fff')
                .html('x')
            box
                .append('div')
                .attr('class', 'search-stats')
                .style('display', 'inline-block')
        }
        var statsString = ''
        for (let type in stats) {
            statsString += ', ' + stats[type] + ' ' + type
        }
        if (statsString === '') {
            statsString = '  0 results'
        }
        box
            .select('.search-stats')
            .html(text + ' (' + statsString.substring(2) + ')')
    }

    hsl.updateAfterFilterAndSearch = function () {
        _chart.updateAfterFilterAndSearch(_data.filteredAndSearchedEntities(), _data.termEntities())
        _barchart.updateAfterFilterAndSearch(_data.filteredAndSearchedEntities())
    }

    hsl.resetFilterAndSearch = function () {
        _data.resetFilterAndSearch()
        d3.select('#searchByTermContainer').selectAll('*').remove()
    }
    //////////////////////////////////////////////////////////////////////////////
    // SEARCH BY TERMS
    //////////////////////////////////////////////////////////////////////////////
    hsl.addSearchByTermListeners = function () {
        document
            .getElementById('searchEntityButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                hsl.searchEntitiesByTerm(text)
            })
        document
            .getElementById('searchByTermButton')
            .addEventListener('click', function () {
                const text = d3.select('#searchInput').node().value
                hsl.searchRelationshipsByTerm(text)
            })
        d3.selectAll('#clearAllSearchsButton').on('click', () => {
            const text = d3.select('#searchInput').node().value
            hsl.resetFilterAndSearch()
            hsl.updateAfterFilterAndSearch()
            hsl.animatedTransition()
        })
    }

    hsl.addAllSearchedRelationshipsTermBoxes = function (terms_stats) {
        for (let term in terms_stats) {
            const aStat = terms_stats[term]
            aStat['relationships'] = aStat['visible_relationships'] + '/' + aStat['all_relationships']
            delete aStat['visible_relationships']
            delete aStat['all_relationships']
            hsl.addSearchedTermBox(term, undefined, aStat, 'term_relationship')
        }
    }

    hsl.addAllSearchedEntitiesTermBoxes = function (terms_stats) {
        for (let term in terms_stats) {
            const aStat = terms_stats[term]
            aStat['relationships'] = aStat['visible_relationships'] + '/' + aStat['all_relationships']
            delete aStat['visible_relationships']
            delete aStat['all_relationships']
            hsl.addSearchedTermBox(term, undefined, aStat, 'term_entity')
        }
    }

    hsl.addAllFilteredEntitiesBoxes = function () {
        const filteredEntities = _data.filteredEntities()
        filteredEntities.forEach(eId => {
            const entity = _data.getOriginalEntity(eId)
            const stats = {}
            stats[entity.type] = 1
            stats['relationships'] = _data.getNumberOfRelationships(entity) + '/' + _data.getNumberOfAllRelationships(entity)
            hsl.addSearchedTermBox(entity.name, entity.id, stats, 'entity')
        })
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO FILTERING
    //////////////////////////////////////////////////////////////////////////////
    hsl.filter = function (entity, reset) {
        if (entity === undefined) {
            if (_data.isFilterActive()) {
                hsl.resetFilterAndSearch()
            } else {
                return
            }
        } else {
            if (reset) {
                hsl.resetFilterAndSearch()
            }
            hsl.filterByEntity(entity)
        }
        hsl.animatedTransition()
    }

    hsl.filterByEntity = function (entity) {
        _data.filterByEntity(entity)
        const stats = {}
        stats[entity.type] = 1
        stats['relationships'] = _data.getNumberOfRelationships(entity)
        if (hsl.isEntityFiltered(entity)) {
            hsl.addSearchedTermBox(entity.name, entity.id, stats, 'entity')
        } else {
            hsl.removeSearchedTerm(entity.name, entity.id, 'entity')
        }
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SEARCH
    //////////////////////////////////////////////////////////////////////////////
    // SEARCH ENTITY BY TERM
    hsl.searchEntitiesByTerm = function (text) {
        _data.searchEntitiesByTerm(text)
        hsl.cleanSearchInput()
        hsl.animatedTransition()
    }

    // SEARCH BY KEYWORDS
    hsl.searchRelationshipsByTerm = function (text) {
        _data.searchRelationshipsByTerm(text)
        hsl.cleanSearchInput()
        hsl.animatedTransition()
    }

    hsl.cleanSearchInput = function () {
        document.getElementById('searchInput').value = ''
    }

    // SEARCH HISTORY
    hsl.removeSearchedTerm = function (text, entityId, type) {
        const text_no_spaces = removeSpecialCharacters(text)
        if (type === 'term_relationship') {
            _data.removeTermForRelationships(text)
        } else if (type === 'term_entity') {
            _data.removeTermForEntities(text)
        } else if (type === 'entity') {
            _data.removeFilteredEntity(entityId)
        } else {
            // THERE IS AN ERROR IF THERE IS SOMETHING ELSE
        }
        d3.select('#search-kw-' + text_no_spaces + '_' + type).remove()
        hsl.animatedTransition()
    }

    hsl.clearAllSearchs = function () {
        _data.resetFilterAndSearch()
        d3.select('#searchByTermContainer').selectAll('*').remove()
        hsl.animatedTransition()
    }

    //////////////////////////////////////////////////////////////////////////////
    // NESTED SCENES
    //////////////////////////////////////////////////////////////////////////////
    hsl.expandScene = function (scene, callback = false) {
        const animationDuration = 500
        const selections = _uiSelectors.getAllSelections()
        var shiftDirection = 1
        var promises = []
        if (scene.isOpen) {
            const datasetName = _data.datasetName()
            const url = getNestedScenesURL(scene,
                selections,
                datasetName,
                _data.filteredEntities(),
                _data.searchedTermsForEntities(),
                _data.searchedTermsForRelationships())
            d3.json(url)
                .then(function (data) {
                    hsl.constructScenes(data)
                    const nestedScenes = data.scenes
                    scene.nestedScenes = nestedScenes
                    const isXDimAggr = _data.isXDimAggregated(selections.dim.x, selections.aggr.x)
                    scene.locations.forEach(l => {
                        _charts[l.id].expandScene(
                            scene,
                            animationDuration,
                            nestedScenes,
                            _entityInteractions,
                            _data.narrative(),
                            isXDimAggr
                        )
                        promises = promises.concat(updateAfterExpandScene(scene, shiftDirection, animationDuration,))
                    })
                    Promise.all(promises).then(() => {
                        hsl.updateSelected()
                        hsl.updateAfterFilterAndSearch()
                        // _chart.axes().yAxis().updateScroll(_data.narrative())
                    })
                    hsl.addArticles(scene)
                    // I really don't like this:
                    if (callback) {
                        callback()
                    }
                })
        } else {
            scene.nestedScenes = undefined
            shiftDirection = -1
            promises = updateAfterExpandScene(
                scene,
                shiftDirection,
                animationDuration,
            )
            scene.locations.forEach(l => {
                _charts[l.id].collapseScene(
                    scene,
                    animationDuration,
                    _data.narrative(),
                    selections,
                )
            })
            hsl.removeArticles(scene)
            Promise.all(promises).then(() => {
                hsl.updateSelected()
                hsl.updateAfterFilterAndSearch()
                // _chart.axes().yAxis().updateScroll()
            })
        }
    }

    hsl.expandGlyph = function (scene) {
        const selections = _uiSelectors.getAllSelections()
        if (scene.isOpen) {
            const datasetName = _data.datasetName()
            const url = getNestedScenesURL(scene,
                selections,
                datasetName,
                _data.filteredEntities(),
                _data.searchedTermsForEntities(),
                _data.searchedTermsForRelationships())
            d3.json(url)
                .then(function (data) {
                    scene.nestedScenes = data.scenes
                    hsl.addArticles(scene)
                })
        } else {
            scene.nestedScenes = undefined
            hsl.removeArticles(scene)
        }
    }

    function updateAfterExpandScene(scene, shiftDirection, animationDuration) {
        const shift = _chart.getShiftValuesExpandedScene(scene, shiftDirection)
        _data.narrative().unfoldOriginLayout(scene, shift[0], shift[1])
        const promises = _chart.updateShift(
            _data.narrative(),
            animationDuration,
            shift[0],
            shift[1],
        )
        return promises
    }

    hsl.expandAllScenes = function () {
        hsl.expandSceneRecursive(0, 0)
    }

    hsl.expandSceneRecursive = function (edge_index, scene_index) {
        const narrative = _data.narrative()
        const activeEdges = _chart.getAllExpandedScenes()
        const selections = _uiSelectors.getAllSelections()
        const aggregators = _data.getAllAggregators()
        // This is the one in charge of drawing
        // TODO: maybe move somewhere else
        if (activeEdges.length === 0 || edge_index >= activeEdges.length) {
            d3.select('#hsl-scene-svg').attr('visibility', 'visible')
            hsl.updateSelected()
            hsl.updateAfterFilterAndSearch()
            updateExtraLinks(narrative, 0)
            setTimeout(() => {
                _chart.axes().yAxis().updateScroll()
            }, 100);
            return
        }
        const edgeId = activeEdges[edge_index]
        const scenes = narrative.getSceneByOriginalEdgeId(edgeId)
        // CONTINUE WITH THE NEXT EDGE
        if (scene_index >= scenes.length) {
            return hsl.expandSceneRecursive(edge_index + 1, 0)
        }

        // IF NOT CONTINUE WITH THE NEXT SCENE OF THE SAME EDGE
        const scene = scenes[scene_index]

        // IF THAT SCENE IS ALREADY OPEN< TRY WITH THE NEXT SCENE
        if (scene.isOpen) {
            return hsl.expandSceneRecursive(edge_index, scene_index + 1)
        }
        scene.isOpen = true
        const callback = () => {
            hsl.expandSceneRecursive(edge_index, scene_index + 1)
        }
        hsl.expandScene(scene, callback)
    }

    hsl.reorderExpandedScenes = function () {
        const selections = _uiSelectors.getAllSelections()
        _chart.reorderExpandedScenes(_data, selections)
    }

    //////////////////////////////////////////////////////////////////////////////
    // ADD ARTICLES TEXT
    //////////////////////////////////////////////////////////////////////////////
    hsl.toggleArticle = function (scene) {
        if (scene.isOpen) {
            hsl.addArticles(scene)
        } else {
            hsl.removeArticles(scene)
        }
    }

    hsl.addArticles = function (scene) {
        const dims = _uiSelectors.getActiveDimensions()
        addArticles(_data, scene, dims.y)
    }

    hsl.removeArticles = function (scene) {
        removeArticles(scene)
    }

    //////////////////////////////////////////////////////////////////////////////
    // DATASET SELECTOR
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeDataset = function (name) {
        const url = getDataURL(name)
        d3.json(url).then((data) => {
            hsl.data(name, data).reset().show()
            d3.select('#dataset-selector-label').node().innerHTML = name
        })
    }


    //////////////////////////////////////////////////////////////////////////////
    // COLORS
    //////////////////////////////////////////////////////////////////////////////
    hsl.addColorListener = function () {
        d3.selectAll('#clearAllColorsButton').on('click', () => {
            hsl.resetColors()
            hsl.updateSelected()
        })
    }

    hsl.addColor = function (entity, color) {
        return _data.addColor(entity, color)
    }

    hsl.removeColor = function (entity) {
        return _data.removeColor(entity)
    }

    hsl.isColored = function (entity) {
        return _data.isColored(entity)
    }

    hsl.resetColors = function () {
        _data.resetColors()
    }


    //////////////////////////////////////////////////////////////////////////////
    // Getters
    //////////////////////////////////////////////////////////////////////////////
    hsl.isEntitySelected = function (entity) {
        return _data.isEntitySelected(entity)
    }

    hsl.isEntityFiltered = function (entity) {
        return _data.filteredEntities().includes(entity.id)
    }

    return hsl
}
