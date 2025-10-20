import data from './data/manager.js'
import uiSelectors from './ui/selectors.js'
import {loading, loadingSummary, ready, readySummary, validCssSelector} from './hsl-utils.js'
import {
    getBarchartDataURL,
    getBaseTypesURL,
    getDatasetsAvailableURL,
    getDimensionsURL,
    getNestedScenesQuery,
    getScenesQuery,
    postBackend,
    postCurrentBaseType,
    postCurrentDataset
} from "./url-utils.js";
// HERE
import entityInteractions from './interactions/entity.js'
import backgroundInteractions from './interactions/background.js'
import scenesInteractions from './interactions/scenes.js'
import {getChartDimensions} from "./vis/style/layout.js";
import sidebar from "./ui/sidebar.js";
import splitView from "./vis/interface/split-view.js";
import searchInRelationships from "./ui/search-in-relationships.js";
import options from "./session/options.js";
import searchInPage from "./ui/search-in-page.js";
import {left} from "./vis/style/constants.js";
import {alertError} from "./ui/errors.js";
import searchInEntities from "./ui/search-in-entities.js";

export default function hsl() {
    var _data
    var _uiSelectors
    var _view
    var _entityInteractions
    var _backgroundInteractions
    var _scenesInteractions
    var _sidebar
    var _search
    var _searchInEntities
    var _searchInPage
    var _options

    var _lastData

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
        _uiSelectors = uiSelectors().hsl(hsl).createContainers()
        _search = searchInRelationships().hsl(hsl, _uiSelectors)
        _searchInEntities = searchInEntities().hsl(hsl, _uiSelectors)
        _searchInPage = searchInPage().hsl(hsl, _uiSelectors)
        _options = options().hsl(hsl)
        _view = splitView()
        _options.askLogin()
        loading()
        return hsl
    }

    hsl.show = function () {
        _view.setView(_data, _uiSelectors)
        hsl.createContainers()
        _uiSelectors
            .show()
            .dimensions(_data.dimensions(), _data.dataset())
        _view.dataAndSelectors(_data, _uiSelectors)
        _view.dimensions(_uiSelectors.getAllDimensions())
        _sidebar.dimensions(_uiSelectors)
        hsl.updateNarrative()
        return hsl
    }

    hsl.data = function (dataset, dimensions) {
        _data = data().init(dataset, dimensions, hsl.getSession())
        _search.data(_data)
        _searchInEntities.data(_data)
        _searchInPage.data(_data)
        return hsl
    }

    hsl.createContainers = function () {
        const main = d3.select('.hsl-container')
        const selectors = main
            .append('div')
            .attr('class', 'hsl-selectors hsl-fixed')
            .attr('id', 'dimension-select')
        const dims = ['x', 'y', 'z']
        dims.forEach((d) => {
            selectors.append('div').attr('class', 'hsl-' + d + 'selector')
        })
        const extraSelectors = selectors
            .append('div')
            .attr('class', 'hsl-extraselector')
        const extraDims = ['coordinated-view', 'time-glyph']
        extraDims.forEach((d) => {
            extraSelectors.append('div').attr('class', 'hsl-' + d + 'selector')
        })
        // addHelp(extraSelectors)

        main.append('div').attr('class', 'hsl-split-main')
        _view.createContainers()
        // d3.select('#hsl-main').select('#hsl-legend-y-g').raise()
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
        hsl.removeEdgesDetails()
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
        const url = getBarchartDataURL(hsl.getSession().getActive(), _data.dataset(), _sidebar.getBarchartDim(), _uiSelectors.getBaseType())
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
        const query = getScenesQuery(
            hsl.getOptions(),
            _data.dataset(),
            _uiSelectors.getAllSelections(),
            _data.serializeFilter(),
            _data.serializeTracker()
        )
        loading()
        postBackend(query[0], query[1])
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
                _data.countInfo(fdata.count_info, _uiSelectors.getBaseTypeName())
                _data.hybrid(fdata.hybrid)
                _data.updateNarrative(newScenes, _view.width(), _view.height(), _uiSelectors.getSceneMode(), _uiSelectors.getActiveLayoutMode())
                _view.setView(_data, _uiSelectors)
                _view.createContainers()
                _view.updateSizeNarrative(_data.narrative())
                _data.colorAggregation(fdata)
                hsl.resetSelectedEditing()
                hsl.draw()
                ready()
            })
            .catch((err) => {
                alertError(err)
            })
    }

    hsl.update = function (narrative) {
        const animationDuration = 1000
        return _view.update(narrative, animationDuration)
    }

    hsl.constructScenes = function (data) {
        _lastData = _.cloneDeep(data)
        return _data.constructScenes(data, _uiSelectors)
    }

    hsl.updateFilterAndSearchBoxes = function (termsStats) {
        hsl.addAllSearchedRelationshipsTermBoxes(termsStats['relationships'])
        hsl.addAllFilteredEntitiesBoxes()
        hsl.addAllAggrFilteredEntitiesBoxes()
        hsl.addAllFilteredManualGroupsBoxes()
        hsl.addAllTrackedEntitiesBoxes()
        hsl.addAllAggrTrackedEntitiesBoxes()
        hsl.addAllTrackedManualGroupsBoxes()
    }

    hsl.animatedTransition = function (callback) {
        const scrollPositions = hsl.getScrollPosition()
        const query = getScenesQuery(
            hsl.getOptions(),
            _data.dataset(),
            _uiSelectors.getAllSelections(),
            _data.serializeFilter(),
            _data.serializeTracker()
        )
        loading()
        postBackend(query[0], query[1])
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
                _data.countInfo(fdata.count_info, _uiSelectors.getBaseTypeName())
                _data.hybrid(fdata.hybrid)
                const oldNarrative = _data.narrative()
                const newNarrative = _data.updateNarrative(newScenes, _view.width(), _view.height(), _uiSelectors.getSceneMode(), _uiSelectors.getActiveLayoutMode())
                _view.transitionFilter(_data.visibleEntities())

                function afterUpdate() {
                    _view.updateSizeNarrative(newNarrative)
                    hsl.resetSelectedEditing()
                    hsl.draw()
                    hsl.moveToPositions(scrollPositions)
                    if (callback !== undefined) callback()
                }

                ready()

                setTimeout(function () {
                    if (oldNarrative.scenes().length === 0) {
                        afterUpdate()
                    } else {
                        oldNarrative.translateAll(newNarrative)
                        Promise.all(hsl.update(oldNarrative)).then(() => {
                            afterUpdate()
                        })
                    }
                }, 200)
            })
            .catch((err) => {
                alertError(err)
            })
    }

    hsl.quickAnimatedTransition = function () {
        const scrollPositions = hsl.getScrollPosition()
        const newScenes = _lastData.scenes
        const entitiesDict = hsl.constructScenes(_lastData)
        _data.updateEntitiesDict(entitiesDict)
        const nScenes = newScenes.length
        const chartDimensions = getChartDimensions(nScenes, _uiSelectors.getSceneMode())
        _view.size(chartDimensions[0], chartDimensions[1])
        const oldNarrative = _data.narrative()
        const newNarrative = _data.updateNarrative(newScenes, _view.width(), _view.height(), _uiSelectors.getSceneMode(), _uiSelectors.getActiveLayoutMode())
        _view.transitionFilter(_data.visibleEntities())

        function afterUpdate() {
            _view.updateSizeNarrative(newNarrative)
            hsl.draw()
            hsl.moveToPositions(scrollPositions)
        }

        setTimeout(function () {
            if (oldNarrative.scenes().length === 0) {
                afterUpdate()
            } else {
                oldNarrative.translateAll(newNarrative)
                Promise.all(hsl.update(oldNarrative)).then(() => {
                    afterUpdate()
                })
            }
        }, 200)
    }

    hsl.getScrollPosition = function () {
        return _view.getScrollPosition()
    }

    hsl.moveToPositions = function (positions) {
        return _view.moveToPositions(positions)
    }

    hsl.moveToEntity = function (eId) {
        const entity = _data.getOriginalNode(eId)
        if (!entity) return
        const positions = [entity.introduction.x - left(), entity.introduction.y]
        return hsl.moveToPositions(positions)
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO UI SELECTORS
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeDimension = function () {
        hsl.resetColors()
        hsl.updateNarrative()
    }

    hsl.changeAggregation = function (dim, dim_aggr) {
        hsl.resetSelected(true)
        hsl.updateNarrative()
    }

    hsl.changeColor = function () {
        hsl.animatedTransition()
    }

    hsl.changeOrder = function () {
        hsl.animatedTransition()
    }

    hsl.changeLayout = function () {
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

    hsl.changeOption = function () {
        hsl.updateNarrative()
    }

    hsl.updateDisplays = function () {
        _uiSelectors.displays()
    }

    // Details Selectors
    hsl.propertyDimensionMenu = function (propertyUri, label, event) {
        return _uiSelectors.propertyDimensionMenu(propertyUri, label, event)
    }

    hsl.propertyAggregationMenu = function (propertyUri, label, event) {
        return _uiSelectors.propertyAggregationMenu(propertyUri, label, event)
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO SELECTION
    //////////////////////////////////////////////////////////////////////////////
    hsl.select = function (entity) {
        _data.toggleSelection(entity)
        hsl.updateSelected()
        if (_data.isSelected(entity.id)) {
            _view.scrollIntoView(entity)
            hsl.addEntityDetails(entity)
        } else {
            hsl.removeEntityDetails(entity)
        }
    }

    hsl.selectEdit = function (entity, silent) {
        _data.toggleSelectionEditing(entity)
        if (!silent) hsl.updateSelected()
    }

    hsl.updateSelected = function () {
        _view.updateSelected(_data, _uiSelectors.getAllSelections())
        _sidebar.updateSelected(_data)
    }

    hsl.resetSelected = function (silent) {
        _data.resetSelected()
        _data.resetSelectedEditing()
        _sidebar.removeEntityDetails()
        if (!silent) hsl.updateSelected()
    }

    //////////////////////////////////////////////////////////////////////////////
    // SEARCH AND FILTER COMMON
    //////////////////////////////////////////////////////////////////////////////
    hsl.updateAfterFilterAndSearch = function () {
        _view.updateAfterFilterAndSearch(_data.filteredAndSearchedEntities().concat(_data.allFilteredAggrEntitiesIds()), _data.termEntities())
    }

    hsl.resetFilterAndSearch = function () {
        if (_data !== undefined) _data.resetFilterAndSearch()
        d3.select('#searchByTermContainer').selectAll('*').remove()
    }

    //////////////////////////////////////////////////////////////////////////////
    // SEARCH BY TERMS
    //////////////////////////////////////////////////////////////////////////////
    hsl.addAllSearchedRelationshipsTermBoxes = function (terms_stats) {
        for (let term in terms_stats) {
            _search.addSearchedTermBox(term, undefined, 'term_relationship')
        }
    }

    hsl.addAllSearchedEntitiesTermBoxes = function (terms_stats) {
        for (let term in terms_stats) {
            _search.addSearchedTermBox(term, undefined, 'term_entity')
        }
    }

    hsl.addAllFilteredEntitiesBoxes = function () {
        const filteredEntities = _data.filteredEntities()
        for (let eId in filteredEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredEntities[eId]
            entity.type = filteredEntities[eId].type
            _search.addEntitySearchBox(entity)
        }
    }

    hsl.addAllAggrFilteredEntitiesBoxes = function () {
        const filteredAggrEntities = _data.filteredAggrEntities()
        for (let eId in filteredAggrEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredAggrEntities[eId]
            else entity.filterAggregator = filteredAggrEntities[eId].filterAggregator
            _search.addEntitySearchBox(entity)
        }
    }

    hsl.addAllFilteredManualGroupsBoxes = function () {
        const filteredEntities = _data.filteredManualGroups()
        for (let eId in filteredEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredEntities[eId]
            _search.addEntitySearchBox(entity)
        }
    }

    hsl.addAllTrackedEntitiesBoxes = function () {
        const filteredEntities = _data.trackedEntities()
        for (let eId in filteredEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredEntities[eId]
            entity.type = filteredEntities[eId].type
            _search.addEntityTrackBox(entity)
        }
    }

    hsl.addAllAggrTrackedEntitiesBoxes = function () {
        const filteredAggrEntities = _data.trackedAggrEntities()
        for (let eId in filteredAggrEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredAggrEntities[eId]
            else entity.filterAggregator = filteredAggrEntities[eId].filterAggregator
            _search.addEntityTrackBox(entity)
        }
    }

    hsl.addAllTrackedManualGroupsBoxes = function () {
        const filteredEntities = _data.trackedManualGroups()
        for (let eId in filteredEntities) {
            var entity = _data.getOriginalNode(eId)
            if (entity === undefined) entity = filteredEntities[eId]
            _search.addEntityTrackBox(entity)
        }
    }

    //////////////////////////////////////////////////////////////////////////////
    // REACT TO FILTERING  / SEARCH
    //////////////////////////////////////////////////////////////////////////////
    hsl.filter = function (entity, dim, silent) {
        if (entity === undefined) {
            if (_data.isFilterActive()) {
                hsl.resetFilterAndSearch()
            } else {
                return
            }
        } else {
            if (typeof entity === 'object') {
                if (entity.aggr) {
                    hsl.filterByAggrEntity(entity, dim)
                } else {
                    hsl.filterByEntity(entity)
                }
            } else if (typeof entity === 'string') {
                hsl.filterRelationshipsByTerm(entity)
            }
        }
        if (!silent) hsl.animatedTransition()
    }

    hsl.filterByEntity = function (entity) {
        _data.filterByEntity(entity)
        if (hsl.isEntityDirectlyFiltered(entity)) {
            _search.addEntitySearchBox(entity)
        } else {
            hsl.removeSearchedTerm(entity.name, entity.id, 'entity')
        }
    }

    hsl.filterByManualGroup = function (entity) {
        return _data.filterByManualGroup(entity)
    }

    hsl.filterByAggrEntity = function (entity, dim) {
        console.debug(dim)
        console.debug(entity)
        var dim_serialized
        if (entity.user_knowledge) {
            hsl.filterByManualGroup(entity)
        } else {
            if (typeof dim === 'string') {
                if (dim.includes('yDim')) dim_serialized = _uiSelectors.getSingleSerialized('y')
                else if (dim.includes('zDim')) dim_serialized = _uiSelectors.getSingleSerialized('z')
                else if (dim.includes('xDim')) dim_serialized = _uiSelectors.getSingleSerialized('x')
                else if (dim.includes('coordinated-view')) dim_serialized = _uiSelectors.getSingleSerialized('coordinated-view', true)
            } else if (typeof dim === 'object') {
                dim_serialized = dim
            }
            _data.filterByAggrEntity(entity, dim_serialized)
        }
        if (hsl.isEntityDirectlyFiltered(entity)) {
            _search.addEntitySearchBox(entity, dim_serialized)
        } else {
            hsl.removeSearchedTerm(entity.name, entity.id, 'entity')
        }
    }

    // SEARCH BY KEYWORDS
    hsl.filterRelationshipsByTerm = function (text) {
        if (text !== '') {
            _data.filterRelationshipsByTerm(text)
            hsl.animatedTransition()
        }
    }

    // SEARCH HISTORY
    hsl.removeSearchedTerm = function (text, entityId, type) {
        var text_clean
        if (type === 'term_relationship') {
            _data.removeTermForRelationships(text)
            text_clean = validCssSelector(text)
        } else if (type === 'term_entity') {
            _data.removeTermForEntities(text)
            text_clean = validCssSelector(text)
        } else if (type === 'entity') {
            _data.removeFilteredEntity(entityId)
            text_clean = validCssSelector(entityId)
        } else if (type === 'entity_track') {
            _data.removeTrackedEntity(entityId)
            text_clean = validCssSelector(entityId)
        } else if (type === 'term_track') {
            _data.removeTrackedTerm(text)
            text_clean = validCssSelector(text)
        } else {
            // THERE IS AN ERROR IF THERE IS SOMETHING ELSE
        }
        d3.select('#search-kw-' + text_clean + '_' + type).remove()
        hsl.animatedTransition()
    }

    hsl.clearAllSearchs = function () {
        _data.resetFilterAndSearch()
        _uiSelectors.resetFilterAndSearch()
        d3.select('#searchByTermContainer').selectAll('*').remove()
        hsl.animatedTransition()
    }

    // TRACKER
    hsl.track = function (entity, dim, silent) {
        if (entity === undefined) {
            return
        } else {
            if (typeof entity === 'object') {
                if (entity.aggr) {
                    hsl.trackAggrEntity(entity, dim)
                } else {
                    hsl.trackEntity(entity)
                }
            } else if (typeof entity === 'string') {
                hsl.trackTerm(entity)
            }
        }
        if (!silent) hsl.animatedTransition()
    }

    hsl.trackEntity = function (entity) {
        _data.trackEntity(entity)
        if (hsl.isEntityTracked(entity)) {
            _search.addEntityTrackBox(entity)
        } else {
            hsl.removeSearchedTerm(entity.name, entity.id, 'entity_track')
        }
    }

    hsl.trackAggrEntity = function (entity, dim) {
        if (entity.user_knowledge) {
            _data.trackManualGroup(entity)
        } else {
            var dim_serialized
            if (typeof dim === 'string') {
                if (dim.includes('yDim')) dim_serialized = _uiSelectors.getSingleSerialized('y')
                else if (dim.includes('zDim')) dim_serialized = _uiSelectors.getSingleSerialized('z')
                else if (dim.includes('xDim')) dim_serialized = _uiSelectors.getSingleSerialized('x')
            } else if (typeof dim === 'object') {
                dim_serialized = dim
            }
            _data.trackAggrEntity(entity, dim_serialized)
        }
        if (hsl.isEntityTracked(entity)) {
            _search.addEntityTrackBox(entity)
        } else {
            hsl.removeSearchedTerm(entity.name, entity.id, 'entity_track')
        }
    }

    hsl.trackTerm = function (text) {
        _data.trackTerm(text)
        _search.addTermTrackBox(text)
    }

    //////////////////////////////////////////////////////////////////////////////
    // FILTERING ON AXES
    //////////////////////////////////////////////////////////////////////////////
    hsl.openDynSearch = function (axis, dimension, aggregation, targetIndex) {
        return _searchInEntities.open(axis, dimension, aggregation, targetIndex)
    }

    hsl.removeFilterByPropertyBox = function (value, axis) {
        var agg = value
        while (agg.aggr) {
            agg = agg.aggr
        }
        var text_clean = validCssSelector(agg.filtered)
        d3.select('#search-kw-' + text_clean + '_property_filter_' + axis).remove()
    }

    hsl.removeAllFilterByPropertyBoxes = function (axis) {
        d3.select('#searchbyTermContainer')
            .selectAll('div[id$="_property_filter_' + axis + '"]')
            .remove()
    }

    hsl.axisFilterToRelationshipFilter = function (filter, dim, axis, dimIndex) {
        const res = _searchInEntities.axisFilterToRelationshipFilter(filter, dim, axis, dimIndex)
        var entity = res[0]
        if (_data.getOriginalNode(entity.id)) entity = _data.getOriginalNode(entity.id)
        const dim_serialized = res[1]
        _data.filterByAggrEntity(entity, dim_serialized)
        _search.addEntitySearchBox(entity, dim_serialized)
        hsl.removeFilterByPropertyBox(filter, axis)
    }

    hsl.relationshipFilterToAxisFilter = function (filter, dim, axis, dimIndex) {
        _searchInEntities.relationshipFilterToAxisFilter(filter, dim, axis, dimIndex)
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
            loading()
            const query = getNestedScenesQuery(
                scene,
                hsl.getOptions(),
                _data.dataset(),
                selections,
                _data.serializeFilter(),
                _data.serializeTracker()
            )
            postBackend(query[0], query[1])
                .then(function (fdata) {
                    hsl.constructScenes(fdata)
                    const nestedScenes = fdata.scenes
                    scene.nestedScenes = nestedScenes
                    const isXDimAggr = selections.aggr.x !== undefined
                    _view.expandScene(
                        scene,
                        animationDuration,
                        nestedScenes,
                        _entityInteractions,
                        _data.narrative(),
                        isXDimAggr,
                        fdata.hybrid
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
                        ready()
                    })
                    hsl.addEdgesDetails(scene)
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
            hsl.removeEdgesDetails(scene)
            Promise.all(promises).then(() => {
                hsl.updateSelected()
                hsl.updateAfterFilterAndSearch()
                _view.updateScroll()
            })
        }
    }

    hsl.expandGlyph = function (scene) {
        if (scene.isOpen) {
            const query = getNestedScenesQuery(
                scene,
                hsl.getOptions(),
                _data.dataset(),
                _uiSelectors.getAllSelections(),
                _data.serializeFilter()
            )
            loading()
            postBackend(query[0], query[1])
                .then(function (fdata) {
                    scene.nestedScenes = data.scenes
                    hsl.addEdgesDetails(scene)
                    ready()
                })
        } else {
            scene.nestedScenes = undefined
            hsl.removeEdgesDetails(scene)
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
    hsl.addEdgesDetails = function (scene) {
        const dims = _uiSelectors.getActiveDimensions()
        _sidebar.addEdgesDetails(_data, scene, dims.y.uri)
    }

    hsl.removeEdgesDetails = function (scene) {
        _sidebar.removeEdgesDetails(scene)
    }

    hsl.addEntityDetails = function (entity) {
        _sidebar.addEntityDetails(_data, entity)
    }

    hsl.removeEntityDetails = function (entity) {
        _sidebar.removeEntityDetails(entity)
    }

    //////////////////////////////////////////////////////////////////////////////
    // DATASET SELECTOR
    //////////////////////////////////////////////////////////////////////////////
    hsl.changeUser = function (userParams) {
        hsl.resetFilterAndSearch()
        hsl.getSession().setParams(userParams)
        const url = getDatasetsAvailableURL(hsl.getSession().getActive())
        d3.json(url).then(function (data) {
            const userDataset = userParams.dataset
            const selectedDatasets = data.datasets.filter(d => d.uri === userDataset)
            var defaultDataset
            if (selectedDatasets.length > 0) {
                defaultDataset = selectedDatasets[0]
            } else {
                defaultDataset = data.datasets[0]
            }
            _uiSelectors.loadDatasetList(data)
            hsl.changeDataset(defaultDataset)
        })
    }

    hsl.changeDataset = function (dataset) {
        d3.select('#dataset-selector-label').node().innerHTML = dataset.name
        const query = postCurrentDataset(hsl.getSession().getActive(), dataset)
        loading()
        postBackend(query[0], query[1])
            .then((userParams) => {
                hsl.getSession().setParams(userParams)
                const url = getBaseTypesURL(hsl.getSession().getActive(), dataset)
                d3.json(url).then((jsonData) => {
                    const userBaseType = hsl.getSession().getParams().base_type
                    _uiSelectors.baseType(dataset, jsonData.types, userBaseType)
                })
            })
    }

    hsl.changeBaseType = function (dataset, typename, uri) {
        d3.select('#base-type-selector-label').node().innerHTML = 'Relationship type : ' + typename
        d3.select('#searchModal').select('.modal-title').html('Search entities in ' + _uiSelectors.getBaseTypeName() + '(s)')
        const query = postCurrentBaseType(hsl.getSession().getActive(), uri)
        loading()
        postBackend(query[0], query[1])
            .then((userParams) => {
                hsl.getSession().setParams(userParams)
                const url = getDimensionsURL(hsl.getSession().getActive(), dataset, uri)
                d3.json(url).then((jsonData) => {
                    hsl.data(dataset, jsonData.dimensions).reset().show()
                })
            })
    }

    //////////////////////////////////////////////////////////////////////////////
    // COLORS
    //////////////////////////////////////////////////////////////////////////////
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

    hsl.getColorAggName = function (appearance) {
        return _data.getColorAggName(appearance)
    }

    //////////////////////////////////////////////////////////////////////////////
    // Getters
    //////////////////////////////////////////////////////////////////////////////
    hsl.getSelectedEntities = function () {
        return _data.getSelectedEntities()
    }

    hsl.getSelectedEditingEntities = function () {
        return _data.getSelectedEditingEntities()
    }

    hsl.resetSelectedEditing = function () {
        return _data.resetSelectedEditing()
    }

    hsl.isEntitySelected = function (entity) {
        return _data.isEntitySelected(entity)
    }

    hsl.isEntityFiltered = function (entity) {
        return _data.isEntityFiltered(entity)
    }

    hsl.isEntityDirectlyFiltered = function (entity) {
        return _data.isEntityDirectlyFiltered(entity)
    }

    hsl.isEntityTracked = function (entity) {
        return _data.isEntityTracked(entity)
    }

    hsl.isTermTracked = function (entity) {
        return _data.isTermTracked(entity)
    }

    hsl.getActiveDimensions = function () {
        return _uiSelectors.getActiveDimensions()
    }

    hsl.getOptions = function () {
        return _options
    }

    hsl.getSession = function () {
        return hsl.getOptions().getSession()
    }

    hsl.userKnowledge = function () {
        return hsl.getSession().userKnowledge()
    }

    hsl.getEntityInteractions = function () {
        return _entityInteractions
    }

    hsl.getOriginalNode = function (id) {
        return _data.getOriginalNode(id)
    }

    return hsl
}
