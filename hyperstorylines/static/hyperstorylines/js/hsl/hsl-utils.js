export function getTranslateCoordinates(node) {
    const transform = node.getAttribute('transform')
    const result = {
        x: 0,
        y: 0
    }
    if (transform !== null) {
        const indexStartParentesis = transform.indexOf('(')
        const indexComma = transform.indexOf(',')
        result.x = Number(transform.substring(indexStartParentesis + 1, indexComma))
        result.y = Number(transform.substring(indexComma + 1, transform.length - 1))
    }
    return result
}

export function cleanName(string) {
    var result = string
    const to_replace = ['-', '(', ')', ' ', '.']
    to_replace.forEach(c => {
        result = replaceAll(result, c, '')
    })
    return result
}

export function getLinkGroupId(d, i) {

    var result = 'link-S-'
    var source = d.source
    if (source.scene) {
        result += 'scene-' + source.scene.id + '-'
    }
    result += 'char-' + source.character.id
    result += '-T-'
    var target = d.target
    if (target.scene) {
        result += 'scene-' + target.scene.id + '-'
    }
    result += 'char-' + target.character.id
    return validCssSelector(result)
}

function escapeRegExp(string) {
    return string.replace(/[.*+\-?^${}()|[\]\\]/g, '\\$&') // $& means the whole matched string
}

export function replaceAll(str, find, _replace) {
    return str.replace(new RegExp(escapeRegExp(find), 'g'), _replace)
}

export function nameCutter(name) {
    return name.substring(0, 20)
}

String.prototype.getAllIndices = function (strFind) {
    const regex = new RegExp(strFind, "ig");
    return this.matchAll(regex);
};

export function validCssSelector(str) {
    const regex = /[ ~!@$%^&*()+=,./';:"?><\[\]\\{}|`#]/ig
    return str.replaceAll(regex, '_')
}

export function getScenesURL(selections, datasetName, filteredEntities, filteredAggrEntities, termsForEntities, termsForRelationships) {
    var url = '/hyperstorylines/get_scenes/?name=' + datasetName
    url += '&type=' + encodeURIComponent(selections.baseType)
    var dims = []
    for (let d in selections.dim) {
        url += '&' + d + 'Dim=' + encodeURIComponent(selections.dim[d].uri)
        dims.push(selections.dim[d].uri)
    }
    var optDims = []
    for (let d of selections.displays['coordinated-view']) {
        if (dims.indexOf(d) < 0) {
            optDims.push(d)
        }
    }
    for (let d of selections.displays['time-glyph']) {
        if (dims.indexOf(d) < 0) {
            optDims.push(d)
        }
    }
    // DIMS for optional
    if (optDims.length > 0) {
        url += '&optDims='
        for (let i in optDims) {
            const dim = optDims[i]
            url += encodeURIComponent(dim)
            if (i < optDims.length - 1) {
                url += '+'
            }
        }
    }

    // Dim types
    for (let d in selections.dim) {
        url += '&' + d + 'DimType=' + encodeURIComponent(selections.dim[d].type)
    }

    // Aggregations
    for (let a in selections.aggr) {
        const aggr = selections.aggr[a]
        if (aggr === undefined) continue
        url += '&' + a + 'Aggr=' + encodeURIComponent(aggr.map(x => x.entity_type).join('>'))
        url += '&' + a + 'AggrType=' + encodeURIComponent(aggr.map(x => x.aggregator_type).join('>'))
    }
    url += '&xDimOrder=' + selections.order.x
    url += '&yDimOrder=' + selections.order.y
    url += '&zDimOrder=' + selections.order.z

    if (selections.dates.xFrom !== undefined) {
        url += '&xFrom=' + selections.dates.xFrom
    }
    if (selections.dates.xTo !== undefined) {
        url += '&xTo=' + selections.dates.xTo
    }

    if (selections.colors !== undefined) {
        url += '&yColors=' + encodeURIComponent(selections.colors)
        url += '&colorAggrType=' + encodeURIComponent(selections.colorType)
    }

    // FILTERED ENTITIES
    if (filteredEntities.length > 0) {
        url += '&filteredEntities='
        for (let i in filteredEntities) {
            const entityId = filteredEntities[i]
            url += encodeURIComponent(entityId)
            if (i < filteredEntities.length - 1) {
                url += '+'
            }
        }
    }

    // FILTERED AGGR ENTITIES
    if (filteredAggrEntities.length > 0) {
        url += '&filteredAggrEntities='
        for (let i in filteredAggrEntities) {
            const entityId = filteredAggrEntities[i]
            url += encodeURIComponent(entityId)
            if (i < filteredAggrEntities.length - 1) {
                url += encodeURIComponent('&')
            }
        }
    }

    // SEARCHED TERMS FOR ENTITIES
    if (termsForEntities.length > 0) {
        url += '&termsForEntities='
        for (let i in termsForEntities) {
            const entityTerm = termsForEntities[i]
            url += encodeURIComponent(entityTerm)
            if (i < termsForEntities.length - 1) {
                url += encodeURIComponent('&')
            }
        }
    }

    // SEARCHED TERMS FOR RELATIONSHIPS
    if (termsForRelationships.length > 0) {
        url += '&termsForRelationships='
        for (let i in termsForRelationships) {
            const entityId = termsForRelationships[i]
            url += encodeURIComponent(entityId)
            if (i < termsForRelationships.length - 1) {
                url += '+'
            }
        }
    }
    return url
}

export function getNestedScenesURL(scene, selections, datasetName, filteredEntities, filteredAggrEntities, termsForEntities, termsForRelationships) {
    var url = '/hyperstorylines/get_nested_scenes/?name=' + datasetName
    url += '&type=' + encodeURIComponent(selections.baseType)
    for (let d in selections.dim) {
        url += '&' + d + 'Dim=' + encodeURIComponent(selections.dim[d].uri)
    }

    // Dim types
    for (let d in selections.dim) {
        url += '&' + d + 'DimType=' + encodeURIComponent(selections.dim[d].type)
    }

    // Aggregations
    for (let a in selections.aggr) {
        const aggr = selections.aggr[a]
        if (aggr === undefined) continue
        url += '&' + a + 'Aggr=' + encodeURIComponent(aggr.map(x => x.entity_type).join('>'))
        url += '&' + a + 'AggrType=' + encodeURIComponent(aggr.map(x => x.aggregator_type).join('>'))
    }
    url += '&scene_to_expand='
    if (scene.edge.aggr) {
        var s_id = scene.edge.id
        if (s_id.startsWith('aggr_')) s_id = s_id.substring(5)
        url += encodeURIComponent(s_id)
    } else {
        url += encodeURIComponent(scene.edge.id)
    }
    url += '&xDimOrder=' + selections.order.x
    url += '&yDimOrder=' + selections.order.y
    url += '&zDimOrder=' + selections.order.z

    if (selections.colors !== undefined) {
        url += '&yColors=' + encodeURIComponent(selections.colors)
        url += '&colorAggrType=' + encodeURIComponent(selections.colorType)
    }
    // TODO: is there a smarter way to have this info?
    url += '&keyEntityName=' + scene.keyEntity.name

    // FILTERED ENTITIES
    if (filteredEntities.length > 0) {
        url += '&filteredEntities='
        for (let i in filteredEntities) {
            const entityId = filteredEntities[i]
            url += encodeURIComponent(entityId)
            if (i < filteredEntities.length - 1) {
                url += '+'
            }
        }
    }

    // FILTERED AGGR ENTITIES
    if (filteredAggrEntities.length > 0) {
        url += '&filteredAggrEntities='
        for (let i in filteredAggrEntities) {
            const entityId = filteredAggrEntities[i]
            url += encodeURIComponent(entityId)
            if (i < filteredAggrEntities.length - 1) {
                url += encodeURIComponent('&')
            }
        }
    }

    // SEARCHED TERMS FOR ENTITIES
    if (termsForEntities.length > 0) {
        url += '&termsForEntities='
        for (let i in termsForEntities) {
            const entityTerm = termsForEntities[i]
            url += encodeURIComponent(entityTerm)
            if (i < termsForEntities.length - 1) {
                url += encodeURIComponent('&')
            }
        }
    }

    // SEARCHED TERMS FOR RELATIONSHIPS
    if (termsForRelationships.length > 0) {
        url += '&termsForRelationships='
        for (let i in termsForRelationships) {
            const entityId = termsForRelationships[i]
            url += encodeURIComponent(entityId)
            if (i < termsForRelationships.length - 1) {
                url += '+'
            }
        }
    }
    return url
}

export function narrativeLink(d) {
    var curvature = 0.5;
    var x0, x1, y0, y1, cx0, cy0, cx1, cy1, ci;
    x0 = d[0][0]
    y0 = d[0][1]
    x1 = d[1][0]
    y1 = d[1][1]
    ci = d3.interpolateNumber(x0, x1);
    cx0 = ci(curvature);
    cy0 = y0;
    cx1 = ci(1 - curvature);
    cy1 = y1;
    return "M" + x0 + "," + y0 +
        "C" + cx0 + "," + cy0 +
        " " + cx1 + "," + cy1 +
        " " + x1 + "," + y1;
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

export function getDimensionsForAggrURL(name, aggr) {
    var url = '/hyperstorylines/get_dimensions_aggr/?q=' + name
    url += '&aggDim=' + encodeURIComponent(aggr.map(x => x.entity_type).join('>'))
    url += '&dimType=' + encodeURIComponent(aggr.map(x => x.aggregator_type).join('>'))
    return url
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

export function loading() {
    d3.selectAll('.hsl-container').style('opacity', 0.7)
    d3.select('.loading').style('visibility', 'visible').style('pointer-events', 'all')
}

export function ready() {
    d3.selectAll('.hsl-container').style('opacity', 1)
    d3.select('.loading').style('visibility', 'hidden').style('pointer-events', 'none')
}

export function loadingSummary() {
    d3.selectAll('.hsl-barchart').style('opacity', 0.7)
    d3.select('.loading-summary').style('display', 'block').style('pointer-events', 'all')
}

export function readySummary() {
    d3.selectAll('.hsl-barchart').style('opacity', 1)
    d3.select('.loading-summary').style('display', 'none').style('pointer-events', 'none')
}