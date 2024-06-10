from .aggregator import HypergraphAggregator


class HypergraphLocationsAggregator(HypergraphAggregator):

    def __init__(self, hyp):
        levels = {'aggr_article': 'Article',
                  'aggr_city': 'City',
                  'aggr_region': 'Region',
                  'aggr_country': 'Country'}
        entity_type = 'locations'
        super().__init__(hyp, levels, entity_type)

    def ignored_levels(self):
        return ['aggr_article', 'aggr_city']

    def aggregate_element(self, elto, aggr_level):
        name = elto['name']
        if aggr_level in self.ignored_levels():
            return name
        else:
            # try:
            #     a_city = City.objects.get(name=name)
            # except City.DoesNotExist as err:
            #     return 'NOT AGGR ' + name
            # except City.MultipleObjectsReturned as err:
            #     # TODO : Handle when city is not unique in db
            #     # print('Warning: City {} not unique'.format(name))
            #     a_city = City.objects.filter(name=name)[0]
            # if aggr_level == 'aggr_region':
            #     return a_city.region
            # elif aggr_level == 'aggr_country':
            #     return a_city.country
            # else:
            #     return 'NOT LEVEL ' + name
            return name
