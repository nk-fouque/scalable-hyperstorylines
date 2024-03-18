import temporalAggregator from './temporal.js'
import defaultAggregator from './default.js'
import locationsAggregator from './locations.js'
import iriaTeamsAggregator from './inria-teams.js'


export default function aggregatorFactory(type) {
    if (type === 'time') {
        return temporalAggregator()
    } else if (type === 'locations') {
        return locationsAggregator()
    } else if (type === 'authFullName_s') {
        return iriaTeamsAggregator()
    } else {
        return defaultAggregator(type)
    }
}