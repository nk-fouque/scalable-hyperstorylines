import re
from SPARQLWrapper import SPARQLWrapper, SPARQLWrapper2, JSON, TURTLE
from urllib.parse import unquote, unquote_plus

from .query_keyword_parser import parse_keywords, generate_search_in_entities

SPARQL_ENDPOINT = 'http://scalable-storylines.irisa.fr:8890/sparql/'

EXCEPTIONS = ["http://www.w3.org/2000/01/rdf-schema#Class", "http://www.w3.org/1999/02/22-rdf-syntax-ns#type"]
FULL_TEXT_PROPERTY = "http://example.com/test#FullTextProperty"


def iri_or_literal(s):
    if s.startswith('literal_'):
        return unquote_plus(s[8:])
    else:
        return '<' + s + '>'


def dim_iri(dim):
    if dim is None:
        return None
    return '<' + unquote(dim) + '>'


def graph_iri(name):
    return 'http://localhost:8890/' + name
def inference(dataset):
    return f"""define input:inference 'hyperstorylines'
            """

def valid_graphs(graphs):
    return [re.split('/', g)[-1] for g in graphs if 'localhost' in g]


def query_endpoint_smart(query_string, dataset_name=None):
    sparql = SPARQLWrapper2(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    sparql.setQuery(query_string)
    return sparql.queryAndConvert()


def query_endpoint_base(query_string, dataset_name=None):
    sparql = SPARQLWrapper(SPARQL_ENDPOINT)
    sparql.setReturnFormat(JSON)
    if dataset_name is not None:
        sparql.addParameter("default-graph-uri", graph_iri(dataset_name))
    sparql.setQuery(query_string)
    return sparql.queryAndConvert()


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
    elif dim_type in ['literal', 'time']:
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


def get_edges_query(dataset_name, typ, dim_x, dim_y, dim_z, optional_dims,
                    dim_type_x, dim_type_y, dim_type_z,
                    aggregator_x, aggregator_y, aggregator_z,
                    aggregator_color, x_from, x_to,
                    filtered_entities, filtered_aggr_entities,
                    terms_for_entities, terms_for_relationships):
    select_x = select_variable('x', dim_x, dim_type_x)
    select_y = select_variable('y', dim_y, dim_type_y)
    select_z = select_variable('z', dim_z, dim_type_z)

    aggr_variables_q = ' '.join(f"?{aggregator.aggr_var} ?{aggregator.aggr_var}Label" for aggregator in
                                [aggregator_x, aggregator_y, aggregator_z, aggregator_color] if aggregator is not None)
    if aggregator_color is not None:
        y_add_query = aggregator_color.get_aggregation_query()
    else:
        y_add_query = ""
    if aggregator_y is not None:
        y_aggr_query = aggregator_y.get_aggregation_query(y_add_query)
    else:
        y_aggr_query = y_add_query
    if aggregator_z is not None:
        z_aggr_query = aggregator_z.get_aggregation_query()
    else:
        z_aggr_query = ""
    if aggregator_x is not None:
        x_aggr_query = aggregator_x.get_aggregation_query()
    else:
        x_aggr_query = ""

    date_filters = []
    if x_from is not None:
        date_filters.append(f'?x > "{x_from}"^^xsd:dateTime')
    if x_to is not None:
        date_filters.append(f'?x < "{x_to}"^^xsd:dateTime')
    date_query_filter = ' && '.join(date_filters)
    if date_query_filter != '':
        date_query = f'FILTER ({date_query_filter}).'
    else:
        date_query = ''


    # Create a variable and selection query for each optional dimension
    variable_optional = ""
    select_optional = ""
    if optional_dims is not None:
        for idx, dim in enumerate(optional_dims):
            var = 'dim' + str(idx)
            variable_optional += f"?{var} ?{var}Label"
            select_optional += "OPTIONAL {" + select_variable(var, dim) + "}"

    # Create a line querying for specific entity in any dimension
    entity_queries = [filter_entity(entity) for entity in filtered_entities]
    filtered_entities_query = "UNION".join(entity_queries)

    aggr_entity_queries = [filter_entity_aggr(entity, i) for i, entity in enumerate(filtered_aggr_entities)]
    filtered_aggr_entities_query = "UNION".join(aggr_entity_queries)

    # Create a line querying for term in the label of entities in any dimension
    # terms_queries = [filter_term_entities(term, dim_x, dim_y, dim_z) for term in terms_for_entities]
    # filtered_terms_query = "UNION".join(terms_queries)
    terms_entities_query = parse_keywords(terms_for_entities)
    # print(terms_entities_query)
    if len(terms_entities_query) > 0:
        filtered_terms_query = generate_search_in_entities(terms_entities_query, 0)
    else:
        filtered_terms_query = ""

    # Create a line querying for term in the properties that lead to strings
    varTerm = ""
    if terms_for_relationships is not None:
        if len(terms_for_relationships) > 0:
            varTerm = "?term"
    terms_queries_relationships = [filter_term_sources(term) for term in terms_for_relationships]
    filtered_terms_sources_query = "UNION".join(terms_queries_relationships)

    # ASSEMBLING ALL QUERY PARTS IN ORDER
    query = f"""
    {inference(dataset_name)}
        SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel {variable_optional} {varTerm}  {aggr_variables_q}
        WHERE {{
            ?n a {dim_iri(typ)}.
            {filtered_terms_query}
            {filtered_terms_sources_query}
            {select_x}
            {date_query}
            {x_aggr_query}
            {select_y}
            {filtered_aggr_entities_query}
            {filtered_entities_query}
            {y_aggr_query}
            OPTIONAL {{ {select_z} {z_aggr_query} }}
            {select_optional}
            }} ORDER BY ?x
        """
    return query


def forced_edge_query(query):
    return f"""{{ BIND(IRI("{query}") AS ?n) }}"""


def get_nested_query(dataset_name, typ, dim_x, dim_y, dim_z,
                     dim_type_x, dim_type_y, dim_type_z,
                     aggregator_x, aggregator_y, aggregator_z,
                     aggregator_color, terms_for_relationships, optional_dims, scene_x):
    select_x = select_variable('x', dim_x, dim_type_x)
    select_y = select_variable('y', dim_y, dim_type_y)
    select_z = select_variable('z', dim_z, dim_type_z)

    aggr_variables_q = ' '.join(f"?{aggregator.aggr_var} ?{aggregator.aggr_var}Label" for aggregator in
                                [aggregator_x, aggregator_y, aggregator_z, aggregator_color] if aggregator is not None)
    if aggregator_color is not None:
        y_add_query = aggregator_color.get_aggregation_query()
    else:
        y_add_query = ""
    if aggregator_y is not None:
        y_aggr_query = aggregator_y.get_aggregation_query(y_add_query)
    else:
        y_aggr_query = y_add_query

    if aggregator_z is not None:
        z_aggr_query = aggregator_z.get_aggregation_query()
    else:
        z_aggr_query = ""
    if aggregator_x is not None:
        x_aggr_value = iri_or_literal(scene_x)
        if x_aggr_value.startswith('aggr_'):
            x_aggr_value = x_aggr_value[5:]
        aggr_x_query_part = aggregator_x.get_aggregation_query()
        aggr_x_scene_select = select_x + aggr_x_query_part + f""" FILTER(?x_nest = {x_aggr_value}) """
    else:
        aggr_x_scene_select = f""" BIND({iri_or_literal(scene_x)} AS ?n) """ + select_x

    variable_optional = ""
    select_optional = ""
    if optional_dims is not None:
        for idx, dim in enumerate(optional_dims):
            var = 'dim' + str(idx)
            variable_optional += f"?{var} ?{var}Label"
            select_optional += "OPTIONAL {" + select_variable(var, dim) + "}"

    varTerm = ""
    if terms_for_relationships is not None:
        if len(terms_for_relationships) > 0:
            varTerm = "?term"
    terms_queries_relationships = [filter_term_sources(term) for term in terms_for_relationships]
    filtered_terms_sources_query = "UNION".join(terms_queries_relationships)

    query = f"""{inference(dataset_name)}
        SELECT DISTINCT ?n ?x ?y ?z ?xLabel ?yLabel ?zLabel {variable_optional} {aggr_variables_q} {varTerm}
        WHERE {{
            {aggr_x_scene_select}
            ?n a {dim_iri(typ)}.
            {filtered_terms_sources_query}
            {select_y}
            {y_aggr_query}
            OPTIONAL {{ {select_z} {z_aggr_query} }}
            {select_optional}
        }}
    """
    return query


def get_source_query(dataset_name, edge):
    query = f"""{inference(dataset_name)}
    SELECT DISTINCT ?p ?pLabel ?o ?oLabel
    WHERE {{
    BIND (IRI("{edge}") AS ?n)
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


def get_edges(dataset_name, typ, dim_x, dim_y, dim_z, optional_dims,
              dim_type_x, dim_type_y, dim_type_z,
              aggregator_x, aggregator_y, aggregator_z,
              aggregator_color, x_from, x_to,
              filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships):
    query = get_edges_query(dataset_name, typ, dim_x, dim_y, dim_z, optional_dims,
                            dim_type_x, dim_type_y, dim_type_z,
                            aggregator_x, aggregator_y, aggregator_z,
                            aggregator_color, x_from, x_to,
                            filtered_entities, filtered_aggr_entities, terms_for_entities, terms_for_relationships)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
    return ret


def get_nested(dataset_name, typ, dim_x, dim_y, dim_z,
               dim_type_x, dim_type_y, dim_type_z,
               aggregator_x, aggregator_y, aggregator_z,
               aggregator_color, terms_for_relationships, optional_dims, scene_x):
    query = get_nested_query(dataset_name, typ, dim_x, dim_y, dim_z,
                             dim_type_x, dim_type_y, dim_type_z,
                             aggregator_x, aggregator_y, aggregator_z,
                             aggregator_color, terms_for_relationships, optional_dims, scene_x)
    print(query)
    ret = query_endpoint_base(query, dataset_name)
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
