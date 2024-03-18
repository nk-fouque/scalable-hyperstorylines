from .aggregator import HypergraphAggregator
from hyperstorylines.models import InriaPeople


class HypergraphInriaTeamAggregator(HypergraphAggregator):

    def __init__(self, hyp):
        levels = {'aggr_article': 'Article',
                  'aggr_person': 'Person',
                  'aggr_team': 'Inria Team',
                  'aggr_center': 'Inria Center',
                  'aggr_category': 'Professional Category'}
        entity_type = 'authFullName_s'
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_article', 'aggr_person']

    def aggregate_element(self, elto, aggr_level):
        name = elto['name']
        if aggr_level in self.ignored_levels():
            return name
        else:
            try:
                a_city = InriaPeople.objects.get(name=name)
            except InriaPeople.DoesNotExist as err:
                # return 'NOT AGGR ' + name
                return 'NOT AGGR ' + aggr_level
            except InriaPeople.MultipleObjectsReturned as err:
                # TODO : Handle when city is not unique in db
                # print('Warning: City {} not unique'.format(name))
                a_city = InriaPeople.objects.filter(name=name)[0]
            if aggr_level == 'aggr_team':
                return a_city.team
            elif aggr_level == 'aggr_center':
                return a_city.center
            elif aggr_level == 'aggr_category':
                return a_city.category
            else:
                return 'NOT LEVEL ' + name
