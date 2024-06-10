export default function filterManager() {
    var filter = {}
    var _filterActive
    var _filteredEntities
    var _filteredAggrEntities
    var _searchedTermsForRelationships
    var _searchedTermsForEntities

    // GENERAL METHODS
    filter.init = function () {
        _filterActive = false
        _filteredEntities = {}
        _filteredAggrEntities = {}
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

    // FILTER BY CLICKING
    filter.filterByEntity = function (data, entity) {
        if (entity.isFake) {
            return data.filterByEntity(entity.name.substring(0, 7))
        }
        if (entity.aggr) {
            if (entity.id in _filteredAggrEntities) {
                entity.isFiltered = false
                delete _filteredAggrEntities[entity.id]
            } else {
                entity.isFiltered = true
                _filteredAggrEntities[entity.id] = entity
            }
        } else {
            if (entity.id in _filteredEntities) {
                entity.isFiltered = false
                delete _filteredEntities[entity.id]
            } else {
                entity.isFiltered = true
                _filteredEntities[entity.id] = entity
            }
        }
        filter.updateFilterActive()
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

    // SEARCH ENTITTIES BY TEXT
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

    return filter
}