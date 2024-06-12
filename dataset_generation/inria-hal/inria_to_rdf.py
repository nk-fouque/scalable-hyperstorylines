import argparse
import json
from pathlib import Path
from rdflib import Graph, Literal, RDF, RDFS, URIRef
from rdflib.namespace import Namespace, NamespaceManager, XSD
from rdflib.util import from_n3
from urllib.parse import quote_plus

PREFIX = "http://example.com/test#"


def iri(g, name):
    return URIRef(from_n3(':' + quote_plus(name), nsm=g.namespace_manager))


def prefixes(g):
    TEST = Namespace(PREFIX)
    namespace_manager = NamespaceManager(g, 'core')
    namespace_manager.bind('', TEST, override=False)
    g.namespace_manager = namespace_manager
    return TEST


def classes(g):
    CLASSES = ["INRIACenter", "INRIATeam", "Person", "Paper"]
    for cls in CLASSES:
        g.add((iri(g, cls), RDF.type, RDFS.Class))


def classMember(g, member, class_name, label=None):
    if label is None:
        label = member
    g.add((iri(g, member), RDF.type, iri(g, class_name)))
    g.add((iri(g, member), RDFS.label, Literal(label)))


def property(g, s, p, o):
    g.add((iri(g, s), iri(g, p), Literal(o, datatype=XSD.string)))


def propertyNode(g, s, p, o):
    g.add((iri(g, s), iri(g, p), iri(g, o)))


def main(file_teams, folder_articles, output_file):
    with open(file_teams, 'r') as f:
        centers = json.load(f)
    g = Graph()
    prefixes(g)
    classes(g)

    for centerName in centers:
        center = centers[centerName]
        classMember(g, centerName, "INRIACenter")
        for teamName in center:
            team = centers[centerName][teamName]
            classMember(g, teamName, "INRIATeam")
            propertyNode(g, teamName, "center", centerName)
            property(g, teamName, "theme", team["theme"])
            property(g, teamName, "domaine", team["domaine"])
            for keyword in team["keywords"]:
                property(g, teamName, "keyword", keyword)
            for memberName in team["members"]:
                member = team["members"][memberName]
                classMember(g, memberName, "Person")
                propertyNode(g, memberName, "team", teamName)
                property(g, memberName, "categoryPro", member["categoryPro"])

    pathlist = Path(folder_articles).glob('*.json')
    for path in pathlist:
        with open(path, 'r') as paper_f:
            paper = json.load(paper_f)
        docid = paper['docid']
        classMember(g, docid, "Paper")
        property(g, docid, "label_s", paper["label_s"])
        property(g, docid, "title_s", paper["title_s"])
        if paper.get('abstract_s', None) is not None:
            property(g, docid, "abstract_s", paper["abstract_s"])
        if paper.get('conferenceTitle_s', None) is not None:
            property(g, docid, "conferenceTitle_s", paper["conferenceTitle_s"])
        if paper.get('journalTitle_s', None) is not None:
            property(g, docid, "journalTitle_s", paper["journalTitle_s"])
        if paper.get('city_s', None) is not None:
            property(g, docid, "city_s", paper["city_s"])
        if paper.get('country_s', None) is not None:
            property(g, docid, "country_s", paper["country_s"])

        g.add((iri(g, docid), iri(g, 'submittedDate_s'), Literal(paper['submittedDate_s'], datatype=XSD.date)))
        if paper.get('releasedDate_s', None) is not None:
            g.add((iri(g, docid), iri(g, 'releasedDate_s'), Literal(paper['releasedDate_s'][:10], datatype=XSD.date)))
        if paper.get('conferenceStartDate_s', None) is not None:
            g.add((iri(g, docid), iri(g, 'conferenceStartDate_s'),
                   Literal(paper['conferenceStartDate_s'][:10], datatype=XSD.date)))
        if paper.get('conferenceEndDate_s', None) is not None:
            g.add((iri(g, docid), iri(g, 'conferenceEndDate_s'),
                   Literal(paper['conferenceEndDate_s'][:10], datatype=XSD.date)))

        for author in paper["authFullName_s"]:
            propertyNode(g, docid, "author", author)
        for team in paper["rteamStructAcronym_s"]:
            propertyNode(g, docid, "team", str.upper(team))
        if paper.get('keyword_s', None) is not None:
            for keyword in paper["keyword_s"]:
                property(g, docid, "keyword", keyword)
        if paper.get('acm_s', None) is not None:
            for keyword in paper["acm_s"]:
                property(g, docid, "acm_s", keyword)
        if paper.get('acm2012_s', None) is not None:
            for keyword in paper["acm2012_s"]:
                property(g, docid, "acm2012_s", keyword)
        if paper.get('domain_s', None) is not None:
            for keyword in paper["domain_s"]:
                property(g, docid, "domain_s", keyword)
        if paper.get('language_s', None) is not None:
            for keyword in paper["language_s"]:
                property(g, docid, "language_s", keyword)
        if paper.get('publisher_s', None) is not None:
            for keyword in paper["publisher_s"]:
                property(g, docid, "publisher_s", keyword)

    with open(output_file, 'w') as f:
        f.write(g.serialize(format='turtle'))


if __name__ == '__main__':
    arg_parser = argparse.ArgumentParser(description='Get publications from HAL for a list of UR.')
    arg_parser.add_argument('-ft', dest='file_teams', default='inria_teams_data.json', help='teams names file')
    arg_parser.add_argument('-fa', dest='folder_articles', default='inria-hal-articles', help='teams names file')
    arg_parser.add_argument('-out', dest='output_file', default='inria_hal.ttl', help='teams names file')
    args = arg_parser.parse_args()

    file_teams = args.file_teams
    folder_articles = args.folder_articles
    output_file = args.output_file

    main(file_teams, folder_articles, output_file)
