import {validCssSelector} from "../../hsl-utils.js";
import {getSourceURL} from "../../url-utils.js";

export default function details() {
    var details = {}

    var _hsl

    details.hsl = function (hsl) {
        _hsl = hsl
        return details
    }

    details.addEdgesDetails = function (_data, scene, yDim) {
        const sceneDiv = d3.select('#details-accordion')
            .append('div')
            .attr('class', 'accordion-item edge-details')
            .attr('id', 'article_' + validCssSelector(scene.id))
        const showedEdges = {}
        const username = _hsl.session().getActive()
        const dataset = _data.dataset()
        const edge = scene.edge
        edge.original_edges_ids.forEach(e => {
            if (showedEdges[e]) return
            // Don't show the articles that don't have entities in the active Y dimension
            if (!_data.isEdgeVisible(edge, yDim)) return
            // UGLY HACK< IS THERE SOMETHING WRONG WITH THE GENERATION OF THE GRAPH?
            showedEdges[e] = true

            sceneDiv
                .append('h2')
                .attr('class', 'accordion-header')
                .append('button')
                .attr('class', 'accordion-button collapsed')
                .attr('type', 'button')
                .attr('data-bs-toggle', 'collapse')
                .attr('data-bs-target', "#collapse" + validCssSelector(e))
                .attr('aria-expanded', 'false')
                .attr('aria-controls', "collapse" + validCssSelector(e))
                .html('EDGE : ' + e)

            const edgeDiv = sceneDiv
                .append('div')
                .attr('id', "collapse" + validCssSelector(e))
                .attr('class', 'accordion-collapse collapse')
                .append('div')
                .attr('class', 'accordion-body')

            const namesPerDim = _data.getAllEntitiesNamesPerDimension(edge)
            var allNames = []
            for (let dim in namesPerDim) {
                allNames = allNames.concat(namesPerDim[dim])
            }
            const url = getSourceURL(username, dataset, e)
            d3.json(url).then(function (jsonData) {
                addDetails(edgeDiv, jsonData, allNames, edgePropertyContextMenu)
            })
        })
    }

    details.removeEdgesDetails = function (scene) {
        if (scene === undefined) {
            d3.selectAll('#details-accordion').selectAll('.edge-details').remove()
            return
        }
        d3.selectAll('#article_' + validCssSelector(scene.id)).remove()
    }

    details.addEntity = function (_data, entity) {
        if (entity.id.startsWith('literal_')) return
        const e = entity.id
        const entityDiv = d3.select('#details-accordion')
            .append('div')
            .attr('class', 'accordion-item entity-details')
            .attr('id', 'entity_' + validCssSelector(e))
        const datasetName = _data.dataset()
        const username = _hsl.session().getActive()

        entityDiv
            .append('h2')
            .attr('class', 'accordion-header')
            .append('button')
            .attr('class', 'accordion-button collapsed')
            .attr('type', 'button')
            .attr('data-bs-toggle', 'collapse')
            .attr('data-bs-target', "#collapse" + validCssSelector(e))
            .attr('aria-expanded', 'false')
            .attr('aria-controls', "collapse" + validCssSelector(e))
            .html(() => {
                if (entity.aggregated_nodes.length > 0) return 'AGGREGATION : ' + e
                else return 'ENTITY : ' + e
            })

        const edgeDiv = entityDiv
            .append('div')
            .attr('id', "collapse" + validCssSelector(e))
            .attr('class', 'accordion-collapse collapse')
            .append('div')
            .attr('class', 'accordion-body')

        const url = getSourceURL(username, datasetName, e)
        d3.json(url).then(function (jsonData) {
            addDetails(edgeDiv, jsonData, [], entityPropertyContextMenu)
        })

        if (entity.aggregated_nodes.length > 0) {
            addAggregationDetails(edgeDiv, entity)
        }
    }

    details.removeEntity = function (entity) {
        if (entity === undefined) {
            d3.selectAll('#details-accordion').selectAll('.entity-details').remove()
            return
        }
        const e = entity.id
        d3.selectAll('#entity_' + validCssSelector(e)).remove()

    }

    function sortDetails(a, b) {
        if (a.start === undefined) return -1
        else if (b.start === undefined) return 1
        else if (a.start > b.start) return 1
        else if (a.start < b.start) return -1
        else if (a.end > b.end) return 1
        else if (a.end < b.end) return -1
        else return 0
    }

    function addDetails(div, jsonData, allNames, contextMenu) {
        const pubDiv = div.append('div')
        if (jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label']) {
            pubDiv.append('h4').html(jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label'][0].label)
        }
        const allActive = Object.values(_hsl.getActiveDimensions()).map(dim => dim.uri)

        const priorListDiv = pubDiv.append('dl')
        const priorityDim = {
            'http://www.w3.org/2000/01/rdf-schema#label': 'Label',
            'http://www.w3.org/1999/02/22-rdf-syntax-ns#type': 'Type',
            'http://www.w3.org/2004/02/skos/core#altLabel': 'Alternative Label'
        }
        const dimListDiv = pubDiv.append('dl')
        const baseListDiv = pubDiv.append('dl')
        for (let dim in jsonData.properties) {
            const label = jsonData.properties[dim]

            var listDiv = baseListDiv
            var itemDiv
            if (priorityDim[dim] !== undefined) {
                listDiv = priorListDiv
                itemDiv = listDiv.append('dt').append('a').html(priorityDim[dim])
            } else {
                if (allActive.indexOf(dim) >= 0) listDiv = dimListDiv
                itemDiv = listDiv.append('dt').append('a').html(label)
                itemDiv
                    .append('button')
                    .attr('class', 'btn btn-outline-secondary property-interaction-button')
                    .html('▸')
                    .on('click', (event) => contextMenu(dim, label, event))
            }

            for (let obj of jsonData.objects[dim].sort(sortDetails)) {
                var objLabel = ''
                if (obj.start) objLabel += obj.start
                if (obj.start || obj.end) objLabel += ' - '
                if (obj.end) objLabel += obj.end
                if (obj.start || obj.end) objLabel += ' : '
                objLabel += obj.label

                listDiv.append('dd')
                    .attr('class', () => {
                        if (allNames.indexOf(obj.label) >= 0) return 'highlightEntity'
                        else return ''
                    })
                    .attr('uri', obj.uri)
                    .html(objLabel)
            }
        }
    }

    function addAggregationDetails(div, entity) {
        const desc = "<strong>Aggregation : " + entity.aggregated_nodes.length + " </strong>"

        const accDiv = div
            .append('div')
            .attr('class', 'accordion')
            .attr('id', 'aggDetails' + entity.id)
            .append('div')
            .attr('class', 'accordion-item')

        accDiv.append('h2')
            .attr('class', 'accordion-header')
            .append('button')
            .attr('class', 'accordion-button collapsed')
            .attr('type', 'button')
            .attr('data-bs-toggle', 'collapse')
            .attr('data-bs-target', "#collapseAggr" + validCssSelector(entity.id))
            .attr('aria-expanded', 'false')
            .attr('aria-controls', "collapseAggr" + validCssSelector(entity.id))
            .html(desc)
        const listDiv = accDiv.append('div')
            .attr('id', "collapseAggr" + validCssSelector(entity.id))
            .attr('class', 'accordion-collapse collapse')
            .append('div')
            .attr('class', 'accordion-body')
            .append('dl')

        for (let e of entity.aggregated_nodes) {
            listDiv.append('li')
                .attr('class', () => _hsl.isEntityFiltered(e) ? 'highlightEntity' : '')
                .html(e.name)
        }
    }

    function edgePropertyContextMenu(propertyUri, label, event) {
        return _hsl.propertyDimensionMenu(propertyUri, label, event)
    }

    function entityPropertyContextMenu(propertyUri, label, event) {
        const contextMenu = {}

        return d3.contextMenu(contextMenu)(event)
    }

    return details
}