import argparse
import datetime
import json
import os
import re
import traceback
from urllib.parse import quote_plus

import requests
from rdflib import Graph, Literal, RDFS, URIRef
from tqdm import tqdm

from hal_xml_to_rdf import prefixes, iri

MEMORY = set()
MEMORY_NAME_KEY = dict()
MEMORY_COUNTRY_KEY = dict()
MEMORY_COUNTRY_NAME = dict()

RATE_LIMIT_REACHED = {
    'api': False,
    'rdf': False,
}

IGNORE_CITIES = {
    '',
    'unknown',
    'virtual',
    'online streaming',
    'remote due to covid-19',
    '~',
    'visioconférence',
    'not held due to covid',
    'due to covid',
    'published',
    'no address',
    'covid-19',
    'lieu non indiqué',
    'na',
    'online everywhere'
}

KEYWORDS_REMOVE = [
    'virtuel',
    'virtually',
    'virtual',
    'virtua',
    'vrtual',
    'vitual',
    'vitrtual',
    'vituel',
    'vitruel',
    'hybrid',
    'visio',
    'event',
    'online',
    'on-line',
    'inria',
    'conference',
    'france',
    'distanciel',
    'chu',
    'chru'
]

FIX_CITIES = {
    'aahrus': 'aarhus',
    'aberythswyth': 'aberystwyth',
    'agay roches rouges, var': 'agay',
    'agios konstantinos, samos island': 'agios konstantinos',
    'skåvsjöholm': 'akersberga',
    'westin alexandria old town': 'alexandria',
    'anacarpi, capri island': 'anacapri',
    'anissiras, crete': 'anissaras',
    'bourabay': 'astana',
    'demokritos - athènes': 'athens',
    'athenes, ga': 'athens ga',
    'fairmont austin': 'austin',
    "co-located with sc'15, austin texas": 'austin',
    "l'escandille": 'autrans',
    'autran': 'autrans',
    'nad honef': 'bad honnef',
    'banff international research station, banff': 'banff',
    'bengalore': 'bangalore',
    'barcelonna': 'barcelona',
    'bacelone': 'barcelona',
    'barcelana': 'barcelona',
    'barcelonette': 'barcelonnette',
    'basque coast, bayonne': 'bayonne',
    'beiing': 'beijing',
    'belo honrizonte': 'belo horizonte',
    'bangaluru': 'bengaluru',
    'bengalaru': 'bengaluru',
    'bento-conçalves': 'bento gonçalves',
    'berleley/oakland, california': 'berkeley',
    'superbesse': 'besse-et-saint-anastaise',
    'superbesse, puy-de-dôme': 'besse-et-saint-anastaise',
    'bethesda, washigton dc': 'bethesda',
    'bhubanesvar': 'bhubaneswar',
    'bhubaneshwar': 'bhubaneswar',
    'bigsky': 'big sky',
    'birmimgham': 'birmingham',
    'blommington': 'bloomington',
    'bol, brač': 'bol',
    'bol, brac': 'bol',
    'format': 'bonn',
    'université de bordeaux, campus victoire': 'bordeaux',
    'bosoton': 'boston',
    'boumedrès': 'boumerdès',
    'montserrat': 'brades',
    'brasilia': 'brasília federal district',
    'brasília': 'brasília federal district',
    'chauvigny (brest)': 'brest',
    'brno, tchèque': 'brno',
    'brugesonline': 'bruges',
    'brusells': 'brussels',
    'bruxelle': 'bruxelles',
    'université libre de bruxelles, campus du solbosch': 'bruxelles',
    'budapast': 'budapest',
    'budapest, hongary': 'budapest',
    'buenos aeres': 'buenos aires',
    'bueons aires': 'buenos aires',
    'burlingname': 'burlingame',
    'cagliary': 'cagliari',
    'calgliari': 'cagliari',
    'cambrige': 'cambridge',
    'cambridge, massachussets': 'cambridge MA',
    'mit media lab': 'cambridge MA',
    'cappadocia, turquey': 'cappadocia',
    'carthagena de india': 'cartagena',
    'cartagenas de indias': 'cartagena',
    'cartegena de indias': 'cartagena',
    'castellamare di stabi': 'castellamare di stabia',
    'cy cergy-paris university': 'cergy',
    'ceské-budejovic, république tchèque': 'ceské budějovice',
    'chambon_sur_lac': 'chambon sur lac',
    'champs sur marme': 'champs sur marne',
    'chania, crete. 3-5 june 2009': 'chania',
    'chattanooga, th': 'chattanooga tn',
    'chicago & virtual': 'chicago',
    'chichillianne': 'chichilianne',
    'clermont ferrant': 'clermont-ferrand',
    'clermon-ferrand': 'clermont-ferrand',
    'clermond-ferrand': 'clermont-ferrand',
    'cluje napoca': 'cluj-napoca',
    'coorado springs': 'colorado springs',
    'colombus oh': 'columbus oh',
    'colombus, ohio': 'columbus oh',
    'greater columbus convention center in columbus, ohio.': 'columbus oh',
    'compiègne/paris': 'compiègne',
    'coppenhagen': 'copenhagen',
    'deajeon': 'daejeon',
    'davis': 'davis california',
    'deft': 'delft',
    'der haague': 'den haag',
    'fort collins, denver': 'denver',
    'dolgoproudny': 'dolgoprudny',
    'dubrovnic': 'dubrovnik',
    'dubrovnick': 'dubrovnik',
    'edinbourg': 'edinburgh',
    'edinbourg, ecosse': 'edinburgh',
    'edinbourgh': 'edinburgh',
    'eindhoeven': 'eindhoven',
    'eschalzette': 'esch-sur-Alzette',
    'ruhr metropolis': 'essen',
    'morocco': 'fes',
    'florianapolis': 'florianopolis',
    'fredericksburg, virgina': 'fredericksburg virginia',
    'freibourg': 'freiburg',
    'villa clythia de fréjus': 'fréjus',
    'r ladies gaborone and pydata botswana': 'gaborone',
    'gaithersberg': 'gaithersburg',
    'gaithersburgh': 'gaithersburg',
    'padjelanta national park': 'gallivare',
    'gezbe': 'gebze',
    'geirangen': 'geiranger',
    'genoa (virtual)': 'genoa (virtual)',
    'gérarmer': 'gérardmer',
    'gettysburg': 'gettysburg pennsylvania',
    'vicinity of giessen': 'giessen',
    'gif-sur-ivette': 'gif-sur-yvette',
    'gothenbourg': 'gothenburg',
    'granada': 'granada spain',
    'autrans-grenboble': 'grenoble',
    'grenobe': 'grenoble',
    'groninguen': 'groningen',
    'grogningen': 'groningen',
    'gunagzhou': 'guangzhou',
    'guidel-plages': 'guidel',
    'guidel plages': 'guidel',
    'guimares': 'guimaraes',
    'guimaeres': 'guimaraes',
    'gwangiu': 'gwangju',
    'gwangju, corée': 'gwangju',
    'gyeongyu': 'gyeongju',
    'yassmine hammamet': 'hammamet',
    'yasma version hammamet': 'hammamet',
    'hangzou': 'hangzhou',
    'vietnam': 'hanoi',
    'viet nam': 'hanoi',
    'heijden': 'heijen',
    'helsiinki': 'helsinki',
    'helsinski': 'helsinki',
    'heracklion': 'heraklion',
    'hersounisos': 'hersonissos',
    'hersonissos, crete island': 'hersonissos',
    'herkonissos, crête': 'hersonissos',
    'herkonissos': 'hersonissos',
    'hersonssisos crete': 'hersonissos',
    'hernissios, crete': 'hersonissos',
    'hochiminh city': 'ho chi minh city',
    'honk kong / hybrid': 'hong kong',
    'honk kong': 'hong kong',
    'hong-kong': 'hong kong',
    'honololu, hawaii': 'honolulu',
    'honololu': 'honolulu',
    'waikoka, hawai': 'honolulu',
    'island of hvar': 'hvar',
    'hyberabad': 'hyderabad',
    'hydarabat': 'hyderabad',
    'srebrno jezero': 'hyderabad',
    'idrbt, hyderabad': 'hyderabad',
    'giens peninsula, hyères': 'hyères',
    'ixia-ialyssos': 'ialysos',
    'irivine': 'irvine',
    'jeju, korea': 'jeju city',
    'jeju island, korea': 'jeju city',
    'high1 resort': 'jeongseon',
    'jyvâskylä': 'jyvaskyla',
    'mauii': 'kahului',
    'mauii, hawaii': 'kahului',
    'shonan village centre': 'kamakura',
    'kansa city, mo': 'kansas city mo',
    'bhubaneswar, kantabada': 'kantbada',
    'kantabada': 'kantbada',
    'kaoshiung': 'kaohsiung',
    'kaoshiung, taiwan': 'kaohsiung',
    'kauna big island, hawaii': 'kaunaoa',
    'kerkennah island': 'kerkennah islands',
    'bodenseeforum': 'konstanz',
    'island of kos, greece': 'kos',
    'kota kinabal': 'kota kinabalu',
    'crakow': 'krakow',
    'kuala lampur': 'kuala lumpur',
    'cyprus': 'larnaca',
    'lacarna': 'larnaca',
    'larrnaca': 'larnaca',
    'larcana': 'larnaca',
    'aboard royal caribbean liberty of the seas, sailing from ford lauderdale florida': 'lauderdale fl',
    'aboard royal caribbean liberty of the seas, sailing from ford lauderdale, florida': 'lauderdale fl',
    'bernoulli centre, epfl, lausanne': 'lausanne',
    'le bois-plage-en-ré, île de ré': 'le bois-plage-en-ré',
    'domaine du port-aux-rocs, le croisic': 'le croisic',
    'schloss seggau, leibnitz': 'leibnitz',
    'lemessos': 'lemesos',
    'les karelis': 'les karellis',
    'levi ski resort': 'levi',
    'leberec': 'liberec',
    'lisbo': 'lisboa',
    'lsbonne': 'lisbonne',
    'ljulbjana': 'ljubljana',
    'ljubana': 'ljubljana',
    'ljubliana': 'ljubljana',
    'ljlubljana': 'ljubljana',
    'logrono la riora': 'logrono',
    'londre': 'londres',
    'los angleles': 'los angeles',
    'los ageles': 'los angeles',
    'loughborough university': 'loughborough',
    'lubenaü': 'lubbenau',
    'licerne': 'lucerne',
    'luoton': 'luton',
    'luxembourg': 'luxembourg city',
    'luxembourgh': 'luxembourg city',
    'luxem bourg': 'luxembourg city',
    'lingby': 'lyngby',
    'université lumière - lyon 2': 'lyon',
    'macau sar': 'macao',
    'macao sar': 'macao',
    'madeire': 'madeira',
    'maldives': 'male',
    'mayotte': 'mamoudzou',
    'marrakesh': 'marrakesh city',
    'marrackech': 'marrakesh city',
    'marakkech': 'marrakesh city',
    'marakech': 'marrakesh city',
    'marseille (cirm, centre international de rencontres mathématiques)': 'marseille',
    'cirm - marseille': 'marseille',
    'cirm – centre international de rencontres mathématiques, marseille': 'marseilles',
    'deakin university, melbourne, vic, australia': 'melbourne',
    'merlbourne': 'melbourne',
    'mebourne': 'melbourne',
    "m'erida city": 'merida',
    'monbonnot-saint-martin': 'montbonnot',
    'monbonnot': 'montbonnot',
    'engineering school, montevideo': 'montevideo',
    'allerton park and retreat center, monticello il': 'monticello il',
    'allerton park, monticello illinois': 'monticello il',
    'allerton park, monticello, illinois': 'monticello il',
    'montr&#233;al': 'montreal',
    'moutain view': 'mountain view california',
    'german heart center, munich': 'munchen',
    'navaisha': 'naivasha',
    'naumur': 'namur',
    'nancy / la bresse': 'nancy',
    "nanjing and tai'an": 'nanjing',
    'new orelans': 'new orleans',
    'brooklynn': 'new york city',
    'cold spring harbour': 'new york city',
    'syracuse university, nys, usa': 'new york city',
    'new-orleans, lousiane': 'new-orleans',
    'new castle upon tyne': 'newcastle upon tyne',
    'jiuzhaigou valley': 'ngawa',
    'naigara falls': 'niagara falls',
    'nice-sophia antipolis': 'nice',
    'niceantibes': 'nice',
    'université nice sophia antipolis, nice': 'nice',
    'nice  sophia-antipolis': 'nice',
    'n\\^ımes, france': 'nimes',
    'niteroi, universidade federal fluminense': 'niteroi',
    'noorwukerhout': 'noordwijkerhout',
    'notthingham': 'nottingham',
    'notwill': 'nottwil',
    'novisad': 'novi sad',
    'novosibrisk': 'novosibirsk',
    'nüremberg': 'nuremberg',
    'squaw valley, lake tahoe': 'olympic valley ca',
    'orlando, florioda': 'orlando florida',
    'ouagadoudou': 'ouagadougou',
    'padderborn': 'paderborn',
    'padjelanta national park in laponia': 'padjelanta national park',
    'paredes de coures': 'paredes de coura',
    'institut henri poincaré, paris': 'paris',
    'ensta paristech': 'paris',
    'institut du cerveau, paris': 'paris',
    'ensta paris': 'paris',
    'auditorium marie curie cnrs': 'paris',
    'université paris cité': 'paris',
    'paris – aubervilliers': 'paris',
    'caltech, pasadena': 'pasadena',
    'perros-guirrec': 'perros-guirec',
    'perrugia': 'perugia',
    'saint-martin': 'philipsburg',
    'scottish highlands, pitlochry': 'pitlochry',
    'plenz': 'plzen',
    'guadeloupe': 'pointe-à-pitre',
    'porto del gado': 'ponta delgada',
    'port jefferson, n.y.': 'port jefferson ny',
    'mauritius': 'port louis',
    'trinidad': 'port of spain',
    'porto allegre': 'porto alegre',
    'potoroz': 'portoroz',
    'pragues': 'prague',
    'praque': 'prague',
    'prague, tchèque': 'prague',
    'kraków-przegorzay': 'przegorzały',
    'punta sampieri, 97010 scicli, sicile': 'punta sampieri',
    'lac beaufort, québec city': 'québec city',
    'quito - îles galápagos': 'quito',
    'shinfield park': 'reading berkshire',
    'saskatchewan': 'regina',
    'reyjavik': 'reykjavik',
    'reyjkavik': 'reykjavík',
    'rio de jaineiro': 'rio de janeiro',
    'rio de janerio': 'rio de janeiro',
    'vitrocentre romont': 'romont',
    'ca tron di roncade': 'roncade',
    'rocquebrune cap-martin': 'roquebrune-cap-martin',
    'roskilde university': 'roskilde',
    "s'hertogenbosc": 's-Hertogenbosch',
    'sarrebrueck': 'saarbrucken',
    'ens paris-saclay': 'saclay',
    'tao,  saclay': 'saclay',
    'edf lab paris saclay': 'saclay',
    'orsay, saclay': 'saclay',
    'saint―louis': 'saint louis',
    'saint médard d’excideuil': "saint-médard-d'excideuil",
    'saint rémy lès chevreuses': 'saint-rémy-lès-chevreuse',
    'cap hornu': 'saint-valery-sur-somme',
    'salamenque': 'salamanca',
    'salk lake city': 'salt lake city',
    'island of samos': 'samos',
    'san franscisco, ca': 'san francisco',
    'san franscisco': 'san francisco',
    'sa~o-paulo, brazil': 'sao paulo',
    'são sabastião': 'são sebastião',
    'saskatook': 'saskatoon',
    'hybrid': 'seattle washington + online',
    'schloss seggau': 'seggauberg',
    "seignosse 'les tuquets": 'seignosse',
    'hanyang university, seoul korea': 'seoul',
    'institute of mathematics of seville': 'sevilla',
    'sieldce': 'siedlce',
    'certosa di pontignano, siena': 'siena',
    'biopolis': 'singapore',
    'singapoore': 'singapore',
    'sinapore': 'singapore',
    'sint-michielgestel': 'sint-michielsgestel',
    'skpoje': 'skopje',
    'sabhal mor ostaig, isle of skye': 'sleat',
    'sleat, isle of skye': 'sleat',
    'snow bird, utah, usa': 'snowbird utah usa',
    'saint petesbourg': 'st petersbourg',
    'saint perterbourg': 'st petersburg',
    'st peterbourg': 'st petersburg',
    'euler institute, st petersburg': 'st petersburg',
    'st petersbug': 'st petersburg',
    'saint-petersbourg,  florida': 'st petersburg florida',
    'stockhlom': 'stockholm',
    'stochkolm': 'stockholm',
    'stansbroug': 'strasbourg',
    'strasboug': 'strasbourg',
    'strabsourg': 'strasbourg',
    'strabourg': 'strasbourg',
    'starsbourg': 'strasbourg',
    "mofett field - etats-unis d'amérique": 'sunnyvale ca',
    'swanssea': 'swansea',
    'syndey, katoomba': 'sydney',
    'syndey': 'sydney',
    'sydeny': 'sydney',
    'syndney': 'sydney',
    'taipei, taiwan': 'taipei',
    'taiwan': 'taipei',
    'taipei taiwan': 'taipei',
    'taipee': 'taipei',
    'taipee, taïwan': 'taipei',
    'talinn': 'tallinn',
    'tampla, fl': 'tampa',
    'tampare': 'tampa',
    'tempere': 'tampere',
    'terragona': 'tarragona',
    'tetuan-chefchaouen': 'tetouan',
    'thesaloniki': 'thessaloniki',
    'thessalokini': 'thessaloniki',
    'thessalonik': 'thessaloniki',
    'thessalonic': 'thessaloniki',
    'kaust': 'thuwal',
    'telemcen': 'tlemcen',
    'toronto virtual': 'toronto',
    'totonto': 'toronto',
    'touluse': 'toulouse',
    'seeon abbey': 'traunstein',
    'burg reichenstein – trechtingshausen': 'trechtingshausen',
    'gregynog': 'tregynon',
    'gregynog, wales, uk': 'tregynon',
    'trigor': 'trogir',
    'trindheim': 'trondheim',
    'tunis': 'tunis capital of tunisia',
    'u. of chiapas, tuxtla gutiérrez': 'tuxtla gutiérrez',
    'umeä': 'umeå',
    'pennstate': 'university park pennsylvania',
    'sofia antipolis': 'valbonne',
    'valence, ejcp 2023': 'valence',
    'malta': 'valetta',
    'malte': 'valetta',
    'valladoid': 'valladolid',
    'held in conjunction with the acm conference on human factors in computing systems (chi), vancouver': 'vancouver',
    'vancoucer': 'vancouver',
    'vintimiglia': 'ventimiglia',
    'atherthon': 'ventimiglia',
    'vienna summer logic 2014': 'vienna',
    'villars-sur-oulon': 'villars-sur-ollon',
    'domaine de chalès': 'villemur-sur-Tarn',
    "villeneuse d'ascq": "villeneuve d'ascq",
    "villenueve d'asq": "villeneuve d'ascq",
    'villeurbane': 'villeurbanne',
    'via del mar': 'vina del mar',
    'dagstuhl castle': 'wadern',
    'schloss dagstuhl': 'wadern',
    'united states minor outlying islands': 'wake island',
    'varsaw': 'warsaw',
    'warso': 'warsaw',
    'warwik': 'warwick',
    'whashinton': 'washington dc',
    'washigton': 'washington dc',
    'washigton, d.c.': 'washington dc',
    'washignton dc': 'washington dc',
    'washinghton dc': 'washington dc',
    'washinghton, dc': 'washington dc',
    'washinghton': 'washington dc',
    'wahington': 'washington dc',
    'david r. cheriton school of computer science, waterloo, ontario': 'waterloo ontario',
    'weaton': 'wheaton',
    'curaçao': 'willemstad',
    'wùzburg': 'wurzburg',
    "xi'an, shaanx": 'xi an',
    'ystad saltsjöbad': 'ystad',
    'zaghreb': 'zagreb',
    'zinguichor': 'ziguinchor',
    'zurch': 'zurich',
}

FIX_COUNTRIES = {
    'hong kong': 'HK',
    'macau': 'MO',
    'macao': 'MO',
}


def geo_api_search(query, country=None, force_name=True, force_city=True):
    city = re.split(r'[(/\[]+', query)[0]
    if city in FIX_COUNTRIES:
        country = FIX_COUNTRIES[city]
    if country is None or country in ['und', 'ZZ', 'XX']:
        query_country = "&orderby=population"  # If no country defined, by default take biggest population
    else:
        query_country = "&countryBias=" + quote_plus(country)
    if force_city:
        feature_class = "&featureClass=P"
    else:
        feature_class = ""
    if force_name:
        search_predicate = "name"
    else:
        search_predicate = "q"

    url = f"http://api.geonames.org/search?{search_predicate}={quote_plus(city)}{query_country}{feature_class}&maxRows=1&type=json&username={USERNAME}"
    response = requests.get(url)
    text = response.text

    return json.loads(text)


def geo_api_get_country_uri(query, feature_code="PCLI"):
    url = f"http://api.geonames.org/search?name={query}&featureCode={feature_code}&maxRows=1&type=json&username={USERNAME}"
    response = requests.get(url)
    text = response.text
    res_dict = json.loads(text)
    try:
        return str(res_dict['geonames'][0]['geonameId'])
    except (IndexError, KeyError) as e:
        raise e
    except Exception as e:
        print(url)
        raise e


def clean_city(city_s):
    city = city_s.lower()
    city = re.sub(r'\(.*\)', '', city)
    city = re.sub(r'\[.*]', '', city)
    for word in KEYWORDS_REMOVE:
        city = city.replace(word, '')
    city = city.strip(' &/-«»,')
    return FIX_CITIES.get(city.strip(), city.strip())


def geo_property(g, doc, city_s, country, force_name=True, force_city=True):
    city = clean_city(city_s)

    key = city + '_' + str(country)

    if key not in MEMORY_NAME_KEY:
        if RATE_LIMIT_REACHED['api']:
            return False
        res_dict = geo_api_search(city, country, force_name, force_city)

        try:
            res_dict = res_dict['geonames']
            if len(res_dict) == 0:
                if force_name:
                    print(city_s, country, "Retry Relax", end=' ')
                    retry_success = geo_property(g, doc, city, country, force_name=False)
                    if retry_success:
                        print("Found with full search")
                    return retry_success
                elif country is not None:
                    print(city_s, country, "Retry Without Country", end=' ')
                    retry_success = geo_property(g, doc, city, None, force_name=False)
                    if retry_success:
                        none_key = city + '_None'
                        MEMORY_NAME_KEY[key] = MEMORY_NAME_KEY[none_key]
                        MEMORY_COUNTRY_KEY[key] = MEMORY_COUNTRY_KEY[none_key]
                        print("Found without country")
                    return retry_success
                elif force_city:
                    print(city_s, country, "Retry Not a City", end=' ')
                    retry_success = geo_property(g, doc, city, None, force_name=False, force_city=False)
                    if retry_success:
                        print("Found but Not a City")
                    return retry_success
                else:
                    print(city_s, country, "No City Found")
                    return False
            else:
                res_dict = res_dict[0]
                city_uri = "https://sws.geonames.org/" + str(res_dict['geonameId']) + '/'
                country_name = res_dict['countryName']
                if country_name in MEMORY_COUNTRY_NAME:
                    country_uri = MEMORY_COUNTRY_NAME[country_name]
                else:
                    try:
                        country_uri = "https://sws.geonames.org/" + geo_api_get_country_uri(country_name) + '/'
                        MEMORY_COUNTRY_NAME[country_name] = country_uri
                    except IndexError:
                        try:
                            country_uri = "https://sws.geonames.org/" + geo_api_get_country_uri(country_name,
                                                                                                "PCLS") + '/'
                            MEMORY_COUNTRY_NAME[country_name] = country_uri
                        except IndexError:
                            try:
                                country_uri = "https://sws.geonames.org/" + geo_api_get_country_uri(country_name,
                                                                                                    "PCLD") + '/'
                                MEMORY_COUNTRY_NAME[country_name] = country_uri
                            except IndexError:
                                return False

                MEMORY_NAME_KEY[key] = city_uri
                MEMORY_COUNTRY_KEY[key] = country_uri

        except Exception as e:
            if "the hourly limit" in str(res_dict):
                print('API Rate Limit reached. ' + doc + ' ' + city + ' ' + str(country))
                RATE_LIMIT_REACHED['api'] = True
            else:
                print(doc + ' ' + city + ' ' + str(country))
                print(str(type(e)) + str(e))
                print(res_dict)
                traceback.print_exc()
            return False

    else:
        city_uri = MEMORY_NAME_KEY[key]
        country_uri = MEMORY_COUNTRY_KEY[key]

    if city_uri not in MEMORY:
        if not RATE_LIMIT_REACHED['rdf']:
            city_about = requests.get(city_uri + 'about.rdf')
            try:
                g.parse(data=city_about.text, format="xml")
                MEMORY.add(city_uri)
            except Exception as e:
                if "the hourly limit" in city_about.text:
                    print('Rate Limit (rdf) reached : ' + city_uri)
                    RATE_LIMIT_REACHED['rdf'] = True
                if "!DOCTYPE html" in city_about.text:
                    print('could not find rdf : ', city_uri + 'about.rdf')
                else:
                    print(type(e), e)
                    print(city_uri + 'about.rdf')
                    print(city_about.text)
                    raise e

    if country_uri not in MEMORY:
        if not RATE_LIMIT_REACHED['rdf']:
            country_about = requests.get(country_uri + 'about.rdf')
            try:
                g.parse(data=country_about.text, format="xml")
                MEMORY.add(country_uri)
            except Exception as e:
                if "the hourly limit" in country_about.text:
                    print('Rate Limit (rdf) reached :', country_uri)
                    RATE_LIMIT_REACHED['rdf'] = True
                if "!DOCTYPE html" in country_about.text:
                    print('could not find rdf : ', country_uri + 'about.rdf')
                else:
                    print(str(type(e)), e)
                    print(country_uri + 'about.rdf')
                    print(country_about.text)
                    raise e

    g.add((URIRef(doc), iri(g, 'city_gn'), URIRef(city_uri)))
    return True


def handle_geo_conferences(g_in, g_out):
    q = f"""SELECT DISTINCT ?s ?city ?country ?confG WHERE {{ 
    ?s {'<' + iri(g_in, 'city_s') + '>'} ?city. 
    OPTIONAL {{
        ?s {'<' + iri(g_in, 'country_s') + '>'} ?country.
        FILTER NOT EXISTS {{
            ?s {'<' + iri(g_in, 'country_s') + '>'} ?othCount. 
            FILTER (?country != ?othCount)
            }}
        }} 
    OPTIONAL {{ ?s <http://hyperstorylines.com/hal/rdf#conferenceGroup> ?confG. }}
    }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        city = binding['city']['value'].lower()
        if city in IGNORE_CITIES:
            continue
        if 'confG' in binding:  # That means the conf comes from revconf so we have to clean the location string to keep only city for those that have the country in the string
            city_split = city.split(',')[:-1]
            if len(city_split) > 0:
                city = ','.join(city_split)
        if 'country' in binding:
            country = binding['country']['value'].upper()
        else:
            country = None
        try:
            geo_property(g_out, doc_uri, city, country)
        except Exception as e:
            print(type(e))
            print(e)
            traceback.print_exc()
            print(binding)
            break


def handle_geo_structures(g_in, g_out):
    q = f"""SELECT DISTINCT ?s ?address ?country ?l WHERE {{ 
        ?s {'<' + iri(g_in, 'addressCountry') + '>'} ?country. 
        OPTIONAL {{
        {{?s rdfs:label ?l.}} UNION {{?s skos:altLabel ?l.}}
        FILTER (CONTAINS(LCASE(STR(?l)), "["))
        }} 
        OPTIONAL {{
        ?s {'<' + iri(g_in, 'address') + '>'} ?address.
        }}
        }}"""
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        if 'country' in binding:
            country = binding['country']['value']
        else:
            country = None
        if 'l' in binding:
            label = binding['l']['value']
            rgx = re.findall(r'\[(.*?)]', label)
            for city in rgx:
                geo_property(g_out, doc_uri, city, country)
        elif 'address' in binding:
            address = binding['address']['value']
            rgx = re.findall(r'(\d\d\d\d\d)]', address)
            for postal_code in rgx:
                geo_property(g_out, doc_uri, postal_code, country, force_name=False)


def set_label(g):
    q = """SELECT DISTINCT ?f ?name WHERE { ?f gn:name ?name}"""
    res = json.loads(g.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        uri = binding['f']['value']
        name = binding['name']['value']
        g.add((URIRef(uri), RDFS.label, Literal(name)))


def remove_documents(g):
    q = """DELETE {?d ?p ?o} WHERE {?d a foaf:Document. ?d ?p ?o.}"""
    g.update(q)
    g.commit()


def reload_memory(graph, memory_file):
    q = f"""SELECT DISTINCT ?feature WHERE {{ 
        ?feature a gn:Feature. 
        }}"""
    res = json.loads(graph.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        feature_uri = binding['feature']['value']
        MEMORY.add(feature_uri)

    with open(memory_file, 'r') as f:
        MEMORY_RELOAD = json.load(f)
        for i in MEMORY_RELOAD['city']:
            MEMORY_NAME_KEY[i] = MEMORY_RELOAD['city'][i]
        for i in MEMORY_RELOAD['country']:
            MEMORY_COUNTRY_KEY[i] = MEMORY_RELOAD['country'][i]
        for i in MEMORY_RELOAD['country_name']:
            MEMORY_COUNTRY_NAME[i] = MEMORY_RELOAD['country_name'][i]


def main(input_file, output_file, memory_file):
    print("Loading RDF...")
    g = Graph()
    g.parse(input_file)
    print("Loaded")

    g_out = Graph()
    if os.path.isfile(memory_file):
        print("Reloading OUTPUT RDF...")
        g_out.parse(output_file, format="turtle")
        print("Reloading MEMORY...")
        reload_memory(g_out, memory_file)
        print("Reloaded", len(MEMORY), "Features.", len(MEMORY_NAME_KEY), "City-Country Pairs.")
    else:
        prefixes(g_out)

    handle_geo_conferences(g, g_out)
    handle_geo_structures(g, g_out)

    set_label(g_out)
    remove_documents(g_out)

    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")
    with open(memory_file, 'w') as f:
        json.dump({'city': MEMORY_NAME_KEY, 'country': MEMORY_COUNTRY_KEY, 'country_name': MEMORY_COUNTRY_NAME}, f)
    print(len(MEMORY), MEMORY)


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Expand the RDF TTL graph with information from outside sources')
    arg_parser.add_argument('-in', dest='input_file', default='inria_hal_xml.ttl', help='input rdf file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal_xml_expand_geo.ttl', help='output rdf file')
    arg_parser.add_argument('-mem', dest='memory_file', default='memory.json',
                            help='output memory file to resume from previous runtime')
    arg_parser.add_argument('-usr', dest='username', help='Geonames API username')
    args = arg_parser.parse_args()
    print("""WARNING : This script is for development purpose. 
    It makes assumptions that can introduce errors in the dataset. 
    Not to be used in a real knowledge base that is supposed to represent only true data.""")
    now = datetime.datetime.now()
    print(now)

    input_file = args.input_file
    output_file = args.output_file
    memory_file = args.memory_file
    USERNAME = args.username

    main(input_file, output_file, memory_file)
