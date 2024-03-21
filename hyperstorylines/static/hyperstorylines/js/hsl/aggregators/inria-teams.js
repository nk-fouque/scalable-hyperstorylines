import hierarchicalAggregator from './hierarchical.js'

export default function iriaTeamsAggregator() {
    const levels_names = {
        aggr_article: 'Article',
        aggr_person: 'Person',
        aggr_team: 'Inria Team',
        aggr_center: 'Inria Center',
        aggr_category: 'Professional Category',
        aggr_theme: 'Thème de Recherche',
        aggr_domain: 'Domaine de Recherche'
    }

    const _typeEntity = 'authFullName_s'
    const aggregator = hierarchicalAggregator().init(_typeEntity, levels_names)
    aggregator.ignoredLevels = function () {
        return ['aggr_article', 'aggr_person']
    }
    return aggregator
}