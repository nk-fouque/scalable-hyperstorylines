import re

from .query_keyword_parser import parse_keywords, generate_search_in_entities
from .query_manager import query_endpoint_smart, dim_iri, iri_or_literal, query_endpoint_base

EXCEPTIONS = ["http://www.w3.org/2000/01/rdf-schema#Class", "http://www.w3.org/1999/02/22-rdf-syntax-ns#type"]
FULL_TEXT_PROPERTY = "http://example.com/test#FullTextProperty"


def inference(dataset):
    return f"""define input:inference 'hyperstorylines'
            """


def valid_graphs(graphs):
    return [re.split('/', g)[-1] for g in graphs if 'localhost' in g]


def list_graphs():
    query = "SELECT DISTINCT ?g  WHERE { GRAPH ?g {?s a ?o} }"
    ret = query_endpoint_smart(query)
    graphs = [r.value for r in ret.getValues('g')]
    return valid_graphs(graphs)


def list_base_types(dataset_name):
    query = f"{inference(dataset_name)} SELECT DISTINCT ?c WHERE {{?s [] ?d. FILTER (datatype(?d) = xsd:date). ?s a/rdfs:subClassOf* ?c.}} ORDER BY DESC(COUNT(DISTINCT ?s))"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_time_dimensions(dataset_name, typ):
    t = dim_iri(typ)
    query = f"{inference(dataset_name)} SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?d. FILTER (datatype(?d) = xsd:date)}}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_classes(dataset_name, typ):
    t = dim_iri(typ)
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?c WHERE {{?s a {t}. ?s [] ?o. ?o a ?c}}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_uri_properties(dataset_name, typ):
    t = dim_iri(typ)
    query = f"{inference(dataset_name)} SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?l. FILTER (isURI(?l))}}"
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_dimensions_literal(dataset_name, typ):
    t = dim_iri(typ)
    query = f"{inference(dataset_name)} SELECT DISTINCT ?p WHERE {{?s a {t}. ?s ?p ?l. FILTER (isLiteral(?l))}}"
    ret = query_endpoint_smart(query, dataset_name)

    dims = [r.value for r in ret.getValues('p') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_property(dataset_name, prior_line):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?n ?d ?o.
    FILTER (!isLiteral(?o))
    }}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_class(dataset_name, prior_line):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?c WHERE {{  
    {prior_line}
    ?n [] ?o.
    ?o a ?c.
    }}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('c') if r.value not in EXCEPTIONS]
    return dims


def list_aggr_to_literal(dataset_name, prior_line):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?d WHERE {{  
    {prior_line}
    ?n ?d ?l.
    FILTER (isLiteral(?l))
    }}"""
    ret = query_endpoint_smart(query, dataset_name)
    dims = [r.value for r in ret.getValues('d') if r.value not in EXCEPTIONS]
    return dims


def select_variable(var, dim, dim_type=None):
    query = dim_iri(dim)
    if dim_type in ['uri']:
        query_part = f"""?n [] ?{var}. ?{var} a {query}."""
    elif dim_type in ['literal', 'date']:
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
    query_part = f"""
    {{ BIND({query} AS ?n) }}
    UNION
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
    {inference(scenes_generator.dataset_name)}
        SELECT DISTINCT *
        WHERE {{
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
        """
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
    {inference(scenes_generator.dataset_name)}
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
        """
    return query


def get_source_query(dataset_name, edge):
    query = f"""{inference(dataset_name)}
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


def get_barchart_query(dataset_name, dim):
    select = select_variable('var', dim)
    query = f"""{inference(dataset_name)} SELECT DISTINCT (COUNT(DISTINCT ?n) as ?countn) ?var ?varLabel
    WHERE {{
    {select}
    }}
    """
    return query


def get_barchart_entity_query(dataset_name, base_type, entity):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?n
    WHERE {{
    ?n a <{base_type}>.
    {{?n [] {entity} }}
    UNION
    {{{entity} a []. BIND ({entity} AS ?n) }}
    }}
    """
    return query


def get_search_entity_query(dataset_name, base_type, search):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?entity ?entityLabel ?type (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n [] ?entity.
    ?entity rdfs:label ?entityLabel.
    FILTER (CONTAINS(LCASE(STR(?entityLabel)), "{search.lower()}"))
    ?entity a ?type.
    }}
    """
    return query


def get_search_literal_query(dataset_name, base_type, search):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?entity ?entityLabel ?type (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n ?type ?entity.
    FILTER NOT EXISTS {{ ?type a <{FULL_TEXT_PROPERTY}>. }}
    FILTER (DATATYPE(?entity) = xsd:string && CONTAINS(LCASE(STR(?entity)), "{search.lower()}"))
    BIND (?entity AS ?entityLabel)
    }}
    """
    return query


def get_all_relationships_entity_query(dataset_name, base_type, entity):
    query = f"""{inference(dataset_name)} SELECT DISTINCT ?n
    WHERE {{
    ?n a <{base_type}>.
    ?n [] {iri_or_literal(entity)}.
    }}
    """
    return query


def get_edges_generator(scenes_generator):
    query = get_edges_query_generator(scenes_generator)
    print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset_name)
    return ret


def get_nested_generator(scenes_generator):
    query = get_nested_query_generator(scenes_generator)
    print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset_name)
    return ret


def get_source_data(dataset_name, edge):
    query = get_source_query(dataset_name, edge)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_barchart_data(dataset_name, dim):
    query = get_barchart_query(dataset_name, dim)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_barchart_entity_data(dataset_name, base_type, entity):
    query = get_barchart_entity_query(dataset_name, base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_search_entity_data(dataset_name, base_type, entity):
    query = get_search_entity_query(dataset_name, base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_search_literal_data(dataset_name, base_type, entity):
    query = get_search_literal_query(dataset_name, base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_all_relationships(dataset_name, base_type, entity):
    query = get_all_relationships_entity_query(dataset_name, base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret
