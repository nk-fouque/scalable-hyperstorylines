import {alertWarning} from "./errors.js";
import {validCssSelector} from "../hsl-utils.js";
import {termColor} from "../vis/style/constants.js";

export default function searchInPage() {
    var search = {}

    var _hsl
    var _uiSelectors
    var _data

    var _shown
    var _lastSearch
    var _matchedEntities
    var _cursor
    var _lastMatch

    // Setup
    search.hsl = function (hsl, uiSelectors) {
        _hsl = hsl
        _uiSelectors = uiSelectors
        _shown = false
        createContainers()
        return search
    }

    search.data = function (data) {
        _data = data
        search.reset()
    }

    search.reset = function () {
        _lastSearch = undefined
        _matchedEntities = []
        _cursor = 0
        _lastMatch = undefined
    }

    function createContainers() {
        const div = d3.select('#searchByTerm-panel')
            .append('div')
            .attr('class', 'input-group input-group-sm')
            .attr('id', 'searchInPageInputGroup')
            .style('display', 'none')

        div.append('input')
            .attr('id', 'searchInPageInput')
            .attr('class', 'form-control')
            .attr('type', 'text')

        div.append('button')
            .attr('id', 'searchInPagePrev')
            .attr('class', 'btn btn-outline-secondary')
            .attr('type', 'button')
            .html('▲')

        div.append('button')
            .attr('id', 'searchInPageNext')
            .attr('class', 'btn btn-outline-secondary')
            .attr('type', 'button')
            .html('▼')

        div.append('button')
            .attr('id', 'searchInPageClose')
            .attr('class', 'btn btn-outline-secondary')
            .attr('type', 'button')
            .html('X')

        addListeners()
    }

    function show() {
        d3.select('#searchInPageInputGroup')
            .style('display', null)
        _shown = true
        focus()
        search.reset()
    }

    function hide() {
        d3.select('#searchInPageInputGroup')
            .style('display', 'none')
        _shown = false
        deselect(_lastMatch)
    }

    function isFocused() {
        return document.activeElement === document.getElementById('searchInPageInput')
    }

    function focus() {
        const div = document.getElementById('searchInPageInput')
        div.focus()
        div.scrollIntoView();
    }

    function addListeners() {
        window.addEventListener('keydown', e => {
            // check if ctrl (or cmd on osx) + shift + F is pressed
            if ((e.ctrlKey || e.metaKey) && e.code === 'KeyF') {
                e.preventDefault()
                if (!_shown) {
                    show()
                } else {
                    if (isFocused()) {
                        hide()
                    } else {
                        focus()
                    }
                }
            }
        })

        d3.select('#searchInPageInput')
            .on('keydown', (event) => {
                if (event.code === 'Enter') {
                    event.preventDefault()
                    searchName(event.target.value, event.shiftKey)
                }
                if (event.code === 'Escape') {
                    event.preventDefault()
                    hide()
                }
            })

        d3.select('#searchInPagePrev')
            .on('click', () => {
                searchName(d3.select('#searchInPageInput').property('value'), true)
            })

        d3.select('#searchInPageNext')
            .on('click', () => {
                searchName(d3.select('#searchInPageInput').property('value'), false)
            })

        d3.select('#searchInPageClose')
            .on('click', () => {
                hide()
            })
    }

    function searchName(name, back) {
        if (name === _lastSearch) {
            if (back) _cursor--
            else _cursor++
            if (_cursor >= _matchedEntities.length) _cursor = 0
            else if (_cursor < 0) _cursor = _matchedEntities.length - 1
            if (_lastMatch !== undefined) deselect(_lastMatch)
        } else {
            const entitiesDict = _data.entitiesDictionary()
            const entities = Object.values(entitiesDict).filter(e => e.type === _uiSelectors.getSingleActiveDimension('y').uri)
            _matchedEntities = entities.filter(e => e.name.toLowerCase().includes(name.toLowerCase()))
            _cursor = 0
        }
        if (_matchedEntities.length === 0) {
            alertWarning('No results for "' + name + '"')
        } else {
            _lastMatch = _matchedEntities[_cursor]
            select(_matchedEntities[_cursor], name)
            _hsl.moveToEntity(_matchedEntities[_cursor].id)
        }
        _lastSearch = name
    }

    function select(entity, term) {
        const div = d3.selectAll('#intro_' + validCssSelector(entity.id))
            .select('text')
        div.html('')
        const substrIdx = entity.name.toLowerCase().indexOf(term.toLowerCase())
        div.append('tspan')
            .html(entity.name.slice(0, substrIdx))
        div.append('tspan')
            .html(entity.name.slice(substrIdx, substrIdx + term.length))
            .style('fill', termColor())
            .style('font-weight', 'bold')
        div.append('tspan')
            .html(entity.name.slice(substrIdx + term.length))
    }

    function deselect(entity) {
        if (entity === undefined) return
        const div = d3.selectAll('#intro_' + validCssSelector(entity.id))
            .select('text')
        div.selectAll('*').remove()
        div.html(entity.name)
    }

    return search

}