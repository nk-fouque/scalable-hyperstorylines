import session from "./session.js";
import {ready} from "../hsl-utils.js";
import * as sceneStyle from '../vis/style/scenes.js'
import {helpText} from "../ui/help.js";

export default function options() {
    var options = {}

    var _hsl
    var _session

    var _filterCombinationMode

    options.hsl = function (hsl) {
        _hsl = hsl
        defaults()
        createContainers()
        _session = session().hsl(hsl)
        return options
    }

    options.open = function (tab) {
        const myModal = bootstrap.Modal.getOrCreateInstance('#optionsModal')
        myModal.show()
        if (tab !== undefined) {
            options.selectTab(tab)
        }
    }

    options.close = function () {
        const myModal = bootstrap.Modal.getOrCreateInstance('#optionsModal')
        myModal.hide()
    }

    options.selectTab = function (tab) {
        d3.select('#optionsTab').selectAll('.nav-link').classed('active', false)
        d3.select('#optionsTab').select('#' + tab + '-tab').classed('active', true)
        d3.select('#optionsTabContent').selectAll('.tab-pane').classed('active', false)
        d3.select('#optionsTabContent').selectAll('.tab-pane').classed('show', false)
        d3.select('#optionsTabContent').select('#' + tab).classed('active', true)
        d3.select('#optionsTabContent').select('#' + tab).classed('show', true)
    }

    function defaults() {
        _filterCombinationMode = 'OR'
    }

    function createContainers() {
        const div = d3.select('.toolbar')
            .append('div')
            .attr('class', 'options-button-panel')
        div
            .append('button')
            .attr('id', 'help')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-toggle', 'modal')
            .attr('data-bs-target', '#optionsModal')
            .html('Options')

        const optionsModal = div.append('div')
            .attr('id', 'optionsModal')
            .attr('class', 'modal modal-xl fade')
            .append('div').attr('class', 'modal-dialog')
            .append('div').attr('class', 'modal-content')
            .style('max-height', 'calc(100vh - 2 * var(--bs-modal-margin))')
            .style('overflow', 'scroll')

        const header = optionsModal.append('div').attr('class', 'modal-header')
        header.append('h5')
            .attr('class', 'modal-title')
            .html("Options")
        header.append('button')
            .attr('type', 'button')
            .attr('class', 'btn-close')
            .attr('data-bs-dismiss', 'modal')
            .attr('aria-label', 'Close')

        const body = optionsModal.append('div')
            .attr('class', 'modal-body')
        body.append('ul')
            .attr('class', 'nav nav-tabs')
            .attr('id', 'optionsTab')
            .attr('role', 'tablist')
        body.append('div')
            .attr('class', 'tab-content')
            .attr('id', 'optionsTabContent')

        optionsModal.append('div')
            .attr('class', 'modal-footer')
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary')
            .attr('data-bs-dismiss', 'modal')
            .html('Apply')
            .on('click', () => {
                _hsl.animatedTransition()
            })

        createButton('#optionsModal .modal-footer', 'refreshButton', 'Refresh Visualization', () => {
            _hsl.quickAnimatedTransition()
        })

        createClearButtons()

        createSection('sessionOptions', 'Session')

        createButton('#sessionOptions', 'sessionModalOptionsButton', "Change Session")
            .attr('data-bs-toggle', 'modal')
            .attr('data-bs-target', '#sessionModal')
        createButton('#sessionOptions', 'user-knowledge-clear-button', "Reset User Knowledge", () => {
            _session.userKnowledge().reset()
            options.close()
        })
        createButton('#sessionOptions', 'user-knowledge-hidden-clear-button', "Reset Hidden Entities", () => {
            _session.userKnowledge().resetHiddenEntities()
            options.close()
            _hsl.animatedTransition()
        })

        createSection('dateOptions', 'Dates')
        createDatePicker('#dateOptions')

        createSectionSide('devOptions', 'Advanced Options')
        createDivider('#devOptions')
        createCheckbox('#devOptions', 'forceOutlierCheck', 'Hide outliers in drips', true)
        createCheckbox('#devOptions', 'anchorOutliersTopCheck', 'Outliers on top of relationship')
        createDivider('#devOptions')
        createSlider('#devOptions', 'displayLimitSlider', 'Display Limit :', 100, 1000, 200, 50)
        createDivider('#devOptions')
        createSlider('#devOptions', 'egoWeightSlider', 'Egocentric Weight :', 1, 10, 3)
        createCheckbox('#devOptions', 'uniteEgoGroupsCheck', 'Unite Groups Around Ego', false)
        createDivider('#devOptions')
        createCheckbox('#devOptions', 'uniteSingletonGroupsCheck', 'Unite all singleton scenes in the same group', true)
        createCheckbox('#devOptions', 'posLastSceneCheck', 'Position scenes closer to previous scenes', true)
        createCheckbox('#devOptions', 'aggrInMiddleCheck', 'Put Groups in the middle of relationships')
        createCheckbox('#devOptions', 'relAnchorTopCheck', 'Anchor Relationships from top', true)
        createDivider('#devOptions')
        createSlider('#devOptions', 'curvatureSlider', 'Lines Curvature : ', 0, 1, 0.5, 0.1)
        createSliderCheck('#devOptions', 'wiggleSlider', 'Fade high wiggle : ', 0, 200, 200, 20, true)
        createDivider('#devOptions')
        createCheckbox('#devOptions', 'toggleHybridCheck', 'Enable Hybrid Entities', true)
        createDivider('#devOptions')
        createSliderCheck('#devOptions', 'pathSpaceSlider', "Override Path Space : ", 0, 150, sceneStyle.pathSpace(), 10)

        createButton('#devOptions', 'refreshButton', 'Refresh Visualization', () => {
            _hsl.animatedTransition()
        })
        createButton('#devOptions', 'readyButton', 'Unstuck', () => {
            ready()
        })

        createSection('gslSelectors', 'GSL')
        d3.select('#gslSelectors')
            .append('div')
            .attr('class', 'hsl-timelineselector')

        createSection('helpPanel', 'Help')
        d3.select('#helpPanel').html(helpText())

        _filterCombinationMode = 'OR'
        createDropdown('#searchByTerm-panel', 'filterCombinationMode', 'Filter Combination : ', ['OR', 'AND'], _filterCombinationMode, options.changeFilterCombinationMode)
    }

    function createSection(id, text, default_tab) {
        d3.select('#optionsTab')
            .append('li')
            .attr('class', 'nav-item')
            .attr('role', 'presentation')
            .append('button')
            .attr('class', 'nav-link' + (default_tab ? ' active' : ''))
            .attr('id', id + '-tab')
            .attr('data-bs-toggle', 'tab')
            .attr('data-bs-target', '#' + id)
            .attr('type', 'button')
            .attr('role', 'tab')
            .html(text)

        d3.select('#optionsTabContent')
            .append('div')
            .attr('class', 'tab-pane fade' + (default_tab ? ' show active' : ''))
            .attr('id', id)
            .attr('role', 'tabpanel')
    }

    function createSectionSide(id, text) {
        const div = d3.select('#options-side')
            .append('div')
            .attr('id', id)
        div.append('h4')
            .html(text)
    }

    function createClearButtons() {
        createSection('clearButtons', 'Clear', true)

        createButton('#clearButtons', 'clearAllSearchsButton', 'Clear Filters', () => {
            _hsl.clearAllSearchs()
        })
        createButton('#clearButtons', 'clearAllSelectsButton', 'Clear Selection', () => {
            _hsl.resetSelected()
        })
        createButton('#clearButtons', 'clearAllColorsButton', 'Clear Colors', () => {
            _hsl.resetColors()
            _hsl.updateSelected()
        })
    }

    function createCheckbox(div_id, id, label, default_checked) {
        const div = d3.select(div_id)
            .append('div')
            .attr('class', 'form-check option-input')

        const box = div.append('input')
            .attr('id', id)
            .attr('class', 'form-check-input')
            .attr('type', 'checkbox')
            .attr('value', '')

        if (default_checked) {
            box.property('checked', true)
        }

        div.append('label')
            .attr('class', 'form-check-label')
            .attr('for', id)
            .html(label)

        d3.select('#options-menu')
            .append('br')
    }

    function createSlider(div_id, id, label, min, max, default_value, step) {
        const div = d3.select(div_id)
            .append('div')
            .attr('class', 'form-group form-inline option-input')

        const l = div.append('label')
            .attr('class', 'form-check-label')
            .attr('for', id)
            .style('margin-right', '1rem')
            .html(label)
            .append('output')
            .html(default_value)

        div.append('input')
            .attr('id', id)
            .attr('class', 'form-range')
            .attr('type', 'range')
            .attr('min', min ? min : 0)
            .attr('max', max)
            .attr('step', step ? step : 1)
            .attr('value', default_value ? default_value : ((min + max) / 2))
            .style('width', '25%')
            .on('input', (event) => {
                l.html(event.target.value)
            })

        d3.select('#options-menu')
            .append('br')
    }

    function createSliderCheck(div_id, id, label, min, max, default_value, step, default_checked) {
        const div = d3.select(div_id)
            .append('div')
            .attr('class', 'form-group form-inline option-input')

        const box = div.append('input')
            .attr('id', id + 'Check')
            .attr('class', 'form-check-input')
            .attr('type', 'checkbox')
            .on('input', (event) => {
                d3.select('#' + id).attr('disabled', event.target.checked ? null : true)
            })

        if (default_checked) {
            box.property('checked', true)
        }

        const l = div.append('label')
            .attr('class', 'form-check-label')
            .attr('for', id)
            .style('margin-right', '1rem')
            .html(label)
            .append('output')
            .html(default_value)

        const slider = div.append('input')
            .attr('id', id)
            .attr('class', 'form-range')
            .attr('type', 'range')
            .attr('min', min ? min : 0)
            .attr('max', max)
            .attr('step', step ? step : 1)
            .attr('value', default_value ? default_value : ((min + max) / 2))
            .style('width', '20%')
            .on('input', (event) => {
                l.html(event.target.value)
            })

        if (!default_checked) {
            slider.attr('disabled', true)
        }

        d3.select('#options-menu')
            .append('br')
    }

    function createButton(div_id, id, text, onclick) {
        const button = d3.select(div_id)
            .append('button')
            .attr('id', id)
            .attr('class', 'btn btn-secondary option-input')
            .html(text)
            .on('click', onclick)
        d3.select('#options-menu')
            .append('br')
        return button
    }

    function createDivider(div_id) {
        d3.select(div_id)
            .append('hr')
    }

    function createDatePicker(div_id) {
        const div = d3.select(div_id)
            .append('div')
        div.append('label')
            .html("Minimum Date : ")
        div.append('input')
            .attr('id', 'fromDatePicker')
            .attr('type', 'date')
            .property('value', '')
        div.append('label')
            .html("Maximum Date : ")
        div.append('input')
            .attr('id', 'toDatePicker')
            .attr('type', 'date')
            .property('value', '')
        d3.select(div_id)
            .append('button')
            .attr('id', 'datePickerReset')
            .attr('class', 'btn btn-secondary option-input')
            .html('Reset')
            .on('click', () => {
                d3.select(div_id).select('#fromDatePicker').property('value', '')
                d3.select(div_id).select('#toDatePicker').property('value', '')
            })
        d3.select('#options-menu')
            .append('br')
    }

    function createDropdown(div_id, id, text, choices, default_option, onclick) {
        const grp = d3.select(div_id)
            .append('div')
            .attr('class', 'btn-group')

        grp.append('button')
            .attr('id', id + 'Label')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .html(text + default_option)

        grp.append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', id + 'Selects')
            .selectAll('a')
            .data(choices)
            .enter()
            .append('a')
            .attr('class', 'dropdown-item')
            .html(d => d)
            .on('click', (event, d) => {
                onclick(d)
            })
    }

    //SETTERS
    options.changeFilterCombinationMode = function (mode) {
        _filterCombinationMode = mode
        d3.select('#filterCombinationModeLabel')
            .html('Filter Combination : ' + mode)
        d3.select('#filterCombinationModeSelects')
            .selectAll('a')
            .classed('active', d => _filterCombinationMode === d)
        _hsl.changeOption()
    }

    //GETTERS
    options.getSession = function () {
        return _session
    }

    options.serialize = function () {
        return {
            edgesLimit: getDisplayLimit(),
            filterCombinationMode: _filterCombinationMode
        }
    }

    // UTILS
    options.askLogin = function () {
        return _session.askLogin()
    }


    return options
}

//////////
// GETTERS FOR VISUAL OPTIONS
//////////
export function getMinDate() {
    return d3.select('#fromDatePicker').property('value')
}

export function getMaxDate() {
    return d3.select('#toDatePicker').property('value')
}

export function isForcedOutliers() {
    return !d3.select('#forceOutlierCheck').property('checked')
}

export function isOutliersTop() {
    return d3.select('#anchorOutliersTopCheck').property('checked')
}

export function getDisplayLimit() {
    return Number(d3.select('#displayLimitSlider').property('value'))
}

export function getEgoWeight() {
    return Number(d3.select('#egoWeightSlider').property('value'))
}

export function isUniteEgoGroups() {
    return d3.select('#uniteEgoGroupsCheck').property('checked')
}

export function isUniteSingletonGroups() {
    return d3.select('#uniteSingletonGroupsCheck').property('checked')
}

export function isPosLastScene() {
    return d3.select('#posLastSceneCheck').property('checked')
}

export function isAggrInMiddle() {
    return d3.select('#aggrInMiddleCheck').property('checked')
}

export function isRelAnchorTop() {
    return d3.select('#relAnchorTopCheck').property('checked')
}

export function getCurvature() {
    return Number(d3.select('#curvatureSlider').property('value'))
}

export function isEnabledHybrid() {
    return d3.select('#toggleHybridCheck').property('checked')
}

export function getPathSpace(mode) {
    if (d3.select('#pathSpaceSliderCheck').property('checked')) {
        return Number(d3.select('#pathSpaceSlider').property('value'))
    } else {
        return sceneStyle.pathSpace(mode)
    }
}

export function getMaxWiggle() {
    if (d3.select('#wiggleSliderCheck').property('checked')) {
        return Number(d3.select('#wiggleSlider').property('value'))
    } else {
        return Infinity
    }
}