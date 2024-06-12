import os
import argparse
import requests
from bs4 import BeautifulSoup, Doctype
import json

UR_LIST = ["Rennes", "Saclay"]
FIELDS_TO_SQUEEZE = ['title_s', 'abstract_s']
FIELDS_RENAME = {
    'publicationLocation_s': 'locations'
}


def get_url(year=2023, team=None):
    if team is None:
        return 'https://radar.inria.fr/archive/{}'.format(year)
    else:
        if team.lower() == 'tao' and year < 2017:
            team = 'tau'
        else:
            team = team.lower()
    return 'https://radar.inria.fr/rapportsactivite/RA{}/{}/{}.xml'.format(year, team, team)


def get_team_urls(year):
    homepage_url = get_url(year)
    homepage = requests.get(homepage_url)
    soup = BeautifulSoup(homepage.text, features="lxml")
    tags = soup.select('a.report-format-link[href]')
    urls = [t['href'] for t in tags if t['href'].endswith('.xml')]
    return urls


def get_members_for_year(year, team_name):
    url = get_url(year, team_name)
    team_page = requests.get(url)
    soup = BeautifulSoup(team_page.text, 'xml')
    doctype = [item for item in soup.contents if isinstance(item, Doctype)]
    if 'html' in doctype:
        return []
    members = []
    for member in soup.find('team').findAll('person'):
        name = member.find('firstname').text + ' ' + member.find('lastname').text
        category = member.find('categoryPro').text
        m = {
            'name': name,
            'categoryPro': category
        }
        members.append(m)
    return members


def get_team_members(team_name, from_year, to_year):
    team_members = {}
    for year in range(from_year, to_year + 1):
        members = get_members_for_year(year, team_name)
        for member in members:
            team_members[member['name']] = member
    return team_members


def hal_request_parameters(team_name, from_year, to_year):
    response_fields = ['docid', 'submittedDate_s', 'releasedDate_s', 'title_s', 'abstract_s', 'label_s',
                       'authFullName_s', 'rteamStructAcronym_s',
                       'keyword_s',  'acm_s', 'acm2012_s', 'domain_s',
                       'conferenceTitle_s', 'conferenceStartDate_s', 'conferenceEndDate_s', 'publisher_s',
                       'journalTitle_s', 'language_s', 'city_s', 'country_s']
    return {
        'q': 'rteamStructAcronym_s:' + team_name,
        'wt': 'json',
        'rows': '1000',
        'fq': 'submittedDateY_i:[{} TO {}]'.format(from_year, to_year),
        'fl': ','.join(response_fields),
    }


def hal_query_url(team_name, from_year, to_year):
    base_url = 'https://api.archives-ouvertes.fr/search/?'
    parameters = hal_request_parameters(team_name, from_year, to_year)
    parameters_str = '&'.join([p + '=' + parameters[p] for p in parameters])
    return base_url + parameters_str


def fix_team_name(team_name, from_year, to_year):
    base_url = 'https://api.archives-ouvertes.fr/search/?'
    request_parameters = {
        'q': '*:*',
        'rows': '0',
        'fq': 'submittedDateY_i:[{} TO {}]'.format(from_year, to_year),
        'facet': 'true',
        'facet.field': 'rteamStructAcronym_s',
        'facet.contains.ignoreCase': 'true',
        'facet.contains': team_name,
    }
    parameters_str = '&'.join([p + '=' + request_parameters[p] for p in request_parameters])
    query_url = base_url + parameters_str
    response = requests.get(query_url)
    result = response.json()['facet_counts']
    fixed_name = result['facet_fields']['rteamStructAcronym_s'][0]
    return fixed_name


def post_process_articles(articles):
    for article in articles:
        for field in FIELDS_TO_SQUEEZE:
            if article.get(field, None) is not None:
                article[field] = article[field][0]
        for field in FIELDS_RENAME:
            if article.get(field, None) is not None:
                article[FIELDS_RENAME[field]] = article[field]
                del article[field]
    return articles


def get_team_articles(team_name, from_year, to_year, fixed=False):
    query_url = hal_query_url(team_name, from_year, to_year)
    response = requests.get(query_url)
    result = response.json()['response']
    if result['numFound'] == 0:
        if not fixed:
            fixed_name = fix_team_name(team_name, from_year, to_year)
            print("Fixed name {} to {}".format(team_name, fixed_name))
            return get_team_articles(fixed_name, from_year, to_year, True)
        else:
            print("Could not fix {}, no publications".format(team_name))

    articles = result['docs']
    articles = post_process_articles(articles)
    return articles


def main(from_year, to_year, file_teams, folder_articles):
    records = {ur: {} for ur in UR_LIST}
    articles = {}
    for u in get_team_urls(to_year):
        url = 'https://radar.inria.fr' + u
        team_page = requests.get(url)
        soup = BeautifulSoup(team_page.text, 'xml')

        ur = soup.find('UR').get('name')
        if ur in UR_LIST:
            team_name = soup.find('shortname').text
            records[ur][team_name] = {}
            print(team_name)
            theme = soup.find('theme-de-recherche').text
            domaine = soup.find('domaine-de-recherche').text
            keywords = []
            if soup.find('keywordsSdN') is not None:
                for kw in soup.find('keywordsSdN').findAll('term'):
                    keywords.append(kw.text)
            if soup.find('keywordsSecteurs') is not None:
                for kw in soup.find('keywordsSecteurs').findAll('term'):
                    keywords.append(kw.text)

            records[ur][team_name]['theme'] = theme
            records[ur][team_name]['domaine'] = domaine
            records[ur][team_name]['keywords'] = keywords

            records[ur][team_name]['members'] = get_team_members(team_name, from_year, to_year)
            team_articles = get_team_articles(team_name, from_year, to_year)
            for article in team_articles:
                articles[article['docid']] = article

    print('{} teams, {} articles'.format(sum([len(records[ur]) for ur in UR_LIST]), len(articles)))

    with open(file_teams, 'w+') as f:
        json.dump(records, f)
    for article_id in articles:
        with open('{}/{}.json'.format(folder_articles, article_id), 'w+') as f:
            json.dump(articles[article_id], f)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get publications from HAL for a list of UR.')
    arg_parser.add_argument('-from', dest='from_year', default=2008, help='first year (default: 2008)')
    arg_parser.add_argument('-to', dest='to_year', default=2023, help='last year (default: 2023)')
    arg_parser.add_argument('-ft', dest='file_teams', default='inria_teams_data.json', help='teams names file')
    arg_parser.add_argument('-fa', dest='folder_articles', default='inria-hal-articles', help='teams names file')
    args = arg_parser.parse_args()

    from_year = int(args.from_year)
    to_year = int(args.to_year)
    file_teams = args.file_teams
    folder_articles = args.folder_articles

    if not os.path.exists(folder_articles):
        os.makedirs(folder_articles)

    main(from_year, to_year, file_teams, folder_articles)
