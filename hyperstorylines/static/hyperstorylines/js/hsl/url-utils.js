// UTIL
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
            const message = `${url} - An error has occured: ${response.status} ${response.statusText} - ${text}`;
            throw new Error(message);
        })
    }

    return await response.json()
}

// MAIN QUERIES NEEDING A POST
export function getScenesQuery(options, dataset, selections, serializedFilter, serializedTracker) {
    var url = '/hyperstorylines/get_scenes/'

    var body = {
        username: options.getSession().getActive(),
        dataset: dataset.uri,
        baseType: selections.baseType,
        dims: selections.serialized,
        geometry: selections.geometry,
        filtered: serializedFilter,
        tracked: serializedTracker,
        userKnowledge: options.getSession().userKnowledge().serialize(),
        options: options.serialize()
    }

    return [url, body]
}

export function getNestedScenesQuery(scene, options, dataset, selections, serializedFilter, serializedTracker) {
    var url = '/hyperstorylines/get_nested_scenes/'

    var body = {
        username: options.getSession().getActive(),
        dataset: dataset.uri,
        baseType: selections.baseType,
        dims: selections.serialized,
        filtered: serializedFilter,
        tracked: serializedTracker,
        userKnowledge: options.getSession().userKnowledge().serialize(),
        options: options.serialize()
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

    return [url, body]
}

// POST SESSION
export function postCurrentDataset(username, dataset) {
    var url = '/hyperstorylines/set_current_dataset/'

    var body = {
        username: username,
        dataset: dataset.uri,
    }

    return [url, body]
}

export function postCurrentBaseType(username, typeUri) {
    var url = '/hyperstorylines/set_current_base_type/'

    var body = {
        username: username,
        baseType: typeUri,
    }

    return [url, body]
}

export function postUserKnowledgeSameAs(username, entities) {
    var url = '/hyperstorylines/post_group_same_as/'

    var body = {
        username: username,
        uris: entities,
        keep: []
    }

    return [url, body]

}

export function postUserKnowledgeAddToGroup(username, group, entities) {
    var url = '/hyperstorylines/post_group_manual/'

    var body = {
        username: username,
        group: group,
        uris: entities,
        keep: []
    }

    return [url, body]

}

export function postUserKnowledgeDeleteGroup(username, group) {
    var url = '/hyperstorylines/post_group_delete_manual/'

    var body = {
        username: username,
        group: group
    }

    return [url, body]

}

export function postUserKnowledgeResetGroups(username) {
    var url = '/hyperstorylines/post_reset_group_manual/'

    var body = {
        username: username,
    }

    return [url, body]

}

// OTHER QUERIES NEEDING POST
export function getDimensionsForAggrQuery(username, dataset, aggr) {
    var url = '/hyperstorylines/get_dimensions_aggr/'
    const dim = aggr
    while (aggr) {
        aggr.optional = false
        aggr = aggr.aggr
    }

    var body = {
        username: username,
        dataset: dataset.uri,
        dim: dim
    }

    return [url, body]
}

export function getEntityRelationshipsQuery(options, dataset, base, input, dim) {
    var url = '/hyperstorylines/get_entity_relationships/'
    if (dim !== undefined) {
        var aggr = dim
        while (aggr.aggr) {
            aggr = aggr.aggr
            aggr.optional = false
        }
        aggr.filtered = input
    }

    var body = {
        username: options.getSession().getActive(),
        dataset: dataset.uri,
        baseType: base,
        entityQuery: dim,
        entity: input,
        userKnowledge: options.getSession().userKnowledge().serialize()
    }

    return [url, body]
}

export function getSearchEntitiesFeatureQuery(username, dataset, base, timeDim, dim) {
    var url = '/hyperstorylines/get_search_entities_feature/'

    timeDim.aggr = undefined

    var body = {
        username: username,
        dataset: dataset.uri,
        baseType: base,
        timeDim: timeDim,
        entityDim: dim,
    }

    return [url, body]
}

// GET QUERIES
export function getBarchartDataURL(username, dataset, dim, baseType) {
    var url = '/hyperstorylines/get_barchart_data/?dataset=' + dataset.uri + '&type=' + encodeURIComponent(baseType) + '&dim=' + encodeURIComponent(dim) + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}

export function getBaseTypesURL(username, dataset) {
    const url = '/hyperstorylines/get_base_types/?dataset=' + dataset.uri + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}


export function getDimensionsURL(username, dataset, uri) {
    const url = '/hyperstorylines/get_dimensions/?dataset=' + encodeURIComponent(dataset.uri) + '&type=' + encodeURIComponent(uri) + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}

export function getDatasetsAvailableURL(username) {
    const url = '/hyperstorylines/datasets-available'
    console.debug(url)
    return url
}

export function getSourceURL(username, dataset, sourceName) {
    const url = '/hyperstorylines/get_source/?q=' + encodeURIComponent(sourceName) + '&dataset=' + encodeURIComponent(dataset.uri) + '&username=' + encodeURIComponent(username)
    console.debug(url)
    return url
}

export function getSearchEntitiesUrl(username, dataset, base, input, strings) {
    const url = '/hyperstorylines/get_search_entity/?dataset=' + encodeURIComponent(dataset.uri) + '&username=' + encodeURIComponent(username) + '&base=' + encodeURIComponent(base) + '&search=' + encodeURIComponent(input) + '&strings=' + strings
    console.debug(url)
    return url
}

export function getEntityRelationshipsUrl(username, dataset, base, input) {
    const url = '/hyperstorylines/get_entity_relationships/?dataset=' + encodeURIComponent(dataset.uri) + '&username=' + encodeURIComponent(username) + '&base=' + encodeURIComponent(base) + '&entity=' + encodeURIComponent(input)
    console.debug(url)
    return url
}

export function getLoginUrl(username) {
    const url = '/hyperstorylines/login/';
    console.debug(url)
    return url
}