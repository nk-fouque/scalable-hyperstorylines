from .aggregator import HypergraphAggregator


class HypergraphInriaTeamAggregator(HypergraphAggregator):

    def __init__(self, hyp):
        levels = {'aggr_article': 'Article',
                  'aggr_person': 'Person',
                  'aggr_team': 'Inria Team',
                  'aggr_center': 'Inria Center',
                  'aggr_category': 'Professional Category',
                  'aggr_theme': 'Thème de recherche',
                  'aggr_domain' : 'Domaine de recherche'}
        entity_type = 'authFullName_s'
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_article', 'aggr_person']

    def aggregate_element(self, elto, aggr_level):
        name = elto['name']
        if aggr_level in self.ignored_levels():
            return name
        else:
            # try:
            #     a_person = InriaPeople.objects.get(name=name)
            # except InriaPeople.DoesNotExist as err:
            #     # return 'NOT AGGR ' + name
            #     return 'NOT AGGR ' + aggr_level
            # except InriaPeople.MultipleObjectsReturned as err:
            #     # TODO : Handle when city is not unique in db
            #     # print('Warning: City {} not unique'.format(name))
            #     a_person = InriaPeople.objects.filter(name=name)[0]
            # if aggr_level == 'aggr_team':
            #     return a_person.team
            # if aggr_level == 'aggr_theme':
            #     return a_person.theme
            # if aggr_level == 'aggr_domain':
            #     return a_person.domain
            # elif aggr_level == 'aggr_center':
            #     return a_person.center
            # elif aggr_level == 'aggr_category':
            #     return a_person.category
            # else:
            #     return 'NOT LEVEL ' + name
            return name
