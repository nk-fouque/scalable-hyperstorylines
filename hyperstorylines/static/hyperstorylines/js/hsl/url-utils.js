export async function postBackend(url, body) {
    const headers = new Headers();
    headers.append('X-CSRFToken', csrftoken);

    console.debug(url)
    console.debug(body)

    const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body),
        credentials: 'include'
    })

    if (!response.ok) {
        await response.text().then(text => {
            const message = `An error has occured: ${response.status} ${response.statusText} - ${text}`;
            throw new Error(message);
        })
    }

    return await response.json()
}

export function getScenesQuery(username, datasetName, selections, filteredEntities, filteredAggrEntities, termsForEntities, termsForRelationships) {
    var url = '/hyperstorylines/get_scenes/'

    var body = {
        // username: username,
        dataset: datasetName,
        baseType: selections.baseType,
        dims: selections.serialized,
        filtered: {
            entities: filteredEntities,
            aggrEntities: filteredAggrEntities,
            termsForRelationships: termsForRelationships,
            termsForEntities: '',
        },
        options: {}
    }

    var terms = ''
    if (termsForEntities.length > 0) {
        for (let i in termsForEntities) {
            const entityTerm = termsForEntities[i]
            terms += entityTerm
            if (i < termsForEntities.length - 1) {
                terms += '&'
            }
        }
        body.filtered.termsForEntities = terms
    }

    return [url, body]
}

export function getNestedScenesQuery(scene, username, datasetName, selections, filteredEntities, filteredAggrEntities, termsForEntities, termsForRelationships) {
    var url = '/hyperstorylines/get_nested_scenes/'

    var body = {
        // username: username,
        dataset: datasetName,
        baseType: selections.baseType,
        dims: selections.serialized,
        filtered: {
            entities: filteredEntities,
            aggrEntities: filteredAggrEntities,
            termsForRelationships: termsForRelationships,
            termsForEntities: '',
        },
        options: {}
    }

    const sceneToExpand = {}
    if (scene.edge.aggr) {
        var s_id = scene.edge.id
        if (s_id.startsWith('aggr_')) s_id = s_id.substring(5)
        sceneToExpand.uri = s_id
    } else {
        sceneToExpand.uri = scene.edge.id
    }
    sceneToExpand.keyEntityName = scene.keyEntity.name
    sceneToExpand.nestedEdges = scene.edge.original_edges_ids
    body.scene = sceneToExpand

    var terms = ''
    if (termsForEntities.length > 0) {
        for (let i in termsForEntities) {
            const entityTerm = termsForEntities[i]
            terms += entityTerm
            if (i < termsForEntities.length - 1) {
                terms += '&'
            }
        }
        body.filtered.termsForEntities = terms
    }

    return [url, body]
}

export function getDimensionsForAggrQuery(username, datasetName, aggr) {
    var url = '/hyperstorylines/get_dimensions_aggr/'

    var body = {
        // username: username,
        dataset: datasetName,
        dim: aggr
    }

    return [url, body]
}

export function getBarchartDataURL(datasetName, dim, baseType) {
    var url = '/hyperstorylines/get_barchart_data/?name=' + datasetName + '&type=' + encodeURIComponent(baseType) + '&dim=' + encodeURIComponent(dim)
    return url
}

export function getBaseTypesURL(name) {
    return '/hyperstorylines/get_base_types/?q=' + name
}

export function getDimensionsURL(name, uri) {
    return '/hyperstorylines/get_dimensions/?q=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(uri)
}

export function getDatasetsAvailableURL() {
    return '/hyperstorylines/datasets-available'
}

export function getSourceURL(sourceName, datasetName) {
    return '/hyperstorylines/get_source/?q=' + encodeURIComponent(sourceName) + '&i=' + datasetName
}

export function getSearchEntitiesUrl(name, base, input, strings) {
    return '/hyperstorylines/get_search_entity/?name=' + encodeURIComponent(name) + '&base=' + encodeURIComponent(base) + '&search=' + encodeURIComponent(input) + '&strings=' + strings
}

export function getEntityRelationshipsUrl(name, base, input) {
    return '/hyperstorylines/get_entity_relationships/?name=' + encodeURIComponent(name) + '&base=' + encodeURIComponent(base) + '&entity=' + encodeURIComponent(input)
}

export function getLoginUrl(username) {
    return '/hyperstorylines/login/';
}
