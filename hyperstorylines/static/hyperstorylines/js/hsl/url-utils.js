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
        username: username,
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
        username: username,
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
        username: username,
        dataset: datasetName,
        dim: aggr
    }

    return [url, body]
}

export function postCurrentDataset(username, datasetName) {
    var url = '/hyperstorylines/set_current_dataset/'

    var body = {
        username: username,
        dataset: datasetName,
    }

    return [url, body]
}

export function getBarchartDataURL(username, datasetName, dim, baseType) {
    var url = '/hyperstorylines/get_barchart_data/?name=' + datasetName + '&type=' + encodeURIComponent(baseType) + '&dim=' + encodeURIComponent(dim) + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}

export function getBaseTypesURL(username, datasetName) {
    const url = '/hyperstorylines/get_base_types/?q=' + datasetName + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}


export function getDimensionsURL(username, datasetName, uri) {
    const url = '/hyperstorylines/get_dimensions/?q=' + encodeURIComponent(datasetName) + '&type=' + encodeURIComponent(uri) + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}

export function getDatasetsAvailableURL(username) {
    const url = '/hyperstorylines/datasets-available'
    console.debug(url)
    return url
}

export function getSourceURL(username, datasetName, sourceName) {
    const url = '/hyperstorylines/get_source/?q=' + encodeURIComponent(sourceName) + '&i=' + datasetName
    console.debug(url)
    return url
}

export function getSearchEntitiesUrl(username, datasetName, base, input, strings) {
    const url = '/hyperstorylines/get_search_entity/?name=' + encodeURIComponent(datasetName) + '&username=' + encodeURIComponent(username) + '&base=' + encodeURIComponent(base) + '&search=' + encodeURIComponent(input) + '&strings=' + strings
    console.debug(url)
    return url
}

export function getEntityRelationshipsUrl(username, datasetName, base, input) {
    const url = '/hyperstorylines/get_entity_relationships/?name=' + encodeURIComponent(datasetName) + '&username=' + encodeURIComponent(username) + '&base=' + encodeURIComponent(base) + '&entity=' + encodeURIComponent(input)
    console.debug(url)
    return url
}

export function getLoginUrl(username) {
    const url = '/hyperstorylines/login/';
    console.debug(url)
    return url
}