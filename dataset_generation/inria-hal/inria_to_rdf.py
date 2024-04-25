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


def classMember(g, member, class_name):
    g.add((iri(g, member), RDF.type, iri(g, class_name)))
    g.add((iri(g, member), RDFS.label, Literal(member)))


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
        g.add((iri(g, docid), iri(g, 'submittedDate_s'), Literal(paper['submittedDate_s'], datatype=XSD.date)))
        for author in paper["authFullName_s"]:
            propertyNode(g, docid, "author", author)
        for team in paper["rteamStructAcronym_s"]:
            propertyNode(g, docid, "team", team)
        if paper.get('keyword_s', None) is not None:
            for keyword in paper["keyword_s"]:
                property(g, docid, "keyword", keyword)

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
