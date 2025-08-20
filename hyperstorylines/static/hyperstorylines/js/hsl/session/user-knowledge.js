import {loading, ready, validCssSelector} from "../hsl-utils.js";
import {
    postBackend,
    postUserKnowledgeAddToGroup,
    postUserKnowledgeDeleteGroup,
    postUserKnowledgeResetGroups
} from "../url-utils.js";

export default function userKnowledge() {
    var _hsl

    var _userGroups
    var _userGroupsMap

    var _groupSizes
    var _hiddenEntities

    var knowledge = {}

    knowledge.hsl = function (hsl) {
        _hsl = hsl
        _userGroups = {}
        _userGroupsMap = {}
        _groupSizes = {}
        _hiddenEntities = []
        createContainers()
        return knowledge
    }

    function createContainers() {
        const div = d3.select('.toolbar')
            .append('div')
            .attr('class', 'user-knowledge-modal-panel')

        const knowledgeModal = div.append('div')
            .attr('id', 'user-knowledge-modal')
            .attr('class', 'modal modal-lg fade')
            .attr('data-bs-backdrop', 'static')
            .attr('data-bs-keyboard', false)
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'scroll')

        const header = knowledgeModal.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .attr('id', 'user-knowledge-modal-title')
            .html("User Knowledge")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('aria-label', 'Close')
            .attr('data-bs-dismiss', 'modal')

        const body = knowledgeModal.append('div')
            .attr('class', 'modal-body')
            .attr('id', 'user-knowledge-modal-body')


        body.append('p')
            .attr('id', 'user-knowledge-input-label')
            .html('Give a name for your new Group :')
        body.append('input')
            .attr('id', 'user-knowledge-input')
        body
            .append('div')
            .style('overflow', 'scroll')
            .append('table')
            .attr('class', 'table table-hover')

        const footer = knowledgeModal.append('div')
            .attr('class', 'modal-footer')

        footer
            .append('button')
            .attr('id', 'user-knowledge-cancel')
            .attr('type', 'button')
            .attr('class', 'btn btn-danger')
            .html('Cancel')
            .on('click', () => knowledge.hideModal())

        footer
            .append('button')
            .attr('id', 'user-knowledge-confirm')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .html('Confirm')
    }

    // MODAL CONTROLS

    knowledge.showModal = function () {
        const modal = bootstrap.Modal.getOrCreateInstance('#user-knowledge-modal')
        modal.show()
    }

    knowledge.hideModal = function () {
        const modal = bootstrap.Modal.getOrCreateInstance('#user-knowledge-modal')
        modal.hide()
    }

    knowledge.resetContent = function () {
        d3.select('#user-knowledge-modal-title')
            .html("User Knowledge")
        d3.select('#user-knowledge-modal-body')
            .select('table')
            .selectAll('*')
            .remove()
        d3.select('#user-knowledge-input')
            .style('display', 'none')
        d3.select('#user-knowledge-input-label')
            .style('display', 'none')
    }

    knowledge.setContent = function (entities) {
        const table = d3.select('#user-knowledge-modal-body')
            .select('table')

        const head_row = table
            .append('thead')
            .append('tr')
        head_row.append('th').attr('scope', 'col').html('Name')
        head_row.append('th').attr('scope', 'col').html('Type')
        head_row.append('th').attr('scope', 'col').html('URI')

        table.append('tbody')
            .selectAll('tr')
            .data(entities)
            .enter()
            .append('tr')
            .attr('class', 'user-selected-entities')

        const res_rows = d3.selectAll('.user-selected-entities')
            .attr('test', d => {
                console.log(d)
                return ''
            })
            .attr('id', d => 'selected_' + validCssSelector(d.id))
        res_rows.append('th')
            .attr('scope', 'row')
            .html(d => d.name)
        res_rows.append('td').html(d => d.type)
        res_rows.append('td').html(d => d.id)
    }

    knowledge.handleSameAs = function () {
        // TODO Broken because the same-as pragma tanks the SPARQL engine
        // knowledge.resetContent()
        //
        // const selection = _hsl.getSelectedEntities()
        // const entities = Object.values(selection).map(d => d.entity)
        // d3.select('#user-knowledge-modal-title')
        //     .html("Mark as same entity")
        //
        // knowledge.setContent(entities)
        //
        // d3.select('#user-knowledge-confirm')
        //     .on('click', () => {
        //         const query = postUserKnowledgeSameAs(_hsl.getSession().getActive(), entities.map(d => d.id))
        //         loading()
        //         knowledge.hideModal()
        //         postBackend(query[0], query[1])
        //             .then(jsonData => {
        //                 ready()
        //                 _hsl.animatedTransition()
        //             })
        //     })
        // knowledge.showModal()
    }

    // MANUAL GROUPS

    knowledge.handleAddToManualGroup = function (group, entities) {
        knowledge.resetContent()

        d3.select('#user-knowledge-modal-title')
            .html("Add entities to group : " + group)

        knowledge.setContent(entities)

        d3.select('#user-knowledge-confirm')
            .on('click', () => {
                const query = postUserKnowledgeAddToGroup(_hsl.getSession().getActive(), group, entities.map(d => d.id))
                loading()
                entities.forEach(d => {
                    _hsl.selectEdit(d, true)
                }) // Deselect all entities that are going to be grouped, without updating right now
                knowledge.hideModal()
                postBackend(query[0], query[1])
                    .then(jsonData => {
                        ready()
                        const createdGroupId = Object.keys(jsonData.groups).find(key => jsonData.groups[key] === group)
                        _userGroupsMap = jsonData.groups_map
                        _hsl.animatedTransition(() => {
                            _hsl.moveToEntity(createdGroupId)
                        })
                    })
            })
        knowledge.showModal()

    }

    knowledge.handleNewManualGroup = function (entities) {
        knowledge.resetContent()

        d3.select('#user-knowledge-modal-title')
            .html("Create a manual group")
        d3.select('#user-knowledge-input')
            .style('display', 'block')
        d3.select('#user-knowledge-input-label')
            .style('display', 'block')
        d3.select('#user-knowledge-input').property('value', getNextName())

        knowledge.setContent(entities)

        d3.select('#user-knowledge-confirm')
            .on('click', () => {
                const group = d3.select('#user-knowledge-input').property('value')
                const query = postUserKnowledgeAddToGroup(_hsl.getSession().getActive(), group, entities.map(d => d.id))
                entities.forEach(d => {
                    _hsl.selectEdit(d, true)
                }) // Deselect all entities that are going to be grouped, without updating right now
                knowledge.hideModal()
                postBackend(query[0], query[1])
                    .then(jsonData => {
                        knowledge.setManualGroups(jsonData.groups, jsonData.groups_map)
                        const createdGroupId = Object.keys(jsonData.groups).find(key => jsonData.groups[key] === group)
                        _hsl.animatedTransition(() => {
                            _hsl.moveToEntity(createdGroupId)
                        })
                    })
            })
        knowledge.showModal()
    }

    knowledge.handleDeleteManualGroup = function (group) {
        const query = postUserKnowledgeDeleteGroup(_hsl.getSession().getActive(), group.id)
        loading()
        knowledge.hideModal()
        postBackend(query[0], query[1])
            .then(jsonData => {
                knowledge.setManualGroups(jsonData.groups, jsonData.groups_map)
                if (_hsl.isEntityFiltered(group)) {
                    _hsl.filter(group, undefined, true)
                }
                ready()
                _hsl.animatedTransition()
            })
    }

    knowledge.handleManualGroupAndFilter = function (entities, dim) {
        knowledge.resetContent()

        d3.select('#user-knowledge-modal-title')
            .html("Create a manual group to filter / track")
        d3.select('#user-knowledge-input')
            .style('display', 'block')
            .property('value', entities[0].name)
        d3.select('#user-knowledge-input-label')
            .style('display', 'block')

        knowledge.setContent(entities)

        d3.select('#user-knowledge-confirm')
            .on('click', () => {
                const group = d3.select('#user-knowledge-input').property('value')
                const query = postUserKnowledgeAddToGroup(_hsl.getSession().getActive(), group, entities.map(d => d.id))
                entities.forEach(d => {
                    _hsl.selectEdit(d, true)
                }) // Deselect all entities that are going to be grouped, without updating right now
                knowledge.hideModal()
                postBackend(query[0], query[1])
                    .then(jsonData => {
                        knowledge.setManualGroups(jsonData.groups, jsonData.groups_map)
                        const createdGroupId = Object.keys(jsonData.groups).find(key => jsonData.groups[key] === group)
                        _hsl.filter({
                            id: createdGroupId,
                            name: '🔗' + group,
                            aggr: true,
                            user_knowledge: true,
                            aggregated_nodes: entities,
                            aggregated_nodes_ids: entities.map(e => e.id),
                            type: dim
                        }, undefined, true) // Find a way to get an entity for the manual group
                        _hsl.animatedTransition(() => {
                            _hsl.moveToEntity(createdGroupId)
                        })
                    })
            })
        knowledge.showModal()
    }

    knowledge.handleManualGroupAndTrack = function (entities, dim) {
        knowledge.resetContent()

        d3.select('#user-knowledge-modal-title')
            .html("Create a manual group to filter / track")
        d3.select('#user-knowledge-input')
            .style('display', 'block')
            .property('value', entities[0].name)
        d3.select('#user-knowledge-input-label')
            .style('display', 'block')

        knowledge.setContent(entities)

        d3.select('#user-knowledge-confirm')
            .on('click', () => {
                const group = d3.select('#user-knowledge-input').property('value')
                const query = postUserKnowledgeAddToGroup(_hsl.getSession().getActive(), group, entities.map(d => d.id))
                entities.forEach(d => {
                    _hsl.selectEdit(d, true)
                }) // Deselect all entities that are going to be grouped, without updating right now
                knowledge.hideModal()
                postBackend(query[0], query[1])
                    .then(jsonData => {
                        knowledge.setManualGroups(jsonData.groups, jsonData.groups_map)
                        const createdGroupId = Object.keys(jsonData.groups).find(key => jsonData.groups[key] === group)
                        _hsl.track({
                            id: createdGroupId,
                            name: '🔗' + group,
                            aggr: true,
                            user_knowledge: true,
                            aggregated_nodes: entities,
                            aggregated_nodes_ids: entities.map(e => e.id),
                            type: dim
                        }, undefined, true) // Find a way to get an entity for the manual group
                        _hsl.animatedTransition(() => {
                            _hsl.moveToEntity(createdGroupId)
                        })
                    })
            })
        knowledge.showModal()
    }

    function getNextName() {
        const default_name = "New Group"
        var name = default_name + ' 1'
        var i = 2
        while (Object.values(_userGroups).indexOf(name) !== -1) {
            name = default_name + ' ' + i
            i++
        }
        return name
    }

    knowledge.setManualGroups = function (groups, groups_map) {
        _userGroups = groups
        _userGroupsMap = groups_map
    }

    knowledge.getManualGroups = function () {
        return _userGroups
    }

    knowledge.getManualGroupsMap = function () {
        return _userGroupsMap
    }

    knowledge.resetManualGroups = function () {
        const query = postUserKnowledgeResetGroups(_hsl.getSession().getActive())
        loading()
        return postBackend(query[0], query[1]).then(() => {
            knowledge.setManualGroups({}, {})
            _groupSizes = {}
        })
    }

    // VISUAL CONTROLS
    knowledge.manualChangeSize = function (entity, size) {
        if (size === undefined) delete _groupSizes[entity.id]
        else _groupSizes[entity.id] = size
        _hsl.animatedTransition()
    }

    knowledge.getSizeMode = function (entity) {
        return _groupSizes[entity.id]
    }

    knowledge.getAggrSize = function (entity) {
        const mode = _groupSizes[entity.id]
        if (mode === 'simple') {
            return entity.aggregated_nodes.length
        } else if (mode === 'one') {
            return 1
        }
        // Default case
        return aggrSizeRecursive(entity, 5)
    }

    function aggrSizeRecursive(node, limit = 5) {
        if (node.aggregated_nodes.length > 0) {
            if (limit <= 0) {
                console.warn("Recursive aggr")
                console.warn(node)
                return 1
            }
            try {
                return node.aggregated_nodes
                    .map(aNode => {
                        if (aNode !== node) return aggrSizeRecursive(aNode, limit - 1)
                        else return 0
                    })
                    .reduce((total, current) => total + current, 0)
            } catch (error) {
                return 1
            }
        } else {
            return 1
        }
    }

    knowledge.hideEntities = function (entities) {
        entities.forEach(e => {
            _hiddenEntities.push(e.id)
        })
        _hsl.animatedTransition()
    }

    knowledge.resetHiddenEntities = function () {
        _hiddenEntities = []
    }

    // SETTERS / GETTERS
    knowledge.serialize = function () {
        return {
            manualGroups: knowledge.getManualGroups(),
            manualGroupsMap: knowledge.getManualGroupsMap(),
            hiddenEntities: Array.from(new Set(_hiddenEntities))
        }
    }

    knowledge.reset = function () {
        knowledge.resetHiddenEntities()
        Promise.all([
            knowledge.resetManualGroups(),
        ]).then(() => {
            ready()
            _hsl.animatedTransition()
        })
    }

    return knowledge
}