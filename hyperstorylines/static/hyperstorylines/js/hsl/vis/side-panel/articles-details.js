import {validCssSelector} from "../../hsl-utils.js";
import {getSourceURL} from "../../url-utils.js";
import * as style from "../style/stories.js";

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
        const username = _hsl.getSession().getActive()
        const dataset = _data.dataset()
        const edge = scene.edge
        edge.original_edges_ids.forEach(e => {
            if (showedEdges[e]) return
            // Don't show the articles that don't have entities in the active Y dimension
            if (!_data.isEdgeVisible(edge, yDim)) return
            // UGLY HACK< IS THERE SOMETHING WRONG WITH THE GENERATION OF THE GRAPH?
            showedEdges[e] = true

            const accordionButton = sceneDiv
                .append('h2')
                .attr('class', 'accordion-header')
                .append('button')
                .attr('class', 'accordion-button collapsed')
                .attr('type', 'button')
                .attr('data-bs-toggle', 'collapse')
                .attr('data-bs-target', "#collapse" + validCssSelector(e))
                .attr('aria-expanded', 'false')
                .attr('aria-controls', "collapse" + validCssSelector(e))
                .html('RELATIONSHIP : ' + e)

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
                if (jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label']) {
                    const label = jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label'][0].name
                    accordionButton.html('RELATIONSHIP : ' + label)
                }
                addDetails(edgeDiv, jsonData, allNames, edgePropertyContextMenu, entityContextMenu)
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
        const e = entity.name ? entity.name : entity.id
        const entityDiv = d3.select('#details-accordion')
            .append('div')
            .attr('class', 'accordion-item entity-details')
            .attr('id', 'entity_' + validCssSelector(entity.id))
        const datasetName = _data.dataset()
        const username = _hsl.getSession().getActive()

        const accordionButton = entityDiv
            .append('h2')
            .attr('class', 'accordion-header')
            .append('button')
            .attr('class', 'accordion-button collapsed')
            .attr('type', 'button')
            .attr('data-bs-toggle', 'collapse')
            .attr('data-bs-target', "#collapse" + validCssSelector(entity.id))
            .attr('aria-expanded', 'false')
            .attr('aria-controls', "collapse" + validCssSelector(entity.id))
            .html(() => {
                if (entity.aggregated_nodes.length > 0) {
                    if (entity.user_knowledge) return 'MANUAL AGGREGATION : 🔗 ' + e
                    else return 'AGGREGATION : ' + e
                } else return 'ENTITY : ' + e
            })

        const edgeDiv = entityDiv
            .append('div')
            .attr('id', "collapse" + validCssSelector(entity.id))
            .attr('class', 'accordion-collapse collapse')
            .append('div')
            .attr('class', 'accordion-body')

        if (!entity.id.startsWith('literal_')) {
            const url = getSourceURL(username, datasetName, entity.id)
            d3.json(url).then(function (jsonData) {
                if (jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label']) {
                    const label = jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label'][0].name
                    accordionButton.html(() => {
                        if (entity.aggregated_nodes.length > 0) {
                            if (entity.user_knowledge) return 'MANUAL AGGREGATION : 🔗 ' + label
                            else return 'AGGREGATION : ' + label
                        } else return 'ENTITY : ' + label
                    })
                }
                addDetails(edgeDiv, jsonData, [], entityPropertyContextMenu, entityContextMenu)
            })
        }

        if (entity.aggregated_nodes.length > 0) {
            addAggregationDetails(edgeDiv, entity, entityContextMenu)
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

    details.updateSelected = function (data) {
        d3.selectAll('.detailLink')
            .style('font-weight', d => {
                const originalNode = data.getOriginalNode(d.id)
                if (originalNode === undefined) return null
                const isSelected = data.isEntitySelected(originalNode)
                const isProxySelected = data.isEntityProxySelected(originalNode)
                const isSelectedEditing = data.isEntitySelectedEditing(originalNode)
                return style.getTextFontWeight(isSelected, isProxySelected, isSelectedEditing)
            })
            .style('color', d => {
                const originalNode = data.getOriginalNode(d.id)
                if (originalNode === undefined) return null
                const isSelected = data.isEntitySelected(originalNode)
                const isProxySelected = data.isEntityProxySelected(originalNode)
                const isSelectedEditing = data.isEntitySelectedEditing(originalNode)
                const isTerm = originalNode.isTerm || originalNode.isTracked
                return style.getTextColor(isSelected, isTerm, isProxySelected, isSelectedEditing)
            })
    }

    function sortDetails(a, b) {
        if (a.start === undefined && b.start === undefined) {
            if (a.end === undefined && b.end === undefined) return 0
            else if (a.end === undefined) return -1
            else return 1
        } else if (a.start === undefined) return -1
        else if (b.start === undefined) return 1
        else if (a.start < b.start) return -1
        else if (a.start > b.start) return 1
        else if (a.end < b.end) return -1
        else if (a.end > b.end) return 1
        else return 0
    }

    function addDetails(div, jsonData, allNames, propertyContextMenu, entityContextMenu) {
        if (jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label']) {
            div.append('h4').html(jsonData.objects['http://www.w3.org/2000/01/rdf-schema#label'][0].name)
        }
        const allActive = Object.values(_hsl.getActiveDimensions()).map(dim => dim?.id)

        const priorListDiv = div.append('dl')
        const priorityDim = {
            'uri': 'URI',
            'http://www.w3.org/2000/01/rdf-schema#label': 'Label',
            'http://www.w3.org/1999/02/22-rdf-syntax-ns#type': 'Type',
            'http://www.w3.org/2004/02/skos/core#altLabel': 'Alternative Label'
        }
        const dimListDiv = div.append('dl')
        const baseListDiv = div.append('dl')
        for (let dim in jsonData.properties) {
            const label = jsonData.properties[dim]

            var listDiv = baseListDiv
            var propDiv
            if (priorityDim[dim] !== undefined) {
                listDiv = priorListDiv
                propDiv = listDiv.append('details')
                propDiv.append('summary').style('font-weight', 'bold').html(priorityDim[dim])
            } else {
                if (allActive.indexOf(dim) >= 0) listDiv = dimListDiv
                propDiv = listDiv.append('details')
                const propHead = propDiv.append('summary')
                propHead
                    .append('button')
                    .attr('class', 'btn btn-outline-secondary property-interaction-button')
                    .html('≡')
                    .on('click', (event) => propertyContextMenu(dim, label, event))
                propHead.append('a').style('font-weight', 'bold').html(label)
            }

            propDiv
                .selectAll('p')
                .data(jsonData.objects[dim].sort(sortDetails))
                .enter()
                .append('p')
                .attr('class', (d) => {
                    var cls = ''
                    // if (allNames.indexOf(obj.name) >= 0) cls += 'highlightEntity '
                    if (!d.id.startsWith('literal_') && dim !== 'uri') cls += 'detailLink'
                    return cls
                })
                .attr('uri', d => d.id)
                .on('click', (event, d) => {
                    if (d.id.startsWith('literal_') && dim !== 'uri') return
                    const originalNode = _hsl.getOriginalNode(d.id)
                    if (originalNode !== undefined) _hsl.select(originalNode)
                })
                .on('contextmenu', (event, d) => {
                    if (d.id.startsWith('literal_') && dim !== 'uri') return
                    else return entityContextMenu(d.id, d.name, dim, event)
                })
                .html((d) => {
                    var objLabel = d.name
                    if (d.start || d.end) objLabel += ': ['
                    if (d.start) objLabel += d.start
                    if (d.start || d.end) objLabel += ' ~ '
                    if (d.end) objLabel += d.end
                    if (d.start || d.end) objLabel += ']'
                    return objLabel
                })
        }
    }

    function addAggregationDetails(div, entity, entityContextMenu) {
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

        listDiv.selectAll('li')
            .data(entity.aggregated_nodes)
            .enter()
            .append('li')
            .attr('class', 'detailLink')
            .on('click', (event, d) => {
                _hsl.select(d)
            })
            .on('contextmenu', (event, d) => {
                entityContextMenu(d.id, d.name, d.type, event)
            })
            .html(d => d.name)
    }

    function edgePropertyContextMenu(propertyUri, label, event) {
        return _hsl.propertyDimensionMenu(propertyUri, label, event)
    }

    function entityPropertyContextMenu(propertyUri, label, event) {
        return _hsl.propertyAggregationMenu(propertyUri, label, event)
    }

    function entityContextMenu(entityUri, entityLabel, propertyUri, event) {
        var originalNode = _hsl.getOriginalNode(entityUri)
        if (originalNode === undefined) {
            originalNode = {
                id: entityUri,
                name: entityLabel,
                type: propertyUri,
                aggregated_nodes: [],
                aggregated_nodes_ids: [],
            }
        }
        const entityMenu = _hsl.getEntityInteractions().contextMenu('details', originalNode)
        if (entityMenu) d3.contextMenu(entityMenu)(event)
    }

    return details
}