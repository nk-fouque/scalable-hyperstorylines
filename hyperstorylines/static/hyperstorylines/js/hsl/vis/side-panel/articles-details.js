import {getSourceURL, validCssSelector} from "../../hsl-utils.js";

export default function details() {
    var details = {}

    var _hsl

    details.hsl = function (hsl) {
        _hsl = hsl
        return details
    }

    details.addArticles = function (_data, scene, yDim) {
        const sceneDiv = d3.select('#details-accordion')
            .append('div')
            .attr('class', 'accordion-item')
            .attr('id', 'article_' + validCssSelector(scene.id))
        const showedEdges = {}
        const datasetName = _data.datasetName()
        const edge = scene.edge
        edge.original_edges_ids.forEach(e => {
            if (showedEdges[e]) return
            // Don't show the articles that don't have entities in the active Y dimension
            if (!_data.isEdgeVisible(edge, yDim)) return
            // UGLY HACK< IS THERE SOMETHING WRONG WITH THE GENERATION OF THE GRAPH?
            showedEdges[e] = true

            sceneDiv
                .append('h2')
                .attr('class','accordion-header')
                .append('button')
                .attr('class', 'accordion-button collapsed')
                .attr('type','button')
                .attr('data-bs-toggle', 'collapse')
                .attr('data-bs-target', "#collapse" + validCssSelector(e))
                .attr('aria-expanded', 'false')
                .attr('aria-controls', "collapse" + validCssSelector(e))
                .html('EDGE : ' + e)

            const edgeDiv = sceneDiv
                .append('div')
                .attr('id', "collapse" + validCssSelector(e))
                .attr('class','accordion-collapse collapse')
                .append('div')
                .attr('class','accordion-body')

            const namesPerDim = _data.getAllEntitiesNamesPerDimension(edge)
            var allNames = []
            for (let dim in namesPerDim) {
                allNames = allNames.concat(namesPerDim[dim])
            }
            const url = getSourceURL(e, datasetName)
            d3.json(url).then(function (jsonData) {
                const pubDiv = edgeDiv.append('div')
                pubDiv.append('h4').html(jsonData['http://www.w3.org/2000/01/rdf-schema#label'])
                const allActive = Object.values(_hsl.getActiveDimensions())

                const priorList = pubDiv.append('dl')
                const listDiv = pubDiv.append('dl')
                for (let dim in jsonData) {
                    var div = listDiv
                    if (allActive.indexOf(dim) >= 0) div = priorList

                    div.append('dt').html(dim)
                    for (let content of jsonData[dim]) {
                        div.append('dd')
                            .attr('class', () => {
                                if (allNames.indexOf(content) >= 0) return 'highlightEntity'
                                else return ''
                            })
                            .html(content)
                    }
                }
            })
        })
    }

    details.removeArticles = function (scene) {
        if (scene === undefined) {
            d3.selectAll('#details-accordion').selectAll('*').remove()
            return
        }
        d3.selectAll('#article_' + validCssSelector(scene.id)).remove()
    }

    return details
}