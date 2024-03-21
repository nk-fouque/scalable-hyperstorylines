import json
from django.core.management.base import BaseCommand
from hyperstorylines.models import InriaPeople


def create_hierarchy():
    # LOAD CITIES
    teams_file_path = 'dataset_generation/inria-hal/inria_teams_data.json'
    with open(teams_file_path) as f:
        records = json.load(f)

    # def search_hierarchy(name):
    #     tmp = {}
    #
    #     # Finds the first person that matches full name
    #     for center_name in records:
    #         for team_name in records[center_name]:
    #             for person_name in records[center_name][team_name]:
    #                 if person_name == name:
    #                     person = records[center_name][team_name][person_name]
    #                     for field in person:
    #                         tmp[field] = person[field]
    #                     tmp['team'] = team_name
    #                     tmp['center'] = center_name
    #                     return tmp
    #
    #     # If nothing was found
    #     return None

    for center_name in records:
        for team_name in records[center_name]:
            theme = records[center_name][team_name]['theme']
            domain = records[center_name][team_name]['domaine']
            for person_name in records[center_name][team_name]['members']:
                person = records[center_name][team_name]['members'][person_name]
                new_person = InriaPeople(
                    name=person_name, team=team_name, center=center_name,
                    category=person['categoryPro'], theme=theme, domain=domain
                )
                new_person.save()


class Command(BaseCommand):
    def handle(self, **options):
        create_hierarchy()
