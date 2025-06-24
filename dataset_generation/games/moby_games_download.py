import argparse
import json
from tqdm import tqdm
import environ

import requests

env = environ.Env()

API_KEY = env('MOBY_API_KEY')


def main(output_folder):
    url = "https://api.mobygames.com/v2/games"
    params = {
        "api_key": API_KEY,
        "platform": 203,
        "include": "game_id,title,description,developers,genres,moby_url,moby_score,platforms,publishers,release_date,  critic_score,player_score, alternate_titles,identifiers,ratings,tech_specs, credits,.",
    }
    headers = {
        'Accept': 'application/json'
    }
    max = 13000
    step = 10
    offset = 0

    with tqdm() as pbar:
        pbar.update(offset)
        while offset < max:
            params["offset"] = str(offset)
            params["limit"] = str(step)
            request = requests.get(url, params=params, headers=headers)
            # print(request.url)

            result = json.loads(request.text)
            # print(result)

            pbar.total = max
            pbar.update(step)
            pbar.refresh()

            for game in result['games']:
                game_id = game['game_id']
                with open(output_folder + '/' + str(game_id) + '.json', 'w') as f:
                    f.write(json.dumps(game))

            offset += step


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get games and people data from MobyGames')
    arg_parser.add_argument('-out', dest='output_folder', default='raw_data', help='folder for output JSON')
    args = arg_parser.parse_args()

    output_folder = args.output_folder

    main(output_folder)
