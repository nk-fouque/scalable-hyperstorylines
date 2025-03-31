export default function filterManager() {
    var filter = {}
    var _filterActive
    var _filteredEntities
    var _filteredAggrEntities
    var _filteredManualGroups
    var _searchedTermsForRelationships

    // GENERAL METHODS
    filter.init = function () {
        _filterActive = false
        _filteredEntities = {}
        _filteredAggrEntities = {}
        _filteredManualGroups = {}
        _searchedTermsForRelationships = []
        return filter
    }

    filter.isFilterActive = function () {
        return _filterActive
    }

    filter.resetFilterAndSearch = function () {
        _filteredEntities = {}
        _filteredAggrEntities = {}
        _searchedTermsForRelationships = []
        _filteredManualGroups = {}
        _filterActive = false
    }

    filter.updateFilterActive = function () {
        _filterActive = Object.keys(_filteredEntities).length > 0 || Object.keys(_filteredAggrEntities).length > 0 || Object.keys(_filteredManualGroups).length > 0 || _searchedTermsForRelationships.length > 0;
    }

    filter.isEntityFiltered = function (entity) {
        if (!_filterActive) return false
        return filter.isEntityDirectlyFiltered(entity) || entity.aggregated_nodes.some(n => filter.isEntityFiltered(n))
    }

    filter.isEntityDirectlyFiltered = function (entity) {
        if (!_filterActive) return false
        return entity.isFiltered || _filteredEntities[entity.id] !== undefined || _filteredManualGroups[entity.id] !== undefined
    }

    // FILTER BY CLICKING
    filter.filterByEntity = function (data, entity) {
        if (entity.id in _filteredEntities) {
            entity.isFiltered = false
            delete _filteredEntities[entity.id]
        } else {
            entity.isFiltered = true
            _filteredEntities[entity.id] = entity
        }
        filter.updateFilterActive()
    }

    filter.filterByAggrEntity = function (data, entity, dimension) {
        if (entity.id in _filteredAggrEntities) {
            entity.isFiltered = false
            delete entity.filterAggregator
            delete _filteredAggrEntities[entity.id]
        } else {
            entity.isFiltered = true
            dimension.optional = false
            entity.filterAggregator = dimension
            _filteredAggrEntities[entity.id] = entity
        }
        filter.updateFilterActive()
    }

    filter.getFilterAggregator = function (entityId) {
        if (_filteredAggrEntities[entityId]) return _filteredAggrEntities[entityId].filterAggregator
    }

    filter.filterByManualGroup = function (entity) {
        if (entity.id in _filteredManualGroups) {
            entity.isFiltered = false
            delete _filteredManualGroups[entity.id]
        } else {
            entity.isFiltered = true
            _filteredManualGroups[entity.id] = entity
        }
        filter.updateFilterActive()
    }

    filter.filteredEntities = function () {
        return _filteredEntities
    }

    filter.filteredAggrEntities = function () {
        return _filteredAggrEntities
    }

    filter.filteredManualGroups = function () {
        return _filteredManualGroups
    }

    filter.removeFilteredEntity = function (entityId) {
        if (_filteredEntities[entityId]) {
            _filteredEntities[entityId].isFiltered = false
            delete _filteredEntities[entityId]
        }
        if (_filteredAggrEntities[entityId]) {
            _filteredAggrEntities[entityId].isFiltered = false
            delete _filteredAggrEntities[entityId]
        }
        if (_filteredManualGroups[entityId]) {
            _filteredManualGroups[entityId].isFiltered = false
            delete _filteredManualGroups[entityId]
        }
        filter.updateFilterActive()
    }

    // SEARCH RELATIONSHIPS BY TERM
    filter.filterRelationshipsByTerm = function (text) {
        _filterActive = true
        text = text.toLowerCase()
        if (_searchedTermsForRelationships.indexOf(text) < 0) _searchedTermsForRelationships.push(text)
    }

    filter.removeTermForRelationships = function (text) {
        if (text === '') {
            return
        }
        const index = _searchedTermsForRelationships.indexOf(text)
        if (index >= 0) {
            _searchedTermsForRelationships.splice(index, 1)
        }
        filter.updateFilterActive()
    }

    filter.searchedTermsForRelationships = function () {
        return _searchedTermsForRelationships
    }

    // GETTERS
    filter.allFilteredEntitiesIds = function () {
        var res = []
        for (let entityId in _filteredEntities) {
            res.push(entityId)
        }
        return res
    }

    filter.allFilteredAggrEntitiesIds = function () {
        var res = []
        for (let entityId in _filteredAggrEntities) {
            res.push(entityId)
        }
        for (let entityId in _filteredManualGroups) {
            res.push(entityId)
        }
        return res
    }

    filter.serializeFilteredEntitiesAggr = function () {
        var res = []
        for (let entityId in _filteredAggrEntities) {
            const aggregator = _filteredAggrEntities[entityId].filterAggregator
            var aggr = aggregator
            while (aggr.aggr) {
                aggr.property_filters = undefined
                aggr = aggr.aggr
                aggr.optional = false
            }
            aggr.filtered = entityId

            res.push({
                aggregator
            })
        }
        return res
    }

    filter.allFilteredManualGroupsIds = function () {
        var res = []
        for (let entityId in _filteredManualGroups) {
            res.push(entityId)
        }
        return res
    }

    filter.serialize = function () {
        return {
            entities: filter.allFilteredEntitiesIds(),
            aggrEntities: filter.serializeFilteredEntitiesAggr(),
            manualGroups: filter.allFilteredManualGroupsIds(),
            termsForRelationships: filter.searchedTermsForRelationships()

        }
    }

    return filter
}