export default function trackerManager(state) {
    var tracker = {}

    var _trackedEntities
    var _trackedAggrEntities
    var _trackedManualGroups
    var _trackedTerms

    // GENERAL METHODS
    tracker.init = function () {
        _trackedEntities = {}
        _trackedAggrEntities = {}
        _trackedManualGroups = {}
        _trackedTerms = []
        return tracker
    }


    // Tracking entities
    tracker.trackEntity = function (data, entity) {
        if (entity.id in _trackedEntities) {
            entity.isTracked = false
            delete _trackedEntities[entity.id]
        } else {
            entity.isTracked = true
            _trackedEntities[entity.id] = entity
        }
    }

    tracker.trackAggrEntity = function (data, entity, dimension) {
        if (entity.id in _trackedAggrEntities) {
            entity.isTracked = false
            delete entity.trackerAggregator
            delete _trackedAggrEntities[entity.id]
        } else {
            entity.isTracked = true
            dimension.optional = false
            entity.trackerAggregator = dimension
            _trackedAggrEntities[entity.id] = entity
        }
    }

    tracker.getTrackerAggregator = function (entityId) {
        if (_trackedAggrEntities[entityId]) return _trackedAggrEntities[entityId].trackerAggregator
    }

    tracker.trackManualGroup = function (data, entity) {
        if (entity.id in _trackedManualGroups) {
            entity.isTracked = false
            delete _trackedManualGroups[entity.id]
        } else {
            entity.isTracked = true
            _trackedManualGroups[entity.id] = entity
        }
    }

    tracker.trackedEntities = function () {
        return _trackedEntities
    }

    tracker.trackedAggrEntities = function () {
        return _trackedAggrEntities
    }

    tracker.trackedManualGroups = function () {
        return _trackedManualGroups
    }

    tracker.removeTrackedEntity = function (entityId) {
        if (_trackedEntities[entityId]) {
            _trackedEntities[entityId].isTracked = false
            delete _trackedEntities[entityId]
        }
        if (_trackedAggrEntities[entityId]) {
            _trackedAggrEntities[entityId].isTracked = false
            delete _trackedAggrEntities[entityId]
        }
        if (_trackedManualGroups[entityId]) {
            _trackedManualGroups[entityId].isTracked = false
            delete _trackedManualGroups[entityId]
        }
    }

    // Tracking Entities BY TERM
    tracker.trackTerm = function (text) {
        text = text.toLowerCase()
        if (_trackedTerms.indexOf(text) < 0) _trackedTerms.push(text)
    }

    tracker.removeTrackedTerm = function (text) {
        if (text === '') {
            return
        }
        const index = _trackedTerms.indexOf(text)
        if (index >= 0) {
            _trackedTerms.splice(index, 1)
        }
    }

    tracker.isTermTracked = function (term) {
        return _trackedTerms.indexOf(term) > -1
    }

    tracker.trackedTerms = function () {
        return _trackedTerms
    }

    tracker.resetTracker = function () {
        _trackedEntities = {}
        _trackedAggrEntities = {}
        _trackedManualGroups = {}
        _trackedTerms = []
    }

    // GETTERS
    tracker.isEntityTracked = function (entity) {
        return entity.isTracked || _trackedEntities[entity.id] !== undefined || _trackedManualGroups[entity.id] !== undefined || entity.aggregated_nodes.some(n => tracker.isEntityTracked(n))
    }

    tracker.allTrackedEntitiesIds = function () {
        var res = []
        for (let entityId in _trackedEntities) {
            res.push(entityId)
        }
        return res
    }

    tracker.allTrackedAggrEntitiesIds = function () {
        var res = []
        for (let entityId in _trackedAggrEntities) {
            res.push(entityId)
        }
        return res
    }

    tracker.serializeTrackedEntitiesAggr = function () {
        var res = []
        for (let entityId in _trackedAggrEntities) {
            const aggregator = _trackedAggrEntities[entityId].trackerAggregator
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

    tracker.allTrackedManualGroupsIds = function () {
        var res = []
        for (let entityId in _trackedManualGroups) {
            res.push(entityId)
        }
        return res
    }

    tracker.serialize = function () {
        return {
            entities: tracker.allTrackedEntitiesIds(),
            aggrEntities: tracker.serializeTrackedEntitiesAggr(),
            manualGroups: tracker.allTrackedManualGroupsIds(),
            terms: tracker.trackedTerms()
        }
    }

    return tracker
}