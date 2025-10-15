import re

from .query_manager import query_endpoint_smart, dim_iri, iri_or_literal, query_endpoint_base, query_rollout

EXCEPTIONS = ["http://www.w3.org/2000/01/rdf-schema#Class",
              "http://www.w3.org/1999/02/22-rdf-syntax-ns#type",
              "http://www.w3.org/2004/02/skos/core#Concept"]
FULL_TEXT_PROPERTY = "http://hyperstorylines.com/hal/rdf#FullTextProperty"

CLASS_MANUAL_GROUP = 'http://hyperstorylines.com/func/UserKnowledgeGroup'
PROP_MANUAL_GROUP = 'http://hyperstorylines.com/func/userKnowledgeGroup'
PROP_MASKED = 'http://hyperstorylines.com/func/masked'


def contains(subject, query):
    if ' ' in query or "'" in query:
        return f"""FILTER (CONTAINS(LCASE(STR({subject})), "{str.lower(query)}"))"""
    else:
        if len(query) > 3:
            query = query + '*'
        return f"""{subject} bif:contains "'{str.lower(query)}'". """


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
    query = f"""SELECT DISTINCT ?c ?cLabel WHERE {{
        ?s [] ?d. 
        FILTER (datatype(?d) = xsd:date). 
        FILTER (ISIRI(?s))
        ?s a ?c. 
        FILTER (?c != rdf:Statement). 
        OPTIONAL {{ ?c rdfs:label ?cLabel }} 
    }} ORDER BY DESC(COUNT(DISTINCT ?s))"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['c'].value, binding.get('cLabel', binding['c']).value) for binding in ret.bindings if
            binding['c'].value not in EXCEPTIONS]
    return dims


def list_time_dimensions(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?s ?p ?d. 
        FILTER (datatype(?d) = xsd:date). 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_classes(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?c ?cLabel WHERE {{
        ?s a {t}. 
        ?s [] ?o. 
        FILTER (ISIRI(?o))
        ?o a ?c. 
        OPTIONAL {{ ?c rdfs:label ?cLabel }} }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['c'].value, binding.get('cLabel', binding['c']).value) for binding in ret.bindings if
            binding['c'].value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_classes(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?c ?cLabel WHERE {{
        ?s a {t}. 
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?s. 
        ?stmt rdf:object ?o. 
        FILTER (ISIRI(?o))
        ?o a ?c. 
        OPTIONAL {{ ?c rdfs:label ?cLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['c'].value, binding.get('cLabel', binding['c']).value) for binding in ret.bindings if
            binding['c'].value not in EXCEPTIONS]
    return dims


def list_dimensions_skos_concepts(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?s ?p ?l. 
        FILTER (ISIRI(?l))
        ?l a <http://www.w3.org/2004/02/skos/core#Concept>. 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_geonames_features(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?s ?p ?l. 
        FILTER (ISIRI(?l))
        ?l a <http://www.geonames.org/ontology#Feature>. 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_uri_properties(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?s ?p ?l. 
        FILTER (ISIRI(?l)). 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_properties(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?s.
        ?stmt rdf:object ?l. 
        FILTER (ISIRI(?l)). 
        ?stmt rdf:predicate ?p. 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_literal(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?s ?p ?l. 
        FILTER (isLiteral(?l)). 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_dimensions_statements_literal(typ, dataset, username=None):
    t = dim_iri(typ)
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        ?s a {t}. 
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?s. 
        ?stmt rdf:object ?l.
        FILTER (isLiteral(?l)). 
        ?stmt rdf:predicate ?p. 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_property(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d ?dLabel WHERE {{  
        {prior_line}
        ?n ?d ?o.
        FILTER (ISIRI(?o)).
        OPTIONAL {{ ?d rdfs:label ?dLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['d'].value, binding.get('dLabel', binding['d']).value) for binding in ret.bindings if
            binding['d'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_property_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d ?dLabel WHERE {{  
        {prior_line}
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?n. 
        ?stmt rdf:object ?o. 
        FILTER (ISIRI(?o)). 
        ?stmt rdf:predicate ?d.
        OPTIONAL {{ ?d rdfs:label ?dLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['d'].value, binding.get('dLabel', binding['d']).value) for binding in ret.bindings if
            binding['d'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_class(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?c ?cLabel WHERE {{  
        {prior_line}
        ?n [] ?o.
        FILTER (ISIRI(?o)). 
        ?o a ?c.
        OPTIONAL {{ ?c rdfs:label ?cLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['c'].value, binding.get('cLabel', binding['c']).value) for binding in ret.bindings if
            binding['c'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_class_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?c ?cLabel WHERE {{  
        {prior_line}
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?n. 
        ?stmt rdf:object ?o. 
        FILTER (ISIRI(?o)). 
        ?o a ?c.
        OPTIONAL {{ ?c rdfs:label ?cLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['c'].value, binding.get('cLabel', binding['c']).value) for binding in ret.bindings if
            binding['c'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_literal(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d ?dLabel WHERE {{  
        {prior_line}
        ?n ?d ?l.
        FILTER (isLiteral(?l)).
        OPTIONAL {{ ?d rdfs:label ?dLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['d'].value, binding.get('dLabel', binding['d']).value) for binding in ret.bindings if
            binding['d'].value not in EXCEPTIONS]
    return dims


def list_aggr_to_literal_statement(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?d ?dLabel WHERE {{  
        {prior_line}
        ?stmt a rdf:Statement. 
        ?stmt rdf:subject ?n. 
        ?stmt rdf:object ?o. 
        FILTER (isLiteral(?o)). 
        ?stmt rdf:predicate ?d.
        OPTIONAL {{ ?d rdfs:label ?dLabel }}
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['d'].value, binding.get('dLabel', binding['d']).value) for binding in ret.bindings if
            binding['d'].value not in EXCEPTIONS]
    return dims


def list_aggr_geonames_features(prior_line, dataset, username=None):
    query = f"""SELECT DISTINCT ?p ?pLabel WHERE {{
        {prior_line}
        ?n ?p ?l. 
        FILTER (ISIRI(?l))
        ?l a <http://www.geonames.org/ontology#Feature>. 
        OPTIONAL {{ ?p rdfs:label ?pLabel }} 
    }}"""
    ret = query_endpoint_smart(query, dataset, username)
    dims = [(binding['p'].value, binding.get('pLabel', binding['p']).value) for binding in ret.bindings if
            binding['p'].value not in EXCEPTIONS]
    return dims


def max_skos_depth(prior_line, dataset, username=None):
    query = f"""PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
    SELECT ?scheme (MAX (?step) AS ?max_dist) WHERE {{  
        {prior_line}
        FILTER EXISTS {{?n skos:broader [].}}
        FILTER NOT EXISTS {{?n skos:topConceptOf ?scheme.}}
        ?n skos:inScheme ?scheme.
        ?o skos:inScheme ?scheme.
        ?o skos:topConceptOf ?scheme.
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
                 t_step ('step_no') as ?step,
                 t_direction 3) .
    }}"""
    ret = query_endpoint_base(query, dataset, username)
    return ret


def select_variable(var, dim, dim_type=None, no_label=False):
    query = dim_iri(dim)
    if dim_type in ['class']:
        query_part = f"""?n [] ?{var}. FILTER (ISIRI(?{var})) ?{var} a {query}."""
    elif dim_type in ['literal', 'date', 'property_skos', 'property']:
        query_part = f"""?n {query} ?{var}."""
    else:
        query_part = f"""
        {{ ?n [] ?{var}. FILTER (ISIRI(?{var})) ?{var} a {query}. }}
        UNION
        {{ ?n {query} ?{var}. }}"""

    if not no_label and dim_type not in ['date', 'literal']:
        query_part += f"""
        OPTIONAL {{ ?{var} rdfs:label ?{var}Label.}}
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
    ?n [] {query}.
    """
    return query_part


def filter_entity_aggr(entity_query, index):
    entity_query_split = entity_query.split('>>')
    aggr_line = entity_query_split[0]
    entity = iri_or_literal(entity_query_split[-1])

    query_part = "{ "
    aggr_line_split = aggr_line.split('>')

    for i, dim in enumerate(aggr_line_split):
        if i == 0:
            source = '?n'
        else:
            source = target

        if i == len(aggr_line_split) - 1:
            target = entity
        else:
            target = f"?f{index}_{i}"
        query_part += f"""{{ {{ {source} [] {target}. {target} a <{dim}>.}}  UNION {{ {source} <{dim}> {target}. }} }}\n"""

    query_part += ' }'

    return query_part


def filter_manual_group(query, index):
    query_part = f"""
    ?n [] ?fg_{index}. 
    {{
        SELECT ?fg_{index} ?fg_f_{index} WHERE {{
        ?fg_{index} <{PROP_MANUAL_GROUP}> [].
        ?fg_{index} <{PROP_MANUAL_GROUP}> ?fg_f_{index} OPTION (TRANSITIVE,
             t_distinct,
             t_no_cycles,
             T_shortest_only,
             t_direction 2) .
        }}
    }}
    FILTER (?fg_f_{index} = <{query}>)
    """
    return query_part


def filter_term_sources(term):
    query_part = f"""
    {{?n ?p ?s. 
    ?p a <{FULL_TEXT_PROPERTY}>.
    BIND ("{str.lower(term)}" AS ?term). 
    {contains('?s', str.lower(term))}
    }}
    """
    return query_part


def track_entity(entity):
    query = iri_or_literal(entity)
    if query.startswith('<'):
        typ = f'BIND ("uri" AS ?trackedType)'
    else:
        typ = ''
    query_part = f"""
    ?n [] {query}. 
    BIND ({query} AS ?tracked).
    {typ}
    OPTIONAL {{ {query} rdfs:label ?trackedLabel. }}
    """
    return query_part


def track_manual_group(query, index):
    query_part = f"""
    ?n [] ?tg_{index}. 
    {{
    SELECT ?tg_{index} ?tg_f_{index} WHERE {{
        ?tg_{index} <{PROP_MANUAL_GROUP}> [].
        ?tg_{index} <{PROP_MANUAL_GROUP}> ?tg_f_{index} OPTION (TRANSITIVE,
             t_distinct,
             t_no_cycles,
             T_shortest_only,
             t_direction 2) .
        }}
    }}
    FILTER (?tg_f_{index} = <{query}>)
    BIND (<{query}> AS ?tracked).
    OPTIONAL {{ <{query}> rdfs:label ?trackedLabel. }}
    BIND ("uri" AS ?trackedType).
    """
    return query_part


def track_term(term):
    query_part = f"""
    ?n ?p_t ?s_t. 
    BIND ("{str.lower(term)}" AS ?tracked). 
    ?p_t a <{FULL_TEXT_PROPERTY}>.
    {contains('?s_t', str.lower(term))}
    BIND ("term" AS ?trackedType).
    """
    return query_part


def get_edges_query_generator(scenes_generator):
    x_select = scenes_generator.dim_x.get_select_query(no_aggr=True, no_label=True)

    # Create a variable and selection query for each optional dimension
    select_optional = ""
    for dim in scenes_generator.optional_dims:
        select_optional += dim.get_select_query()

    # Create a line querying for specific entity in any dimension
    filters = [filter_entity(entity) for entity in scenes_generator.filtered_entities]

    filters += [aggr_filter.get_select_query(x_select=x_select, no_label=True) for aggr_filter in
                scenes_generator.filtered_aggr_entities]

    filters += [filter_manual_group(group, i) for i, group in enumerate(scenes_generator.filtered_manual_groups)]

    # Create a line querying for term in the properties that lead to strings
    filters += [filter_term_sources(term) for term in scenes_generator.terms_for_relationships]

    if scenes_generator.filter_combination_mode == 'AND':
        filters_queries = "\n".join(filters)
    else:
        filters_queries = "} UNION {".join(filters)
        if len(filters) > 1:
            filters_queries = '{' + filters_queries + '}'

    # Create a line querying for specific entity in any dimension
    tracked = [track_entity(entity) for entity in scenes_generator.tracked_entities]

    tracked += [aggr_filter.get_select_query(x_select=x_select) for aggr_filter in
                scenes_generator.tracked_aggr_entities]

    tracked += [track_manual_group(group, i) for i, group in enumerate(scenes_generator.tracked_manual_groups)]

    tracked += [track_term(term) for term in scenes_generator.tracked_terms]

    tracked_queries = "} UNION {".join(tracked)
    if len(tracked) > 0:
        if len(tracked) > 1:
            tracked_queries = '{' + tracked_queries + '}'
        tracked_queries = 'OPTIONAL {' + tracked_queries + '}'

    # ASSEMBLING ALL QUERY PARTS IN ORDER
    main_query = f"""
        SELECT DISTINCT *
        WHERE {{
            ?n a {dim_iri(scenes_generator.base_type)}.
            {scenes_generator.dim_x.get_select_query()}
            {filters_queries}
            {scenes_generator.dim_y.get_select_query(x_select=x_select)}
            {scenes_generator.dim_z.get_select_query(x_select=x_select)}
            {select_optional}
            {tracked_queries}
        }} ORDER BY ?x
    """

    query = f"""
    SELECT * WHERE {{
        {main_query}
    }}"""

    query_count = f"""
    SELECT COUNT(DISTINCT ?n) AS ?countn COUNT(DISTINCT ?y) AS ?county MIN(?x) AS ?minx MAX(?x) AS ?maxx WHERE {{
        {main_query}
    }}"""

    return query, query_count


def get_nested_query_generator(scenes_generator):
    x_select = scenes_generator.dim_x.get_select_query(no_aggr=True)

    # Create a variable and selection query for each optional dimension
    select_optional = ""
    for dim in scenes_generator.optional_dims:
        select_optional += dim.get_select_query()

    # Create a line querying for specific entity in any dimension
    filters = [filter_entity(entity) for entity in scenes_generator.filtered_entities]

    filters += [aggr_filter.get_select_query(x_select=x_select, no_label=True) for aggr_filter in
                scenes_generator.filtered_aggr_entities]

    filters += [filter_manual_group(group, i) for i, group in enumerate(scenes_generator.filtered_manual_groups)]

    # Create a line querying for term in the properties that lead to strings
    filters += [filter_term_sources(term) for term in scenes_generator.terms_for_relationships]

    filters_queries = "} UNION {".join(filters)
    if len(filters) > 1:
        filters_queries = '{' + filters_queries + '}'

    values_n = ' '.join([iri_or_literal(uri) for uri in scenes_generator.nested_scenes])

    # Create a line querying for specific entity in any dimension
    tracked = [track_entity(entity) for entity in scenes_generator.tracked_entities]

    tracked += [aggr_filter.get_select_query(x_select=x_select) for aggr_filter in
                scenes_generator.tracked_aggr_entities]

    tracked += [track_manual_group(group, i) for i, group in enumerate(scenes_generator.tracked_manual_groups)]

    tracked_queries = "} UNION {".join(tracked)
    if len(tracked) > 0:
        if len(tracked) > 1:
            tracked_queries = '{' + tracked_queries + '}'
        tracked_queries = 'OPTIONAL {' + tracked_queries + '}'

    # ASSEMBLING ALL QUERY PARTS IN ORDER
    main_query = f"""
        SELECT DISTINCT *
        WHERE {{
            VALUES ?n {{ {values_n} }}
            ?n a {dim_iri(scenes_generator.base_type)}.
            {scenes_generator.dim_x.get_select_query()}
            {filters_queries}
            {scenes_generator.dim_y.get_select_query(x_select=x_select)}
            {scenes_generator.dim_z.get_select_query(x_select=x_select)}
            {select_optional}
            {tracked_queries}
        }} ORDER BY ?x
    """

    query = f"""
    SELECT * WHERE {{
        {main_query}
    }}"""

    query_count = f"""
    SELECT COUNT(DISTINCT ?n) AS ?countn COUNT(DISTINCT ?y) AS ?county MIN(?x) AS ?minx MAX(?x) AS ?maxx WHERE {{
        {main_query}
    }}"""

    return query, query_count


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


def get_source_statements_query(edge, username=None):
    query = f"""
    SELECT DISTINCT ?p ?pLabel ?o ?oLabel ?start ?end
    WHERE {{
    VALUES ?n {{ {iri_or_literal(edge)} }}
    ?stmt a rdf:Statement.
    ?stmt rdf:subject ?n.
    ?stmt rdf:predicate ?p.
    OPTIONAL {{ ?p rdfs:label ?pLabelOp.}}
    BIND (COALESCE(?pLabelOp, ?p) AS ?pLabel)
    ?stmt rdf:object ?o.
    OPTIONAL {{ ?o rdfs:label ?oLabelOp.}}
    BIND (COALESCE(?oLabelOp, ?o) AS ?oLabel)
    OPTIONAL {{ ?stmt <http://hyperstorylines.com/func/rdf#propertyStart> ?start. }}
    OPTIONAL {{ ?stmt <http://hyperstorylines.com/func/rdf#propertyEnd> ?end. }}
    }}
    """
    return query


def get_barchart_query(dim):
    select = select_variable('var', dim)
    query = f"""
    SELECT ?countn ?var ?varLabel
    WHERE {{
        SELECT DISTINCT (COUNT(DISTINCT ?n) as ?countn) ?var ?varLabel
        WHERE {{
        {select}
        }} ORDER BY ?var 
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
    query = f"""SELECT DISTINCT ?entity ?entityLabel ?type ?typeLabel (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n ?p ?entity.
    ?entity rdfs:label ?entityLabel.
    {contains('?entityLabel', search.lower())}
    ?entity a ?c.
    BIND(IF(?c = skos:Concept, ?p, ?c) AS ?type)
    OPTIONAL {{?type rdfs:label ?typeLabel.}}
    }}
    """
    return query


def get_search_entity_group_query(base_type, search):
    query = f"""SELECT DISTINCT ?entity ?entityLabel ?type ?typeLabel (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n ?p ?o.
    {{
    SELECT ?o ?entity WHERE {{
        ?o <{PROP_MANUAL_GROUP}> ?entity OPTION (TRANSITIVE,
             t_distinct,
             t_no_cycles,
             T_shortest_only,
             t_direction 1) .
        }}
    }}
    ?entity rdfs:label ?entityLabel.
    {contains('?entityLabel', search.lower())}
    ?o a ?c.
    BIND(IF(?c = skos:Concept, ?p, ?c) AS ?type)
    OPTIONAL {{?type rdfs:label ?typeLabel.}}
    }}
    """
    return query


def get_search_literal_query(base_type, search):
    query = f"""SELECT DISTINCT ?entity ?entityLabel ?type (COUNT(DISTINCT ?n) as ?countn)
    WHERE {{
    ?n a <{base_type}>.
    ?n ?type ?entity.
    FILTER NOT EXISTS {{ ?type a <{FULL_TEXT_PROPERTY}>. }}
    FILTER (DATATYPE(?entity) = xsd:string)
    {contains('?entity', search.lower())}
    BIND (?entity AS ?entityLabel)
    }}
    """
    return query


def get_search_entity_feature_query(base_type, dim_select, x_select):
    query = f"""SELECT DISTINCT ?value ?valueLabel ?type (COUNT(DISTINCT ?n) as ?countn) (COUNT(DISTINCT ?entity) as ?counte) (MAX(?x) AS ?maxx) (MIN(?x) AS ?minx)
    WHERE {{
    ?n a <{base_type}>.
    {dim_select}
    {x_select if x_select not in dim_select else ''}
    }}
    """
    return query


def get_default_entity_selector(entity):
    return f"?n [] {iri_or_literal(entity)}"


def get_manual_group_entity_selector(entity):
    return f"""
    ?n [] ?f. 
    {{ SELECT ?f ?fg WHERE {{
        ?f <{PROP_MANUAL_GROUP}> [].
        ?f <{PROP_MANUAL_GROUP}> ?fg OPTION (TRANSITIVE,
             t_distinct,
             t_no_cycles,
             T_shortest_only,
             t_direction 2) .
        }}
    }}
    FILTER (?fg = <{entity}>)"""


def get_all_relationships_entity_query(base_type, entity_selector):
    query = f"""SELECT DISTINCT ?n
    WHERE {{
    ?n a <{base_type}>.
    {entity_selector}
    }}
    """
    return query


def get_edges_generator(scenes_generator):
    query, query_count = get_edges_query_generator(scenes_generator)
    # print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset, scenes_generator.username, method='POST')
    ret_count = query_endpoint_base(query_count, scenes_generator.dataset, scenes_generator.username, method='POST')
    return ret, ret_count


def get_nested_generator(scenes_generator):
    query, query_count = get_nested_query_generator(scenes_generator)
    # print(query)
    ret = query_endpoint_base(query, scenes_generator.dataset, scenes_generator.username, method='POST')
    ret_count = query_endpoint_base(query_count, scenes_generator.dataset, scenes_generator.username, method='POST')
    return ret, ret_count


def get_source_data(edge, dataset=None, username=None):
    query = get_source_query(edge, username)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_source_statements_data(edge, dataset=None, username=None):
    query = get_source_statements_query(edge, username)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_barchart_data(dim, limit=5000, dataset=None, username=None):
    query = get_barchart_query(dim)
    # print(query)
    ret = query_rollout(query, dataset, username)
    return ret


def get_barchart_entity_data(base_type, entity, dataset=None, username=None):
    query = get_barchart_entity_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username, verbose=False)
    return ret


def get_search_entity_data(base_type, entity, dataset=None, username=None):
    query = get_search_entity_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_search_entity_group_data(base_type, entity, dataset=None, username=None):
    query = get_search_entity_group_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_search_literal_data(base_type, entity, dataset=None, username=None):
    query = get_search_literal_query(base_type, entity)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret


def get_search_entity_feature_data(base_type, dim, x_select, dataset=None, username=None):
    query = get_search_entity_feature_query(base_type, dim, x_select)
    # print(query)
    ret = query_rollout(query, dataset, username)
    return ret


def get_all_relationships(base_type, entity_selector, dataset=None, username=None):
    query = get_all_relationships_entity_query(base_type, entity_selector)
    # print(query)
    ret = query_endpoint_base(query, dataset, username)
    return ret
