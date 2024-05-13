import {getSourceURL, validCssSelector} from "./hsl-utils.js"

// ADD ARTICLES TEXT
export function addArticles(_data, scene, yDim) {
    const sceneDiv = d3.select('.hsl-article').append('div').attr('id', 'article_' + validCssSelector(scene.id))
    const showedEdges = {}
    const datasetName = _data.datasetName()
    scene.nestedScenes.forEach(e => {
        const edge = e.edge
        if (showedEdges[edge.id]) return
        // Don't show the articles that don't have entities in the active Y dimension
        if (!_data.isEdgeVisible(edge, yDim)) return
        // UGLY HACK< IS THERE SOMETHING WRONG WITH THE GENERATION OF THE GRAPH?
        showedEdges[edge.id] = true

        const edgeDiv = sceneDiv.append('div')
        edgeDiv.append('h4').html('EDGE URI: ' + edge.id)

        const namesPerDim = _data.getAllEntitiesNamesPerDimension(edge)
        var allNames = []
        for (let dim in namesPerDim) {
            allNames = allNames.concat(namesPerDim[dim])
            var title = dim.charAt(0).toUpperCase() + dim.slice(1);
            edgeDiv.append('h4').html(title + ': <b class=highlightEntity>' + namesPerDim[dim].join(', ')) + '</b>'
        }
        const p = edge.id
        const url = getSourceURL(p, datasetName)
        d3.json(url).then(function (jsonData) {
            jsonData = JSON.stringify(jsonData, null, '\t')
            const pubDiv = edgeDiv.append('div')
            // pubDiv.append('h4').html('Source: ' + p)
            allNames.forEach(name => {
                var matchIndices = jsonData.getAllIndices(name.toLowerCase())
                var next = matchIndices.next()
                var indexAccumulated = 0
                var startExtra = '<b class=highlightEntity>'
                var endExtra = '</b>'
                while (!next.done) {
                    var index = next.value.index + indexAccumulated
                    jsonData = jsonData.substring(0, index) + startExtra + jsonData.substring(index, index + name.length) + endExtra + jsonData.substring(index + name.length)
                    indexAccumulated += startExtra.length + endExtra.length
                    next = matchIndices.next()
                }
            })
            const terms = _data.searchedTermsForRelationships()
            terms.forEach(t => {
                var matchIndices = jsonData.getAllIndices(t)
                var next = matchIndices.next()
                var indexAccumulated = 0
                var startExtra = '<b class=highlightKeyword>'
                var endExtra = '</b>'
                while (!next.done) {
                    var index = next.value.index + indexAccumulated
                    jsonData = jsonData.substring(0, index) + startExtra + jsonData.substring(index, index + t.length) + endExtra + jsonData.substring(index + t.length)
                    indexAccumulated += startExtra.length + endExtra.length
                    next = matchIndices.next()
                }
            })
            pubDiv.append('pre').html(jsonData)
        })
    })
}

export function removeArticles(scene) {
    if (scene === undefined) {
        d3.selectAll('.hsl-article').selectAll('*').remove()
        return
    }
    d3.selectAll('#article_' + validCssSelector(scene.id)).remove()
}