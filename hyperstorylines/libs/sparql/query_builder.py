import re

from .query_keyword_parser import parse_keywords, generate_search_in_entities
from .query_manager import query_endpoint_smart, dim_iri, iri_or_literal, query_endpoint_base

EXCEPTIONS = ["http://www.w3.org/2000/01/rdf-schema#Class",
              "http://www.w3.org/1999/02/22-rdf-syntax-ns#type",
              "http://www.w3.org/2004/02/skos/core#Concept"]
FULL_TEXT_PROPERTY = "http://example.com/test#FullTextProperty"


def valid_graphs(graphs):
    # Only keeps graphs that have "localhost" in the uri to exclude utility graphs
    # TODO Need a better way to filter correct graphs
    return [{'name': re.split('/', g)[-1], 'uri': g} for g in graphs if 'localhost' in g]


def list_graphs(username=None):
    query = "SELECT DISTINCT ?g  WHERE { GRAPH ?g {?s a ?o} }"
    ret = query_endpoint_smart(query, None, username)
    graphs = [r.value for r in ret.getValues('g')]
    return valid_graphs(graphs)


def list_base_types(dataset, username=None):
    query = f"SELECT DISTINCT ?c WHERE {{?s [] ?d. FILTER (datatype(?d) = xsd:date). ?s a/rdfs:subClassOf* ?c. FILTER (?c != rdf:Statement) }} ORDER BY DESC(COUNT(DISTINCT ?s))"
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_time_dimensions(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?d. FILTER (datatype(?d) = xsd:date)}}"
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_classes(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?c WHERE {{?s a {t}. ?s [] ?o. ?o a ?c}}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_classes(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?c WHERE {{?s a {t}. ?stmt a rdf:Statement. ?stmt rdf:subject ?s. ?stmt rdf:object ?o. ?o a ?c}}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_skos_concepts(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?l. ?l a <http://www.w3.org/2004/02/skos/core#Concept>}}"
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_uri_properties(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?l. FILTER (isURI(?l))}}"
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_properties(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p WHERE {{?s a {t}. ?stmt a rdf:Statement. ?stmt rdf:subject ?s. ?stmt rdf:object ?l. FILTER (isURI(?l)). ?stmt rdf:predicate ?p.}}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_literal(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?l. FILTER (isLiteral(?l))}}"
    ret = query_endpoint_smart(query, dataset, username)

    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_literal(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p WHERE {{?s a {t}. ?stmt a rdf:Statement. ?stmt rdf:subject ?s. ?stmt rdf:object ?l. FILTER (isLiteral(?l)). ?stmt rdf:predicate ?p.}}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_property(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?n ?d ?o.
    FILTER (!isLiteral(?o))
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_property_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?stmt a rdf:Statement. 
    ?stmt rdf:subject ?n. 
    ?stmt rdf:object ?o. 
    FILTER (!isLiteral(?o)). 
    ?stmt rdf:predicate ?d.
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_class(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?c WHERE {{  
    {prior_line}
    ?n [] ?o.
    ?o a ?c.
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_class_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?c WHERE {{  
    {prior_line}
    ?stmt a rdf:Statement. 
    ?stmt rdf:subject ?n. 
    ?stmt rdf:object ?o. 
    ?o a ?c.
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_literal(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?n ?d ?l.
    FILTER (isLiteral(?l))
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_literal_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?stmt a rdf:Statement. 
    ?stmt rdf:subject ?n. 
    ?stmt rdf:object ?o. 
    FILTER (isLiteral(?o)). 
    ?stmt rdf:predicate ?d.
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def max_skos_depth(prior_line, dataset, username=None):
    query = f"""PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
    SELECT ?scheme (MAX (?step) AS ?max_dist) WHERE {{  
        {prior_line}
        {{
        SELECT *
        WHERE 
            {{
            ?n skos:broader ?o.
            }}
        }} OPTION (TRANSITIVE,
                 t_distinct,
                 t_in(?n),
                 t_out(?o),
                 t_no_cycles,
                 T_shortest_only,
                 t_step (?n) as ?link,
                 t_step ('path_id') as ?path,
                 t_step ('step_no') as ?step,
                 t_direction 3) .
        ?o skos:topConceptOf ?scheme.
    }}"""
    ret = query_endpoint_base(query, dataset, username)
    return ret


def select_variable(var, dim, dim_type=None):
    query = dim_iri(dim)
    if dim_type in ['class']:
        query_part = f"""?n [] ?{var}. ?{var} a {query}."""
    elif dim_type in ['literal', 'date', 'property_skos']:
        query_part = f"""?n {query} ?{var}."""
    else:
        query_part = f"""
        {{ ?n [] ?{var}. ?{var} a {query}. }}
        UNION
        {{ ?n {query} ?{var}. }}"""

    query_part += f"""
    OPTIONAL {{ ?{var} rdfs:label ?{var}LabelOp.}}
    BIND ( COALESCE(?{var}LabelOp, ?{var}) AS ?{var}Label)
    """
    return query_part


def filter_entity(entity):
    query = iri_or_literal(entity)
    # query_part = f"""
    # {{ BIND({query} AS ?n) }}
    # UNION
    # {{ ?n [] {query} }}
    # """
    query_part = f"""
    {{ ?n [] {query} }}
    """
    return query_part


def filter_entity_aggr(entity_query, index):
    entity_query_split = entity_query.split('>')
    dim = iri_or_literal(entity_query_split[1])
    aggr_dim = iri_or_literal(entity_query_split[2])
    entity = iri_or_literal(entity_query_split[3])
    query_part = f"""
    {{
    {{?n [] ?f{index}. ?f{index} a {dim}.}}  UNION {{ ?n {dim} ?f{index}. }}
    ?f{index} {aggr_dim} {entity}.
    }}
    """
    return query_part


def filter_term_sources(term):
    query_part = f"""
    {{?n ?p ?s. 
    ?p a <{FULL_TEXT_PROPERTY}>.
    BIND ("{str.lower(term)}" AS ?term). 
    FILTER (DATATYPE(?s) = xsd:string && CONTAINS(LCASE(STR(?s)), ?term))}}
    """
    return query_part


def get_edges_query_generator(scenes_generator):
    # Create a variable and selection query for each optional dimension
    select_optional = ""
    for dim in scenes_generator.optional_dims:
        select_optional += dim.get_select_query()

    # Create a line querying for specific entity in any dimension
    entity_queries = [filter_entity(entity) for entity in scenes_generator.filtered_entities]
    filtered_entities_query = "UNION".join(entity_queries)

    aggr_entity_queries = [filter_entity_aggr(entity, i) for i, entity in
                           enumerate(scenes_generator.filtered_aggr_entities)]
    filtered_aggr_entities_query = "UNION".join(aggr_entity_queries)

    # Create a line querying for term in the label of entities in any dimension
    terms_entities_query = parse_keywords(scenes_generator.terms_for_entities)
    # print(terms_entities_query)
    if len(terms_entities_query) > 0:
        filtered_terms_query = generate_search_in_entities(terms_entities_query, 0)
    else:
        filtered_terms_query = ""

    # Create a line querying for term in the properties that lead to strings
    terms_queries_relationships = [filter_term_sources(term) for term in scenes_generator.terms_for_relationships]
    filtered_terms_sources_query = "UNION".join(terms_queries_relationships)
    # ASSEMBLING ALL QUERY PARTS IN ORDER
    query = f"""
    SELECT * WHERE {{
        SELECT DISTINCT *
        WHERE {{
            ?n a {dim_iri(scenes_generator.base_type)}.
            {filtered_terms_query}
            {filtered_terms_sources_query}
            {filtered_entities_query}
            {scenes_generator.dim_x.get_select_query()}
            {scenes_generator.dim_y.get_select_query()}
            {filtered_aggr_entities_query}
            {scenes_generator.dim_z.get_select_query()}
            {select_optional}
        }} ORDER BY ?x
    }}"""
    return query


def get_nested_query_generator(scenes_generator):
    # Create a variable and selection query for each optional dimension
    select_optional = ""
    for dim in scenes_generator.optional_dims:
        select_optional += dim.get_select_query()

    # Create a line querying for specific entity in any dimension
    entity_queries = [filter_entity(entity) for entity in scenes_generator.filtered_entities]
    filtered_entities_query = "UNION".join(entity_queries)

    aggr_entity_queries = [filter_entity_aggr(entity, i) for i, entity in
                           enumerate(scenes_generator.filtered_aggr_entities)]
    filtered_aggr_entities_query = "UNION".join(aggr_entity_queries)

    # Create a line querying for term in the label of entities in any dimension
    terms_entities_query = parse_keywords(scenes_generator.terms_for_entities)
    # print(terms_entities_query)
    if len(terms_entities_query) > 0:
        filtered_terms_query = generate_search_in_entities(terms_entities_query, 0)
    else:
        filtered_terms_query = ""

    # Create a line querying for term in the properties that lead to strings
    terms_queries_relationships = [filter_term_sources(term) for term in scenes_generator.terms_for_relationships]
    filtered_terms_sources_query = "UNION".join(terms_queries_relationships)

    values_n = ' '.join([iri_or_literal(uri) for uri in scenes_generator.nested_scenes])

    # ASSEMBLING ALL QUERY PARTS IN ORDER
    query = f"""
    SELECT * WHERE {{
        SELECT DISTINCT *
        WHERE {{
            VALUES ?n {{ {values_n} }}
            ?n a {dim_iri(scenes_generator.base_type)}.
            {filtered_terms_query}
            {filtered_terms_sources_query}
            {scenes_generator.dim_x.get_select_query()}
            {scenes_generator.dim_y.get_select_query()}
            {filtered_aggr_entities_query}
            {filtered_entities_query}
            {scenes_generator.dim_z.get_select_query()}
            {select_optional}
        }} ORDER BY ?x
    }}"""
    return query


def get_source_query(edge, username=None):
    query = f"""
    SELECT DISTINCT ?p ?pLabel ?o ?oLabel
    WHERE {{
    VALUES ?n {{ {iri_or_literal(edge)} }}
    ?n ?p ?o.
    OPTIONAL {{ ?p rdfs:label ?pLabelOp.}}
    BIND (COALESCE(?pLabelOp, ?p) AS ?pLabel)
    OPTIONAL {{ ?o rdfs:label ?oLabelOp.}}
    BIND (COALESCE(?oLabelOp, ?o) AS ?oLabel)
    }}
    """
    return query


def get_barchart_query(dim):
    select = select_variable('var', dim)
    query = f"""SELECT DISTINCT (COUNT(DISTINCT ?n) as ?countn) ?var ?varLabel
    WHERE {{
    {select}
    }}
    """
    return query


def get_barchart_entity_query(base_type, entity):
    query = f"""SELECT DISTINCT ?n
    WHERE {{
    ?n a <{base_type}>.
    {{?n [] {entity} }}
    UNION
    {{{entity} a []. BIND ({entity} AS ?n) }}
    }}
    """
    return query


def get_search_entity_query(base_type, search):
    query = f"""SELECT DISTINCT ?entity ?entityLabel ?type (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n [] ?entity.
    ?entity rdfs:label ?entityLabel.
    FILTER (CONTAINS(LCASE(STR(?entityLabel)), "{search.lower()}"))
    ?entity a ?type.
    }}
    """
    return query


def get_search_literal_query(base_type, search):
    query = f"""SELECT DISTINCT ?entity ?entityLabel ?type (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n ?type ?entity.
    FILTER NOT EXISTS {{ ?type a <{FULL_TEXT_PROPERTY}>. }}
    FILTER (DATATYPE(?entity) = xsd:string && CONTAINS(LCASE(STR(?entity)), "{search.lower()}"))
    BIND (?entity AS ?entityLabel)
    }}
    """
    return query


def get_all_relationships_entity_query(base_type, entity):
    query = f"""SELECT DISTINCT ?n
    WHERE {{
    ?n a <{base_type}>.
    ?n [] {iri_or_literal(entity)}.
    }}
    """
    return query


def get_edges_generator(scenes_generator):
    query = get_edges_query_generator(scenes_generator)
    print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset, scenes_generator.username)
    return ret


def get_nested_generator(scenes_generator):
    query = get_nested_query_generator(scenes_generator)
    print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset, scenes_generator.username)
    return ret


def get_source_data(edge, dataset=None, username=None):
    query = get_source_query(edge, username)
    print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_barchart_data(dim, dataset=None, username=None):
    query = get_barchart_query(dim)
    print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_barchart_entity_data(base_type, entity, dataset=None, username=None):
    query = get_barchart_entity_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_search_entity_data(base_type, entity, dataset=None, username=None):
    query = get_search_entity_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_search_literal_data(base_type, entity, dataset=None, username=None):
    query = get_search_literal_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_all_relationships(base_type, entity, dataset=None, username=None):
    query = get_all_relationships_entity_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret
