import re
import unicodedata

from .query_manager import session_graph_iri, query_endpoint_smart, query_endpoint_base

CLASS_MANUAL_GROUP = 'http://hyperstorylines.com/func/UserKnowledgeGroup'
PROP_MANUAL_GROUP = 'http://hyperstorylines.com/func/userKnowledgeGroup'
PROP_MASKED = 'http://hyperstorylines.com/func/masked'


def strip_accents(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s)
                   if unicodedata.category(c) != 'Mn')


def snake_case(s):
    s = strip_accents(s)
    # Replace hyphens with spaces, then apply regular expression substitutions for title case conversion
    # and add an underscore between words, finally convert the result to lowercase
    return '_'.join(
        re.sub('([A-Z][a-z]+)', r' \1',
               re.sub('([A-Z]+)', r' \1',
                      s.replace('-', ' ').strip())).split()).lower()


def group_iri(label):
    return 'http://hyperstorylines.com/session/manualGroup/' + snake_case(label)


def insert_same_as(username, uris, keep):
    session_graph = session_graph_iri(username)

    query = f"""INSERT {{ GRAPH <{session_graph}> {{"""

    for uri_1 in uris:
        for uri_2 in uris:
            if uri_1 != uri_2:
                query += f"""<{uri_1}> owl:sameAs <{uri_2}>."""
        if uri_1 not in keep and len(keep) > 0:
            query += f"""<{uri_1}> {PROP_MASKED} "True"^^xsd:boolean."""

    query += f"""}} }}"""
    ret = query_endpoint_smart(query, method='POST')


def insert_new_group(username, group_label, uris):
    session_graph = session_graph_iri(username)

    group_uri = group_iri(group_label)

    query = f"""INSERT {{ GRAPH <{session_graph}> {{<{group_uri}> a <{CLASS_MANUAL_GROUP}>. <{group_uri}> rdfs:label "{group_label}"."""
    for uri in uris:
        query += f"""<{uri}> <{PROP_MANUAL_GROUP}> <{group_uri}>."""
    query += f"""}} }}"""
    ret = query_endpoint_smart(query, method='POST')

    return group_uri


def get_manual_groups(username):
    session_graph = session_graph_iri(username)
    query = f"""SELECT * WHERE {{ GRAPH <{session_graph}> {{?s <{PROP_MANUAL_GROUP}> ?g. ?g rdfs:label ?l.}} }}"""
    ret = query_endpoint_base(query)
    groups_map = dict()
    groups = dict()
    for binding in ret['results']['bindings']:
        entity = binding['s']['value']
        group_uri = binding['g']['value']
        group_label = binding['l']['value']
        groups[group_uri] = group_label
        groups_map[entity] = group_uri

    return {'groups': groups, 'groups_map': groups_map}


def delete_group(username, group_uri):
    session_graph = session_graph_iri(username)
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{?s <{PROP_MANUAL_GROUP}> <{group_uri}>.}} }}"""
    ret = query_endpoint_smart(query)
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{ <{group_uri}> a <{CLASS_MANUAL_GROUP}>. <{group_uri}> rdfs:label ?l.}} }}"""
    ret = query_endpoint_smart(query)
    return []


def clear_manual_groups(username):
    session_graph = session_graph_iri(username)
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{?g a <{CLASS_MANUAL_GROUP}>. ?g rdfs:label ?l.}} }}"""
    ret = query_endpoint_smart(query)
    query = f"""DELETE WHERE {{ GRAPH <{session_graph}> {{?s <{PROP_MANUAL_GROUP}> ?o.}} }}"""
    ret = query_endpoint_smart(query)
    return []
