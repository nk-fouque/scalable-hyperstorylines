import data from './data/manager.js'
import chart from './vis/storylines/chart.js'
import uiSelectors from './ui/selectors.js'
import {addArticles, removeArticles} from './hsl-articles.js'
import {
    getScenesURL,
    getNestedScenesURL,
    removeSpecialCharacters,
    getDimensionsURL, getDimensionsForAggrURL,
    getDatasetsAvailableURL,
    loading,
    ready, getBarchartDataURL, loadingSummary, readySummary, validCssSelector
} from './hsl-utils.js'
// HERE
import entityInteractions from './interactions/entity.js'
import backgroundInteractions from './interactions/background.js'
import scenesInteractions from './interactions/scenes.js'
import {updateExtraLinks} from './vis/storylines/nestedlines.js'
import {getChartDimensions} from "./vis/style/layout.js";
import sidebar from "./ui/sidebar.js";
import splitView from "./vis/interface/split-view.js";
import aggregatorFactory from "./aggregators/factory.js";


// TODO: this is horrible
//import scenes from './vis/scenes.js'

export default function hsl() {
    var _data
    var _uiSelectors
    var _view
    var _entityInteractions
    var _backgroundInteractions
    var _scenesInteractions
    var _sidebar

    //////////////////////////////////////////////////////////////////////////////
    // INITIALIZE
    //////////////////////////////////////////////////////////////////////////////
    var hsl = {}
    hsl.init = function () {
        // SETUP INTERNAL VARIABLES
        _sidebar = sidebar().hsl(hsl)
        _backgroundInteractions = backgroundInteractions().hsl(hsl)
        _entityInteractions = entityInteractions().hsl(hsl)
        _scenesInteractions = scenesInteractions().hsl(hsl)
        hsl.addSidebarListener()
        hsl.addSearchByTermListeners()
        hsl.addSelectClearListeners()
        hsl.addColorListener()
        _uiSelectors = uiSelectors().hsl(hsl)
        _view = splitView()
        const url = getDatasetsAvailableURL()
        loading()
        d3.json(url).then(function (data) {
            hsl.changeDataset(data.datasets[0])
            ready()
        })
        return hsl
    }

    hsl.show = function () {
        _view.setView(_data, _uiSelectors)
        hsl.createContainers()
        _uiSelectors = uiSelectors()
            .hsl(hsl)
            .dimensions(_data.dimensions())
            .aggregations(_data.aggregations())
            .colors(_data.aggregations()).updateColors()
            .addHelp()
        _view.dataAndSelectors(_data, _uiSelectors)
        _view.dimensions(_uiSelectors.getAllDimensions())
        _sidebar.dimensions(_uiSelectors)
        hsl.updateNarrative()
        return hsl
    }

    hsl.data = function (name, dimensions, aggregations) {
        _data = data().init(name, dimensions, aggregations)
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
        const extraSelectors = selectors
            .append('div')
            .attr('class', 'hsl-extraselector')
        extraSelectors
            .append('button')
            .attr('id', 'help')
            .attr('class', 'btn btn-secondary helpContent_open')
            .html('Help')
        main.append('div').attr('class', 'hsl-split-main')
        _view.createContainers()
        // d3.select('#hsl-main').select('#hsl-legend-y-g').raise()
    }

    hsl.addSidebarListener = function () {
        d3.selectAll('.sidebar-btn')
            .on('click', function () {
                _sidebar.toggle()
            })
    }

    //////////////////////////////////////////////////////////////////////////////
    // DRAWING AND CLEAN
    //////////////////////////////////////////////////////////////////////////////
    hsl.draw = function () {
        d3.selectAll('#hsl-scene-svg').attr('visibility', 'hidden')
        if (_data.narrative().scenes().length === 0) {
            _view.drawNoData(_backgroundInteractions)
        } else {
            _view.draw(
                _data.narrative(),
                _entityInteractions,
                _backgroundInteractions,
                _scenesInteractions,
                _uiSelectors.getActiveDisplays()
            )
        }
        hsl.updateAfterFilterAndSearch()
        hsl.drawSummary()
        hsl.updateSelected()
        _view.resetScrollbars()
        // TODO: when reopen scenes open those articles too
        hsl.removeArticles()
        hsl.expandAllScenes()
        return hsl
    }

    hsl.reset = function () {
        d3.select('.hsl-container').selectAll('*').remove()
        d3.select('#searchByTermContainer').selectAll('*').remove()
        _sidebar.reset()
        _uiSelectors.reset()
        _view.reset()
        return hsl
    }

    hsl.drawSummary = function () {
        const url = getBarchartDataURL(_data.datasetName(), _sidebar.getBarchartDim())
        loadingSummary()
        _sidebar.clean()
        d3.json(url)
            .then(function (jsonData) {
                readySummary()
                _sidebar.data(jsonData, _data)
                _sidebar.draw(_backgroundInteractions, _entityInteractions)
                _sidebar.updateAfterFilterAndSearch(_data.allFilteredEntitiesIds())
                hsl.updateSelected(_data)
            })
    }

    //////////////////////////////////////////////////////////////////////////////
    // UPDATE
    //////////////////////////////////////////////////////////////////////////////
    hsl.updateNarrative = function () {
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections,
            datasetName,
            _data.allFilteredEntitiesIds(),
            _data.allFilteredEntitiesAggrIds(),
            _data.searchedTermsForEntities(),
            _data.searchedTermsForRelationships())
        loading()
        d3.json(url)
            .then(function (fdata) {
                _uiSelectors.setGeometryData(fdata.geometry)
                const entitiesDict = hsl.constructScenes(fdata)
                _data.updateEntitiesDict(entitiesDict)
                const termsStats = _data.getStats(fdata)
                hsl.updateFilterAndSearchBoxes(termsStats)
                const newScenes = fdata.scenes
                const nScenes = newScenes.length
                const chartDimensions = getChartDimensions(nScenes, _uiSelectors.getSceneMode())
                _view.size(chartDimensions[0], chartDimensions[1])
                _data.updateNarrative(newScenes, _view.width(), _view.height(), _uiSelectors.getSceneMode())
                _view.setView(_data, _uiSelectors)
                _view.createContainers()
                _view.updateSizeNarrative(_data.narrative())
                _data.colorAggregation(fdata)
                hsl.draw()
                ready()
            })
    }

    hsl.update = function (narrative) {
        const animationDuration = 1000
        return _view.update(narrative, animationDuration)
    }

    hsl.constructScenes = function (data) {
        return _data.constructScenes(data, _uiSelectors.getAllGeometries())
    }

    hsl.updateFilterAndSearchBoxes = function (termsStats) {
        hsl.addAllSearchedEntitiesTermBoxes(termsStats['entities'])
        hsl.addAllSearchedRelationshipsTermBoxes(termsStats['relationships'])
        hsl.addAllFilteredEntitiesBoxes()
    }

    hsl.animatedTransition = function () {
        const selections = _uiSelectors.getAllSelections()
        const datasetName = _data.datasetName()
        var url = getScenesURL(selections,
            datasetName,
            _data.allFilteredEntitiesIds(),
            _data.allFilteredEntitiesAggrIds(),
            _data.searchedTermsForEntities(),
            _data.searchedTermsForRelationships())
        d3.json(url)
            .then(function (fdata) {
                _uiSelectors.setGeometryData(fdata.geometry)
                const entitiesDict = hsl.constructScenes(fdata)
                _data.updateEntitiesDict(entitiesDict)
                const termsStats = _data.getStats(fdata)
                hsl.updateFilterAndSearchBoxes(termsStats)
                const newScenes = fdata.scenes
                const nScenes = newScenes.length
                const chartDimensions = getChartDimensions(nScenes, _uiSelectors.getSceneMode())
                _view.size(chartDimensions[0], chartDimensions[1])
                _data.colorAggregation(fdata)
                const oldNarrative = _data.narrative()
                const newNarrative = _data.updateNarrative(newScenes, _view.width(), _view.height(), _uiSelectors.getSceneMode())
                _view.transitionFilter(_data.visibleEntities())
                setTimeout(function () {
                    if (oldNarrative.scenes().length === 0) {
                        _view.updateSizeNarrative(newNarrative)
                        hsl.draw()
                    } else {
                        oldNarrative.translateAll(newNarrative)
                        Promise.all(hsl.update(oldNarrative)).then(() => {
                            _view.updateSizeNarrative(newNarrative)
                            hsl.draw()
                        })
                    }
                }, 200)
            })
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO UI SELECTORS
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeDimension = function () {
        _uiSelectors.updateAggregators()
        _uiSelectors.colors(_data.aggregations()).updateColors()
        hsl.updateNarrative()
    }

    hsl.changeAggregation = function (dim, dim_aggr) {
        // Changes the dimensions in the color selector to go with the aggregated level
        if (dim === 'y') {
            if (dim_aggr !== undefined) {
                const dim_uri = _uiSelectors.getSingleActiveDimension('y')
                const datasetName = _data.datasetName()
                const url = getDimensionsForAggrURL(datasetName, dim_uri)
                d3.json(url).then((data) => {
                    const color_aggregators = {}
                    for (let d in data.aggregations) {
                        const dim = data.aggregations[d]
                        color_aggregators[dim.entity_type] = aggregatorFactory(datasetName, dim)
                    }
                    _uiSelectors.colors(color_aggregators).updateColors(dim_aggr)
                })
            } else {
                _uiSelectors.colors(_data.aggregations()).updateColors(dim_aggr)
            }
        }
        hsl.updateNarrative()
    }

    hsl.changeColor = function () {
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

    hsl.changeChartMode = function () {
        hsl.updateNarrative()
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SELECTION
    //////////////////////////////////////////////////////////////////////////////
    hsl.select = function (entity) {
        _data.toggleSelection(entity)
        hsl.updateSelected()
        if (_data.isEntitySelected(entity)) {
            _view.scrollIntoView(entity)
        }
    }

    hsl.updateSelected = function () {
        _view.updateSelected(_data, _uiSelectors.getAllSelections())
        _sidebar.updateSelected(_data)
    }

    hsl.resetSelected = function () {
        _data.resetSelected()
        hsl.updateSelected()
    }

    hsl.addSelectClearListeners = function () {
        d3.selectAll('#clearAllSelectsButton').on('click', () => {
            hsl.resetSelected()
        })
    }

    //////////////////////////////////////////////////////////////////////////////
    // SEARCH AND FILTER COMMON
    //////////////////////////////////////////////////////////////////////////////
    hsl.addSearchedTermBox = function (text, entityId, stats, type) {
        const clean_text = validCssSelector(text)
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
            if (type !== 'relationships') statsString += ', ' + stats[type] + ' ' + _uiSelectors.getSingleDimensionName(type)
            else statsString += ', ' + stats[type] + ' relationships'
        }
        if (statsString === '') {
            statsString = '  0 results'
        }
        box
            .select('.search-stats')
            .html(text + ' (' + statsString.substring(2) + ')')
    }

    hsl.updateAfterFilterAndSearch = function () {
        _view.updateAfterFilterAndSearch(_data.filteredAndSearchedEntities(), _data.termEntities())
        // _sidebar.updateAfterFilterAndSearch(_data.filteredAndSearchedEntities())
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
            hsl.drawSummary()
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
        for (let eId in filteredEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredEntities[eId]
            else filteredEntities[eId] = entity
            const stats = {}
            stats[entity.type] = 1
            stats['relationships'] = _data.getNumberOfRelationships(entity) + '/' + _data.getNumberOfAllRelationships(entity)
            hsl.addSearchedTermBox(entity.name, entity.id, stats, 'entity')
        }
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
        if (entity.aggr) {
            stats[entity.type] = entity.aggregated_nodes.length
        } else {
            stats[entity.type] = 1
        }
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
        if (text !== '') {
            _data.searchEntitiesByTerm(text)
            hsl.cleanSearchInput()
            hsl.animatedTransition()
        }
    }

    // SEARCH BY KEYWORDS
    hsl.searchRelationshipsByTerm = function (text) {
        if (text !== '') {
            _data.searchRelationshipsByTerm(text)
            hsl.cleanSearchInput()
            hsl.animatedTransition()
        }
    }

    hsl.cleanSearchInput = function () {
        document.getElementById('searchInput').value = ''
    }

    // SEARCH HISTORY
    hsl.removeSearchedTerm = function (text, entityId, type) {
        const text_clean = validCssSelector(text)
        if (type === 'term_relationship') {
            _data.removeTermForRelationships(text)
        } else if (type === 'term_entity') {
            _data.removeTermForEntities(text)
        } else if (type === 'entity') {
            _data.removeFilteredEntity(entityId)
        } else {
            // THERE IS AN ERROR IF THERE IS SOMETHING ELSE
        }
        d3.select('#search-kw-' + text_clean + '_' + type).remove()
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
    hsl.expandScene = function (scene, callback) {
        const animationDuration = 500
        const selections = _uiSelectors.getAllSelections()
        var shiftDirection = 1
        var promises
        if (scene.isOpen) {
            const datasetName = _data.datasetName()
            const url = getNestedScenesURL(scene,
                selections,
                datasetName,
                _data.allFilteredEntitiesIds(),
                _data.allFilteredEntitiesAggrIds(),
                _data.searchedTermsForEntities(),
                _data.searchedTermsForRelationships())
            d3.json(url)
                .then(function (fdata) {
                    hsl.constructScenes(fdata)
                    const nestedScenes = fdata.scenes
                    scene.nestedScenes = nestedScenes
                    const isXDimAggr = _data.isXDimAggregated(selections.dim.x, selections.aggr.x)
                    _view.expandScene(
                        scene,
                        animationDuration,
                        nestedScenes,
                        _entityInteractions,
                        _data.narrative(),
                        isXDimAggr
                    )
                    promises = updateAfterExpandScene(
                        scene,
                        shiftDirection,
                        animationDuration,
                    )
                    Promise.all(promises).then(() => {
                        hsl.updateSelected()
                        hsl.updateAfterFilterAndSearch()
                        _view.updateScroll(_data.narrative())
                    })
                    hsl.addArticles(scene)
                    // I really don't like this:
                    if (callback !== undefined) {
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
            _view.collapseScene(
                scene,
                animationDuration,
                _data.narrative(),
                selections,
            )
            hsl.removeArticles(scene)
            Promise.all(promises).then(() => {
                hsl.updateSelected()
                hsl.updateAfterFilterAndSearch()
                _view.updateScroll()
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
                _data.allFilteredEntitiesIds(),
                _data.allFilteredEntitiesAggrIds(),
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
        const promises = _view.updateShift(
            _data.narrative(),
            animationDuration,
            shiftDirection,
            scene,
        )
        return promises
    }

    hsl.expandAllScenes = function () {
        hsl.expandSceneRecursive(0, 0)
    }

    hsl.expandSceneRecursive = function (edge_index, scene_index) {
        const narrative = _data.narrative()
        const activeEdges = _view.getAllExpandedScenes()
        const selections = _uiSelectors.getAllSelections()
        const aggregators = _uiSelectors.getAllAggregations()
        // This is the one in charge of drawing
        // TODO: maybe move somewhere else
        if (activeEdges.length === 0 || edge_index >= activeEdges.length) {
            d3.selectAll('#hsl-scene-svg').attr('visibility', 'visible')
            hsl.updateSelected()
            hsl.updateAfterFilterAndSearch()
            _view.updateExtraLinks(narrative, 0)
            setTimeout(() => {
                _view.updateScroll()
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
        _view.reorderExpandedScenes(_data, selections)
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
        const url = getDimensionsURL(name)
        d3.json(url).then((jsonData) => {
            hsl.data(name, jsonData.dimensions, jsonData.aggregations).reset().show()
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
        _data.addColor(entity, color)
        hsl.updateSelected()
    }

    hsl.removeColor = function (entity) {
        _data.removeColor(entity)
        hsl.updateSelected()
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
        return entity.isFiltered || _data.allFilteredEntitiesIds().includes(entity.id)
    }

    return hsl
}
