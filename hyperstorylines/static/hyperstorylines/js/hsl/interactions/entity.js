export default function entityInteractions() {
    var interaction = {
        clickedOnce: false,
        timerClick: undefined
    }
    var _hsl
    interaction.hsl = function (hsl) {
        _hsl = hsl
        return interaction
    }
    interaction.click = function (event, source, entity, dim, toCopy = undefined) {
        console.debug(entity)
        d3.contextMenu('close');
        event.stopPropagation();
        if (event.shiftKey || event.ctrlKey || event.metaKey) {
            shiftClick(source, entity, dim, toCopy)
        } else {
            if (interaction.clickedOnce) {
                interaction.runDoubleClick(source, entity, dim)
            } else {
                interaction.timerClick = setTimeout(function () {
                    interaction.runSimpleClick(source, entity, dim, toCopy)
                }, 230)
                interaction.clickedOnce = true
            }
        }
    }
    interaction.runSimpleClick = function (source, entity, dim, toCopy) {
        click(source, entity, dim, toCopy)
        interaction.clickedOnce = false
    }

    interaction.runDoubleClick = function (source, entity, dim) {
        interaction.clickedOnce = false
        clearTimeout(interaction.timerClick)
        doubleClick(source, entity, dim)
    }

    function click(source, entity, dim, toCopy) {
        if (entity.isFake) return
        if (dim[0] === 'z' && _hsl.getActiveDimensions()['z'].uri === "http://www.w3.org/2000/01/rdf-schema#label") return
        _hsl.select(entity)
    }

    function shiftClick(source, entity, dim, toCopy) {
        if (entity.isFake) return
        if (dim[0] === 'z' && _hsl.getActiveDimensions()['z'].uri === "http://www.w3.org/2000/01/rdf-schema#label") return
        _hsl.selectEdit(entity)
    }

    function doubleClick(source, entity, dim) {
        if (entity.isFake) return
        if (dim[0] === 'z' && _hsl.getActiveDimensions()['z'].uri === "http://www.w3.org/2000/01/rdf-schema#label") return
        if (source === 'barchart') {
            _hsl.filter(entity)
        } else {
            _hsl.filter(entity, dim)
        }
    }

    interaction.mouseOver = function (event, text, target) {
        var tooltipText = text
        if (target !== undefined) {
            const color = _hsl.getColorAggName(target)
            if (color !== '') {
                tooltipText += ' : ' + color
            }
        }
        if (event.shiftKey || event.ctrlKey || event.metaKey) {
            event.target.style.cursor = 'copy'
        }
        d3.select('.tooltip')
            .transition()
            .duration(200)
            .style('opacity', 0.9)
        d3.select('.tooltip')
            .html(tooltipText)
            .style('left', event.pageX + 'px')
            .style('top', event.pageY - 28 + 'px')
    }
    interaction.mouseOut = function (event) {
        event.target.style.cursor = 'pointer'
        d3.select('.tooltip')
            .transition()
            .duration(500)
            .style('opacity', 0)
    }

    interaction.contextMenu = function (source, entity, dim, toCopy, dimension) {
        if (typeof dim === 'string' && dim[0] === 'z' && _hsl.getActiveDimensions()['z'].uri === "http://www.w3.org/2000/01/rdf-schema#label") return
        const entityMenu = [
            {title: () => entity.name},
            {
                title: function () {
                    if (_hsl.isEntitySelected(entity)) {
                        return 'Deselect'
                    } else {
                        return 'Select'
                    }
                },
                action: function () {
                    _hsl.select(entity)
                },
                disabled: false // optional, defaults to false
            },
            {
                title: function () {
                    if (_hsl.isEntityDirectlyFiltered(entity)) {
                        return 'Remove From Filter'
                    } else {
                        return 'Add to Filter'
                    }
                },
                action: function () {
                    _hsl.filter(entity, dimension)
                }
            },
            {
                title: function () {
                    if (_hsl.isEntityTracked(entity)) {
                        return 'Stop Tracking'
                    } else {
                        return 'Track Entity'
                    }
                },
                action: function () {
                    _hsl.track(entity, dimension)
                }
            },
            {
                title: 'Change Color',
                children: [
                    {
                        title: 'Reset Color',
                        action: function () {
                            _hsl.removeColor(entity)
                        }
                    },
                    {
                        title: '<a style="color: green">■</a> Green',
                        action: function () {
                            _hsl.addColor(entity, 'green')
                        }
                    },
                    {
                        title: '<a style="color: blue">■</a> Blue',
                        action: function () {
                            _hsl.addColor(entity, 'blue')
                        }
                    },
                    {
                        title: '<a style="color: red">■</a> Red',
                        action: function () {
                            _hsl.addColor(entity, 'red')
                        }
                    }
                ]
            },
            // TODO Performance Issues
            // {
            //     title: 'Same Entity',
            //     action: function () {
            //         _hsl.userKnowledge().handleSameAs()
            //     },
            //     disabled: Object.keys(_hsl.getSelectedEntities()).length <= 1
            // },
            {
                title: 'Hide',
                action: () => {
                    const selection = _hsl.getSelectedEditingEntities()
                    var entities
                    if (Object.values(selection).length > 0) entities = Object.values(selection).map(d => d.entity)
                    else entities = [entity]
                    _hsl.userKnowledge().hideEntities(entities)
                }
            }
        ]
        const groupMenu = {
            title: 'Group',
            children: []
        }
        const groups = _hsl.userKnowledge().getManualGroups()
        for (let group in groups) {
            groupMenu.children.push({
                title: groups[group],
                action: function () {
                    const selection = _hsl.getSelectedEditingEntities()
                    var entities
                    if (Object.values(selection).length > 0) entities = Object.values(selection).map(d => d.entity)
                    else entities = [entity]
                    _hsl.userKnowledge().handleAddToManualGroup(groups[group], entities)
                },
                disabled: function () {
                    // Preventing adding a group to itself or its own children
                    // TODO should prevent cycles of arbitrary length
                    if (group === entity.id || entity.aggregated_nodes_ids.indexOf(group) > -1) return true
                    const selection = _hsl.getSelectedEditingEntities()
                    for (let e in selection) {
                        if (e === group) return true
                        if (selection[e].entity.aggregated_nodes_ids.indexOf(group) > -1) return true
                    }
                }
            })
        }
        groupMenu.children.push({
            title: "Create new group",
            action: function () {
                const selection = _hsl.getSelectedEditingEntities()
                var entities
                if (Object.values(selection).length > 0) entities = Object.values(selection).map(d => d.entity)
                else entities = [entity]
                _hsl.userKnowledge().handleNewManualGroup(entities)
            }
        })
        entityMenu.push(groupMenu)

        if (entity.user_knowledge) {
            entityMenu.push({
                title: 'Ungroup',
                action: () => _hsl.userKnowledge().handleDeleteManualGroup(entity)
            })
            entityMenu.push({
                title: 'Appearance',
                children: [
                    {
                        title: 'Default',
                        action: () => _hsl.userKnowledge().manualChangeSize(entity),
                        disabled: () => _hsl.userKnowledge().getSizeMode(entity) === undefined
                    },
                    {
                        title: 'Appear as single entity',
                        action: () => _hsl.userKnowledge().manualChangeSize(entity, 'one'),
                        disabled: () => _hsl.userKnowledge().getSizeMode(entity) === 'one'
                    }
                ]
            })
        }
        return entityMenu
    }


    interaction.getHsl = function () {
        return _hsl
    }
    return interaction
}
