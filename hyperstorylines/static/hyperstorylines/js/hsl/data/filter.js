export default function filterManager() {
    var filter = {}
    var _filterActive
    var _filteredEntities
    var _filteredAggrEntities
    var _filteredManualGroups
    var _searchedTermsForRelationships
    var _searchedTermsForEntities

    // GENERAL METHODS
    filter.init = function () {
        _filterActive = false
        _filteredEntities = {}
        _filteredAggrEntities = {}
        _filteredManualGroups = {}
        _searchedTermsForRelationships = []
        _searchedTermsForEntities = []
        return filter
    }

    filter.isFilterActive = function () {
        return _filterActive
    }

    filter.resetFilterAndSearch = function () {
        _filteredEntities = {}
        _filteredAggrEntities = {}
        _searchedTermsForRelationships = []
        _searchedTermsForEntities = []
        _filterActive = false
    }

    filter.updateFilterActive = function () {
        _filterActive = Object.keys(_filteredEntities).length > 0 || Object.keys(_filteredAggrEntities).length > 0 || _searchedTermsForRelationships.length > 0 || _searchedTermsForEntities.length > 0;
    }

    filter.isEntityFiltered = function (entity) {
        if (!_filterActive) return false
        return entity.isFiltered || _filteredEntities[entity.id] !== undefined || entity.aggregated_nodes.some(n => filter.isEntityFiltered(n))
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

    filter.filterByManualGroup = function (data, entity) {
        if (entity.id in _filteredManualGroups) {
            entity.isFiltered = false
            delete _filteredManualGroups[entity.id]
        } else {
            entity.isFiltered = true
            _filteredManualGroups[entity.id] = entity
        }
    }

    filter.filteredEntities = function () {
        return _filteredEntities
    }

    filter.filteredAggrEntities = function () {
        return _filteredAggrEntities
    }

    filter.removeFilteredEntity = function (entityId) {
        delete _filteredEntities[entityId]
        delete _filteredAggrEntities[entityId]
        filter.updateFilterActive()
    }

    // SEARCH ENTITIES BY TEXT
    filter.searchEntitiesByTerm = function (text) {
        _filterActive = true
        text = text.toLowerCase()
        const index = _searchedTermsForEntities.indexOf(text)
        if (index >= 0) return
        _searchedTermsForEntities.push(text)
    }

    filter.removeTermForEntities = function (text) {
        if (text === '') {
            return
        }
        const index = _searchedTermsForEntities.indexOf(text)
        if (index >= 0) {
            _searchedTermsForEntities.splice(index, 1)
        }
        filter.updateFilterActive()
    }

    filter.searchedTermsForEntities = function () {
        return _searchedTermsForEntities
    }

    // SEARCH RELATIONSHIPS BY TERM
    filter.searchRelationshipsByTerm = function (text) {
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
        return res
    }

    filter.serializeFilteredEntitiesAggr = function () {
        var res = []
        for (let entityId in _filteredAggrEntities) {
            const aggregator = _filteredAggrEntities[entityId].filterAggregator
            var aggr = aggregator
            while (aggr.aggr) {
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

    filter.serializeTermsForEntities = function () {
        var terms = ''
        if (_searchedTermsForEntities.length > 0) {
            for (let i in _searchedTermsForEntities) {
                const entityTerm = _searchedTermsForEntities[i]
                terms += entityTerm
                if (i < _searchedTermsForEntities.length - 1) {
                    terms += '&'
                }
            }
        }
        return terms
    }

    filter.serialize = function () {
        return {
            entities: filter.allFilteredEntitiesIds(),
            aggrEntities: filter.serializeFilteredEntitiesAggr(),
            termsForEntities: filter.searchedTermsForEntities(),
            termsForRelationships: filter.searchedTermsForRelationships()

        }
    }

    return filter
}