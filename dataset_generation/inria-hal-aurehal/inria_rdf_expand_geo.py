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
MEMORY_COUNTRY = dict()

RATE_LIMIT = {
    'reached': False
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
]

FIX_CITIES = {
    'gregynog': 'tregynon',
    'deakin university, melbourne, vic, australia': 'melbourne',
    'lemessos': 'lemesos',
    'kaoshiung': 'kaohsiung',
    'bhubanesvar': 'bhubaneswar',
    'cagliary': 'cagliari',
    'clermont ferrant': 'clermont-ferrand',
    'buenos aeres': 'buenos aires',
    'institut henri poincaré, paris': 'paris',
    'morocco': 'fes',
    'deft': 'delft',
    'brasilia': 'brasília federal district',
    'brasília': 'brasília federal district',
    'los angleles': 'los angeles',
    'marrakesh': 'marrakesh city',
    'moutain view': 'mountain view, california',
    'cyprus': 'larnaca',
    'ruhr metropolis': 'essen',
    'nancy / la bresse': 'nancy',
    "nanjing and tai'an": 'nanjing',
    'chauvigny (brest)': 'brest',
    'compiègne/paris': 'compiègne',
    'thesaloniki': 'thessaloniki',
    'cap hornu': 'saint-valery-sur-somme',
    'castellamare di stabi': 'castellamare di stabia',
    'banff international research station, banff': 'banff',
    'saskatook': 'saskatoon',
    'genoa (virtual)': 'genoa (virtual)',
    'tempere': 'tampere',
    'saint médard d’excideuil': "saint-médard-d'excideuil",
    'toronto virtual': 'toronto',
    'whashinton': 'washington dc',
    'basque coast, bayonne': 'bayonne',
    'stansbroug': 'strasbourg',
    'curaçao': 'willemstad',
    'r ladies gaborone and pydata botswana': 'gaborone',
    'hybrid: seattle, washington + online': 'seattle washington',
    'lisbo': 'lisboa',
    'honololu, hawaii': 'honolulu',
    'engineering school, montevideo': 'montevideo',
    'talinn': 'tallinn',
    'marseille (cirm, centre international de rencontres mathématiques)': 'marseille',
    'carthagena de india': 'cartagena',
    'cartagenas de indias': 'cartagena',
    'ensta paristech': 'paris',
    'institut du cerveau, paris': 'paris',
    'thessalokini': 'thessaloniki',
    "l'escandille": 'autrans',
    'chicago & virtual': 'chicago',
    'valence, ejcp 2023': 'valence',
    'marrackech': 'marrakesh city',
    'demokritos - athènes': 'athens',
    'bol, brač': 'bol',
    'helsiinki': 'helsinki',
    'honololu': 'honolulu',
    'naumur': 'namur',
    'kuala lampur': 'kuala lumpur',
    'ens paris-saclay': 'saclay',
    'new orelans': 'new orleans',
    'coppenhagen': 'copenhagen',
    'berleley/oakland, california': 'berkeley',
    'lac beaufort, québec city': 'québec city',
    'biopolis': 'singapore',
    'syndey, katoomba': 'sydney',
    'held in conjunction with the acm conference on human factors in computing systems (chi), vancouver,': 'vancouver',
    'mauii': 'kahului',
    'mauii, hawaii': 'kahului',
    'new castle upon tyne': 'newcastle upon tyne',
    'washigton': 'washington dc',
    'rocquebrune cap-martin': 'roquebrune-cap-martin',
    'warwik': 'warwick',
    'yassmine hammamet': 'hammamet',
    'gérarmer': 'gérardmer',
    'syndey': 'sydney',
    'vienna summer logic 2014': 'vienna',
    'belo honrizonte': 'belo horizonte',
    'honk kong / hybrid': 'hong kong',
    'ensta paris': 'paris',
    'tampla, fl': 'tampa',

    'strasboug': 'strasbourg',
    'madeire': 'madeira',
    'padderborn': 'paderborn',
    'varsaw': 'warsaw',
    'université de bordeaux, campus victoire': 'bordeaux',
    'clermon-ferrand': 'clermont-ferrand',
    'montr&#233;al': 'montreal',
    'perrugia': 'perugia',
    'luxembourg': 'luxembourg city',
    "villeneuse d'ascq": "villeneuve d'ascq",
    'macau sar': 'macao',
    'malta': 'valetta',
    'malte': 'valetta',
    'villeurbane': 'villeurbanne',
    'são sabastião': 'são sebastião',
    'dubrovnic': 'dubrovnik',
    'dubrovnick': 'dubrovnik',
    'granada': 'granada spain',
    'leberec': 'liberec',
    'crakow': 'krakow',
    'maldives': 'male',
    'ixia-ialyssos': 'ialysos',
    'montserrat': 'brades',
    'plenz': 'plzen',
    'der haague': 'den haag',
    'bangaluru': 'bengaluru',
    'gregynog, wales, uk': 'tregynon',
    'brugesonline': 'bruges',
    'domaine de chalès': 'villemur-sur-Tarn',
    'champs sur marme': 'champs sur marne',
    'skpoje': 'skopje',
    'hyberabad': 'hyderabad',
    'san franscisco, ca': 'san francisco',
    'hersounisos': 'hersonissos',
    'hersonissos, crete island': 'hersonissos',
    'tetuan-chefchaouen': 'tetouan',
    'high1 resort': 'jeongseon',
    'gif-sur-ivette': 'gif-sur-yvette',
    'jyvâskylä': 'jyvaskyla',
    'allerton park, monticello, illinois': 'monticello, illinois',
    'guimares': 'guimaraes',
    'notthingham': 'nottingham',
    'lacarna': 'larnaca',
    'strabsourg': 'strasbourg',
    'nice-sophia antipolis': 'nice',
    'chania, crete. 3-5 june 2009': 'chania',
    'washigton, d.c.': 'washington dc',
    'zaghreb': 'zagreb',
    'orlando, florioda': 'orlando, florida',
    'aahrus': 'aarhus',
    'bengalore': 'bangalore',
    'strabourg': 'strasbourg',
    'sofia antipolis': 'valbonne',
    'navaisha': 'naivasha',
    'washignton dc': 'washington dc',
    'ljulbjana': 'ljubljana',
    'edinbourg': 'edinburg',
    'autran': 'autrans',
    'san franscisco': 'san francisco',
    'bethesda, washigton dc': 'bethesda',
    'ouagadoudou': 'ouagadougou',
    'autrans-grenboble': 'grenoble',
    'washinghton dc': 'washington dc',
    'saint-martin': 'philipsburg',
    'saskatchewan': 'regina',
    'superbesse': 'besse-et-saint-anastaise',
    'le bois-plage-en-ré, île de ré': 'le bois-plage-en-ré',
    'gezbe': 'gebze',
    'reyjavik': 'reykjavik',
    'fairmont austin': 'austin',
    'telemcen': 'tlemcen',
    'londre': 'londres',
    'agay roches rouges, var': 'agay',
    'taipei, taiwan': 'taipei',
    'naigara falls': 'niagara falls',
    'zinguichor': 'ziguinchor',
    'scottish highlands, pitlochry': 'pitlochry',
    'tao,  saclay': 'saclay',
    'salamenque': 'salamanca',
    'monbonnot-saint-martin': 'montbonnot',
    'thessalonik': 'thessaloniki',
    'guidel-plages': 'guidel',
    'colombus oh': 'columbus oh',
    'kauna big island, hawaii': 'kaunaoa',
    'domaine du port-aux-rocs, le croisic': 'le croisic',
    'lingby': 'lyngby',
    'pragues': 'prague',
    'zurch': 'zurich',
    'ljubana': 'ljubljana',
    'cirm – centre international de rencontres mathématiques, marseille': 'marseilles',
    'heracklion': 'heraklion',
    'swanssea': 'swansea',
    'herkonissos, crête': 'hersonissos',
    'sarrebrueck': 'saarbrucken',
    'eschalzette': 'esch-sur-Alzette',
    'edinbourgh': 'edinburgh',
    'brusells': 'brussels',
    'padjelanta national park in laponia': 'padjelanta national park',
    'praque': 'prague',
    'david r. cheriton school of computer science, waterloo, ontario': 'waterloo, ontario',
    'novosibrisk': 'novosibirsk',
    'luxembourgh': 'luxembourg city',
    'waikoka, hawai': 'honolulu',
    'rio de jaineiro': 'rio de janeiro',
    'hydarabat': 'hyderabad',
    'barcelonna': 'barcelona',
    'srebrno jezero': 'hyderabad',
    'gyeongyu': 'gyeongju',
    'paredes de coures': 'paredes de coura',
    'beiing': 'beijing',
    'cluje napoca': 'cluj-napoca',
    'bhubaneswar, kantabada': 'kantbada',
    'taiwan': 'taipei',
    'stockhlom': 'stockholm',
    'thessalonic': 'thessaloniki',
    'mauritius': 'port louis',
    'colombus, ohio': 'columbus oh',
    'niceantibes': 'nice',
    'touluse': 'toulouse',
    'notwill': 'nottwil',
    'sabhal mor ostaig, isle of skye': 'sleat',
    'idrbt, hyderabad': 'hyderabad',
    'vitrocentre romont': 'romont',
    'bacelone': 'barcelona',
    'hochiminh city': 'ho chi minh city',
    'saint perterbourg': 'st petersburg',
    'deajeon': 'daejeon',
    'tampare': 'tampa',
    'budapast': 'budapest',
    'schloss seggau, leibnitz': 'leibnitz',
    'port jefferson, n.y.': 'port jefferson ny',
    'hangzou': 'hangzhou',
    'cy cergy-paris university': 'cergy',
    'kota kinabal': 'kota kinabalu',
    'sleat, isle of skye': 'sleat',
    'chattanooga, th': 'chattanooga, tn',
    'novisad': 'novi sad',
    'eindhoeven': 'eindhoven',
    'herkonissos': 'hersonissos',
    'monbonnot': 'montbonnot',
    'padjelanta national park': 'gallivare',
    'edinbourg, ecosse': 'edinburg',
    'kantabada': 'kantbada',
    'quito - îles galápagos': 'quito',
    'punta sampieri, 97010 scicli, sicile': 'punta sampieri',
    'cambrige': 'cambridge',
    'via del mar': 'vina del mar',
    'chichillianne': 'chichilianne',
    'université nice sophia antipolis, nice': 'nice',
    "seignosse 'les tuquets'": 'seignosse',
    'villa clythia de fréjus': 'fréjus',
    'sydeny': 'sydney',
    'trigor': 'trogir',
    'german heart center, munich': 'munchen',
    'squaw valley, lake tahoe': 'olympic valley, ca',
    'roskilde university': 'roskilde',
    'grenobe': 'grenoble',
    'potoroz': 'portoroz',
    'institute of mathematics of seville': 'sevilla',
    'dagstuhl castle': 'wadern',
    'syndney': 'sydney',
    'marakkech': 'marrakesh city',
    'marakech': 'marrakesh city',
    'larrnaca': 'larnaca',
    'bernoulli centre, epfl, lausanne': 'lausanne',
    'lubenaü': 'lubbenau',
    'cambridge, massachussets': 'cambridge MA',
    'mit media lab': 'cambridge MA',
    'certosa di pontignano, siena': 'siena',
    'wùzburg': 'wurzburg',
    'porto allegre': 'porto alegre',
    'gothenbourg': 'gothenburg',
    'calgliari': 'cagliari',
    'singapoore': 'singapore',
    'logrono la riora': 'logrono',
    'barcelonette': 'barcelonnette',
    'ljubliana': 'ljubljana',
    'st peterbourg': 'st petersburg',
    'valladoid': 'valladolid',
    'blommington': 'bloomington',
    'bodenseeforum': 'konstanz',
    'gunagzhou': 'guangzhou',
    "xi'an, shaanx": 'xi an',
    'euler institute, st petersburg': 'st petersburg',
    'saint-petersbourg,  florida': 'st petersburg, florida',
    'birmimgham': 'birmingham',
    'bento-conçalves': 'bento gonçalves',
    'nüremberg': 'nuremberg',
    'perros-guirrec': 'perros-guirec',
    'cappadocia, turquey': 'cappadocia',
    'nad honef': 'bad honnef',
    'bigsky': 'big sky',
    'snow bird, utah, usa': 'snowbird utah usa',
    'gaithersberg': 'gaithersburg',
    'fort collins, denver': 'denver',
    'brooklynn': 'new york city',
    'stochkolm': 'stockholm',
    'saint―louis': 'saint louis',
    'macao sar': 'macao',
    'gaithersburgh': 'gaithersburg',
    'cold spring harbour': 'new york city',
    'sint-michielgestel': 'sint-michielsgestel',
    'agios konstantinos, samos island': 'agios konstantinos',
    'sa~o-paulo, brazil': 'sao paulo',
    'niteroi, universidade federal fluminense': 'niteroi',
    'levi ski resort': 'levi',
    'luoton': 'luton',
    'lsbonne': 'lisbonne',
    'anissiras, crete': 'anissaras',
    'université lumière - lyon 2': 'lyon',
    'umeä': 'umeå',
    'ceské-budejovic, république tchèque': 'ceské budějovice',
    'kerkennah island': 'kerkennah islands',
    'kaust': 'thuwal',
    'westin alexandria old town': 'alexandria',
    'vintimiglia': 'ventimiglia',
    'seeon abbey': 'traunstein',
    'syracuse university, nys, usa': 'new york city',
    'gwangiu': 'gwangju',
    'hanyang university, seoul, korea': 'seoul',
    'boumedrès': 'boumerdès',
    'geirangen': 'geiranger',
    'athenes, ga': 'athens ga',
    'bruxelle': 'bruxelles',
    'helsinski': 'helsinki',
    'budapest, hongary': 'budapest',
    'u. of chiapas, tuxtla gutiérrez': 'tuxtla gutiérrez',
    'atherthon': 'ventimiglia',
    'jiuzhaigou valley': 'ngawa',
    "co-located with sc'15, austin, texas": 'austin',
    'bourabay': 'astana',
    'bol, brac': 'bol',
    'taipei taiwan': 'taipei',
    'rio de janerio': 'rio de janeiro',
    'caltech, pasadena': 'pasadena',
    'schloss dagstuhl': 'wadern',
    'université libre de bruxelles, campus du solbosch': 'bruxelles',
    'allerton park and retreat center, monticello, il': 'monticello, il',
    'washinghton, dc': 'washington dc',
    'ljlubljana': 'ljubljana',
    'villars-sur-oulon': 'villars-sur-ollon',
    'larcana': 'larnaca',
    'auditorium marie curie cnrs': 'paris',
    'freibourg': 'freiburg',
    'aberythswyth': 'aberystwyth',
    'honk kong': 'hong kong',
    'hong-kong': 'hong kong',
    'taipee': 'taipei',
    'pennstate': 'university park pennsylvania',
    'salk lake city': 'salt lake city',
    'burlingname': 'burlingame',
    'bueons aires': 'buenos aires',
    'cartegena de indias': 'cartagena',
    'washinghton': 'washington dc',
    'edf lab paris saclay': 'saclay',
    'reyjkavik': 'reykjavík',
    'merlbourne': 'melbourne',
    'groninguen': 'groningen',
    'n\\^ımes, france': 'nimes',
    'hersonssisos, crete': 'hersonissos',
    'cirm - marseille': 'marseille',
    'terragona': 'tarragona',
    'hernissios, crete': 'hersonissos',
    'starsbourg': 'strasbourg',
    'greater columbus convention center in columbus, ohio.': 'columbus oh',
    'weaton': 'wheaton',
    'florianapolis': 'florianopolis',
    'les karelis': 'les karellis',
    'superbesse, puy-de-dôme': 'besse-et-saint-anastaise',
    'warso': 'warsaw',
    'kansa city, mo': 'kansas city, mo',
    "villenueve d'asq": "villeneuve d'ascq",
    'bosoton': 'boston',
    'vancoucer': 'vancouver',
    'mebourne': 'melbourne',
    'totonto': 'toronto',
    'grogningen': 'groningen',
    'chambon_sur_lac': 'chambon sur lac',
    'new-orleans, lousiane': 'new-orleans',
    'format': 'bonn',

    'island of kos, greece': 'kos',
    'guadeloupe': 'pointe-à-pitre',
    'trinidad': 'port of spain',
    'vietnam': 'hanoi',
    'guimaeres': 'guimaraes',
    'st petersbug': 'st petersburg',
    'ystad saltsjöbad': 'ystad',
    'anacarpi, capri island': 'anacapri',
    'tunis': 'tunis capital of tunisia',
    'licerne': 'lucerne',
    'ca tron di roncade': 'roncade',
    'sieldce': 'siedlce',
    'dolgoproudny': 'dolgoprudny',
    'porto del gado': 'ponta delgada',
    'vicinity of giessen': 'giessen',
    'taipee, taïwan': 'taipei',
    'island of samos': 'samos',
    'shonan village centre': 'kamakura',
    'aboard royal caribbean liberty of the seas, sailing from ford lauderdale, florida': 'lauderdale fl',
    'kraków-przegorzay': 'przegorzały',
    "m'erida city": 'merida',
    'loughborough university': 'loughborough',
    'kaoshiung, taiwan': 'kaohsiung',
    'noorwukerhout': 'noordwijkerhout',
    'gwangju, corée': 'gwangju',
    'saint petesbourg': 'st petersbourg',
    'brno, tchèque': 'brno',
    'coorado springs': 'colorado springs',
    'heijden': 'heijen',
    'viet nam': 'hanoi',
    'clermond-ferrand': 'clermont-ferrand',
    'prague, tchèque': 'prague',
    "s'hertogenbosc": "'s-Hertogenbosch",
    'schloss seggau': 'seggauberg',
    'fredericksburg, virgina': 'fredericksburg, virginia',
    'shinfield park': 'reading berkshire',
    'los ageles': 'los angeles',
    'united states minor outlying islands': 'wake island',
    'gettysburg': 'gettysburg pennsylvania',
    'bhubaneshwar': 'bhubaneswar',
    'davis': 'davis california',
    'burg reichenstein – trechtingshausen': 'trechtingshausen',
    'nice  sophia-antipolis': 'nice',
    'island of hvar': 'hvar',
    'jeju, korea': 'jeju city',
    'jeju island, korea': 'jeju city',
    'yasma version hammamet': 'hammamet',
    'sinapore': 'singapore',
    'luxem bourg': 'luxembourg city',
    'mayotte': 'mamoudzou',
    'barcelana': 'barcelona',
    'irivine': 'irvine',
    'skåvsjöholm': 'akersberga',
    'bengalaru': 'bengaluru',
    'orsay, saclay': 'saclay',
    'université paris cité': 'paris',
    'giens peninsula, hyères': 'hyères',
    "mofett field - etats-unis d'amérique": 'sunnyvale ca',
    'guidel plages': 'guidel',
    'saint rémy lès chevreuses': 'saint-rémy-lès-chevreuse',
    'wahington': 'washington dc',
    'paris – aubervilliers': 'paris',
    'trindheim': 'trondheim',
}

FIX_COUNTRIES = {
    'hong kong': 'HK',
    'macau': 'MO',
    'macao': 'MO',
}


def geo_api_search(query, country=None):
    city = re.split(r'[(/\[]+', query)[0]
    if city in FIX_COUNTRIES:
        country = FIX_COUNTRIES[city]
    if country is None or country in ['und', 'ZZ', 'XX']:
        query_country = ""
    else:
        query_country = "&countryBias=" + quote_plus(country)
    url = f"http://api.geonames.org/search?q={quote_plus(city)}{query_country}&maxRows=1&type=rdf&username={USERNAME}"
    response = requests.get(url)
    return response.text


def clean_city(city_s):
    city = re.sub(r'\(.*\)', '', city_s)
    city = re.sub(r'\[.*]', '', city)
    for word in KEYWORDS_REMOVE:
        city = city.replace(word, '')
    city = city.strip(' &/-«»,')
    return FIX_CITIES.get(city.strip(), city.strip())


def geoProperty(g, doc, city_s, country):
    city = clean_city(city_s)

    key = city + '_' + str(country)

    if key not in MEMORY_NAME_KEY:
        if RATE_LIMIT['reached']:
            return
        sub_g = Graph()
        res_rdf = geo_api_search(city, country)
        sub_g.parse(data=res_rdf, format="xml")
        res_dict = json.loads(sub_g.serialize(format="json-ld"))

        try:
            res_dict = res_dict[0]
            city_uri = res_dict["@id"]
            country_uri = res_dict["http://www.geonames.org/ontology#parentCountry"][0]["@id"]

            MEMORY_NAME_KEY[key] = city_uri
            MEMORY_COUNTRY[key] = country_uri
        except Exception as e:
            if "the hourly limit" in res_rdf:
                print('Rate Limit reached. ' + doc + ' ' + city + ' ' + str(country))
                RATE_LIMIT['reached'] = True
            elif 'http://www.geonames.org/ontology#parentCountry' in str(e):
                print('Not a city ?' + doc + ' ' + city + ' ' + str(country))
            elif len(res_dict) == 0:
                print('Empty res ' + doc + ' ' + city + ' ' + str(country))
            else:
                print(doc + ' ' + city + ' ' + str(country))
                print(str(type(e)) + str(e))
                print(res_rdf)
                print(res_dict)
            return
    else:
        city_uri = MEMORY_NAME_KEY[key]
        country_uri = MEMORY_COUNTRY[key]

    if city_uri not in MEMORY:
        city_about = requests.get(city_uri + 'about.rdf')
        try:
            g.parse(data=city_about.text, format="xml")
        except:
            if "the hourly limit" in city_about.text:
                print('Rate Limit reached : ' + city_uri)
                RATE_LIMIT['reached'] = True
            else:
                print(city_about.text)
                exit(1)

        country_about = requests.get(country_uri + 'about.rdf')
        try:
            g.parse(data=country_about.text, format="xml")
        except:
            if "the hourly limit" in country_about.text:
                print('Rate Limit reached :', country_uri)
                RATE_LIMIT['reached'] = True
            else:
                print(country_about.text)
                exit(1)
        MEMORY.add(city_uri)

    g.add((URIRef(doc), iri(g, 'city_gn'), URIRef(city_uri)))


def handle_geo(g_in, g_out):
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
            geoProperty(g_out, doc_uri, city, country)
        except Exception as e:
            print(type(e))
            print(e)
            traceback.print_exc()
            print(binding)
            break


def set_label(g):
    q = """SELECT DISTINCT ?f ?name WHERE { ?f gn:name ?name}"""
    res = json.loads(g.query(q).serialize(format='json'))
    for binding in res['results']['bindings']:
        uri = binding['f']['value']
        name = binding['name']['value']
        g.add((URIRef(uri), RDFS.label, Literal(name)))


def reload_memory(graph, memory_file):
    q = f"""SELECT DISTINCT ?feature ?name WHERE {{ 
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
                MEMORY_COUNTRY[i] = MEMORY_RELOAD['country'][i]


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
    else:
        prefixes(g_out)

    handle_geo(g, g_out)

    set_label(g_out)

    print("Saving RDF...")
    with open(output_file, 'w') as f:
        f.write(g_out.serialize(format='turtle'))
    print("Saved")
    with open(memory_file, 'w') as f:
        json.dump({'city': MEMORY_NAME_KEY, 'country': MEMORY_COUNTRY}, f)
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
