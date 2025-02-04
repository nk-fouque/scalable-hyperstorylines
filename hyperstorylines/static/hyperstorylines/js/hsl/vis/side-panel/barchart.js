import * as style from '../style/stories.js'
import {loadingSummary, readySummary, validCssSelector} from "../../hsl-utils.js";

export default function barchart() {
    var barchart = {}
    var _x
    var _y
    var _hsl
    var _data
    var _dataChanged
    var _compare

    barchart.init = function () {
        _data = []
        _compare = compareValueByVisible
        return barchart
    }

    barchart.hsl = function (hsl) {
        _hsl = hsl
        createContainers()
        return barchart
    }

    barchart.reset = function () {
        d3.select('#summarySelect').selectAll('.dropdown-item').remove('*')
    }

    function createContainers() {
        const compares = {
            "number of relationships on screen": compareValueByVisible,
            "number of relationships in dataset": compareValueByData,
            "alphabetical order": compareAlphabetical
        }

        const div = d3.select('#summary-sort')

        for (let c in compares) {
            div.append('a')
                .attr('class', () => {
                    if (_compare === compares[c]) {
                        return 'dropdown-item active'
                    } else {
                        return 'dropdown-item'
                    }
                })
                .html(c)
                .on('click', (event) => {
                    d3
                        .select('#summary-sort')
                        .selectAll('.dropdown-item')
                        .classed('active', false)
                    d3
                        .select(event.target)
                        .classed('active', true)
                    _compare = compares[c]
                    d3
                        .select('#summary-sort_label')
                        .html('Sort by ' + c)
                    _hsl.drawSummary()
                })
            if (_compare === compares[c]) {
                d3.select('#summary-sort_label')
                    .html('Sort by ' + c)
            }
        }
    }

    barchart.dimensions = function (dimensions, selections) {
        d3.select('#summarySelect').selectAll().remove('*')
        const yDim = selections.dim.y
        const div = d3.select('#summarySelect')
        for (let d in dimensions) {
            div
                .append('a')
                .attr('class', () => {
                    if (d === yDim.uri) {
                        return 'dropdown-item active'
                    } else {
                        return 'dropdown-item'
                    }
                })
                .attr('id', validCssSelector(d))
                .attr('uri', d)
                .html(dimensions[d].name)
                .on('click', (event) => {
                    d3
                        .select('#summarySelect')
                        .selectAll('.dropdown-item')
                        .classed('active', false)
                    d3
                        .select(event.target)
                        .classed('active', true)
                    const type = d3.select(event.target).attr('uri')
                    d3
                        .select('#summarySelect_label')
                        .html('Type of entity (' + dimensions[type].name + ')')
                    _hsl.drawSummary()
                })
        }
        d3
            .select('#summarySelect_label')
            .html('Type of entity (' + yDim.name + ')')
    }

    barchart.data = function (entitiesDict, dataObj) {
        _dataChanged = true
        const dataEdges = dataObj.getAllEdges()
        // CHECK: MAKE SURE THINGS ARE FILTERED
        _data = []
        for (let entityId in entitiesDict) {
            const entity = entitiesDict[entityId]
            const entityNode = dataObj.getOriginalNode(entityId)
            entity.related_edges = entity.original_edges_ids.filter(e => dataEdges.indexOf(e) >= 0)
            if (entityNode !== undefined) {
                entity.entity_visible = 1
                entityNode.original_edges_ids = entity.original_edges_ids
            } else {
                entity.entity_visible = 0
                // Links entities back to their scenes in case barchart dimension is different from displayed dimensions
                entity.related_edges.forEach(eId => {
                    dataObj.narrative().scenes().forEach((s) => {
                        if (s.edge.id === eId || s.edge.original_edges_ids.indexOf(eId) >= 0) {
                            s.allRelatedEntities.push(entityId)
                            s.edge.nodes_ids.push(entityId)
                            s.characters.forEach(n => {
                                if (n.related_nodes[entity.type] === undefined) n.related_nodes[entity.type] = []
                                if (n.related_nodes[entity.type].indexOf(entityId) < 0) n.related_nodes[entity.type].push(entityId)
                            })
                        }
                    })
                })
            }
            _data.push(entity)
        }

        _data.sort(_compare)
        _data.reverse()
    }

    function compareValueByVisible(a, b) {
        var diff = a.entity_visible - b.entity_visible
        if (diff !== 0) return diff
        diff = a.related_edges.length - b.related_edges.length
        if (diff !== 0) return diff
        diff = a.original_edges_ids.length - b.original_edges_ids.length
        if (diff !== 0) return diff

        if (a.name.toLowerCase() < b.name.toLowerCase()) return 1
        else if (a.name.toLowerCase() > b.name.toLowerCase()) return -1
        else return 0
    }

    function compareValueByData(a, b) {
        var diff = a.original_edges_ids.length - b.original_edges_ids.length
        if (diff !== 0) return diff
        diff = a.entity_visible - b.entity_visible
        if (diff !== 0) return diff
        diff = a.related_edges.length - b.related_edges.length
        if (diff !== 0) return diff

        if (a.name.toLowerCase() < b.name.toLowerCase()) return 1
        else if (a.name.toLowerCase() > b.name.toLowerCase()) return -1
        else return 0
    }

    function compareAlphabetical(a, b) {
        if (a.name.toLowerCase() < b.name.toLowerCase()) return 1
        else if (a.name.toLowerCase() > b.name.toLowerCase()) return -1
        else return 0
    }

    barchart.draw = function (backgroundInteractions, entityInteractions) {
        const margin = ({top: 20, right: 0, bottom: 10, left: 60})
        const width = 200
        const barHeight = 20
        const height = Math.ceil((_data.length) * barHeight) + margin.top + margin.bottom
        const color = '#bdbdbd'
        const selectedColor = style.selectedColor()

        _x = d3.scaleLinear()
            .domain([0, d3.max(_data, d => d.original_edges_ids.length)])
            .range([margin.left, width - margin.right - margin.left])

        _y = d3.scaleBand()
            .domain(d3.range(0, _data.length))
            .range([margin.top, height - margin.bottom])
            .padding(0.1)


        const xAxis = g => g
            .attr("transform", `translate(0,${margin.top})`)
            .call(d3.axisTop(_x).ticks(4))
            .call(g => g.select(".domain").remove())

        const yAxis = g => g
            .attr("transform", `translate(${margin.left},0)`)
            .call(d3.axisLeft(_y)
                .tickFormat(i => _data[i].name).tickSizeOuter(0))
            .classed('yAxisLabel', true)

        const svg = d3.select('.hsl-barchart')
            .append('svg')
            .attr('height', height + 50)
            .attr('width', width + 10)
            .on('click', (event) => backgroundInteractions.click(event))
            .append('g')
            .attr('transform',
                'translate(' + margin.left + ',' + margin.top + ')')

        svg.append('g')
            .call(xAxis)
        svg.append('g')
            .call(yAxis)

        d3
            .select('.yAxisLabel')
            .selectAll('.tick')
            .on('mouseover', (event, d) => {
                const entity = _data[d]
                const text = barchart.entityDescriptionText(entity)
                entityInteractions.mouseOver(event, text)
            })
            .on('mouseout', (event) => {
                entityInteractions.mouseOut(event)
            })
            .on('click', (event, d) => entityInteractions.click(event, 'barchart', _data[d], 'barchart'))
        const groups = svg.append('g')
            .selectAll('.bar_g')
            .data(_data)
            .enter()
            .append('g')
            .attr('id', d => 'bar_g_' + d.id)
            .attr('class', 'bar_g')
            .attr('transform', (d, i) => 'translate(0, ' + _y(i) + ')')
        groups.append('rect')
            .attr('class', 'bar_entity_all')
            .attr('x', _x(0))
            .attr('y', 0)
            .attr('height', _y.bandwidth())
            .attr('width', d => _x(d.original_edges_ids.length) - _x(0))
            .style('fill', color)
            .style('stroke', '#3182bd')
            .style('stroke-width', 0)
            .style('opacity', 0.3)
            .on('mouseover', (event, d) => {
                const text = barchart.entityDescriptionText(d)
                entityInteractions.mouseOver(event, text)
            })
            .on('mouseout', (event) => {
                entityInteractions.mouseOut(event)
            })
            .on('click', (event, d) => entityInteractions.click(event, 'barchart', d, 'barchart'))
        groups.append('rect')
            .attr('class', 'bar_entity')
            .attr('x', _x(0))
            .attr('y', 0)
            .attr('height', _y.bandwidth())
            .attr('width', d => _x(d.related_edges.length) - _x(0))
            .style('fill', color)
            .style('stroke', '#3182bd')
            .style('stroke-width', 0)
            .on('mouseover', (event, d) => {
                const text = barchart.entityDescriptionText(d)
                entityInteractions.mouseOver(event, text)
            })
            .on('mouseout', (event) => {
                entityInteractions.mouseOut(event)
            })
            .on('click', (event, d) => entityInteractions.click(event, 'barchart', d, 'barchart'))
        _dataChanged = false
        readySummary()
    }

    barchart.clean = function () {
        loadingSummary()
        d3.select('.hsl-barchart').selectAll('*').remove()
    }

    barchart.updateSelected = function (data) {
        const isSelectionActive = data.isSelectionActive()
        d3
            .selectAll('.bar_entity')
            .style('fill', d => {
                const isSelected = data.isSelected(d.id)
                if (isSelected) {
                    return style.selectedColor()
                } else {
                    return '#bdbdbd'
                }
            })
            .style('opacity', d => {
                const isSelected = data.isSelected(d.id)
                const isRelatedSelected = data.isRelatedSelected(d.id)
                return style.getOpacity(isSelectionActive, isSelected, isRelatedSelected)
            })
        d3
            .selectAll('.bar_entity_all')
            .style('opacity', d => {
                const isSelected = data.isSelected(d.id)
                const isRelatedSelected = data.isRelatedSelected(d.id)
                return 0.3 * style.getOpacity(isSelectionActive, isSelected, isRelatedSelected)
            })
            .style('fill', d => {
                const isSelected = data.isSelected(d.id)
                if (isSelected) {
                    return style.selectedColor()
                } else {
                    return '#bdbdbd'
                }
            })
        return barchart
    }

    barchart.updateAfterFilterAndSearch = function (selectedEntities) {
        d3.selectAll('.bar_filtered_rect').remove()
        if (selectedEntities.length === 0) {
            return barchart
        }
        selectedEntities.forEach(entityId => {
            const g = d3.selectAll('#bar_g_' + validCssSelector(entityId))
            if (!g.empty()) {
                g
                    .append('rect')
                    .attr('class', 'bar_filtered_rect')
                    .attr('x', d => {
                        const w = d.name.length * 6.5
                        return _x(0) - w - 5
                    })
                    .attr('y', -2)
                    .attr('height', _y.bandwidth() + 4)
                    .attr('width', d => d.name.length * 6.5)
                    .style('fill', 'none')
                    .style('stroke-width', 2)
                    .style('stroke', '#3182bd')
            }
        })
        return barchart
    }

    barchart.entityDescriptionText = function (entity) {
        const visibleEdges = entity.related_edges.length
        const originalEdges = entity.original_edges_ids.length
        var text = entity.name + ': ' + visibleEdges + '/'
        text += originalEdges + ' relationships'
        return text
    }

    barchart.getDim = function () {
        return d3
            .select('#summarySelect')
            .select('.dropdown-item.active')
            .attr('uri')
    }

    barchart.getOrder = function () {
        return d3
            .select('#summary-sort')
            .select('.dropdown-item.active')
            .attr('uri')
    }

    // Indicates if data has changed since last drawing
    barchart.dataChanged = function () {
        return _dataChanged
    }

    return barchart.init()
}