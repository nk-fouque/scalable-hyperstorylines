export default function options() {
    var options = {}

    var _hsl

    options.hsl = function (hsl) {
        _hsl = hsl
        createContainers()
        return options
    }

    function createContainers() {
        const div = d3.select('#options-menu')
        createClearButtons()
        createCheckbox('forceOutlierCheck', 'Outliers always visible')
    }

    function createClearButtons() {
        createButton('refreshButton', 'Refresh', () => {
            _hsl.updateNarrative()
        })
        createButton('clearAllSearchsButton', 'Clear Filters', () => {
            _hsl.resetFilterAndSearch()
            _hsl.updateAfterFilterAndSearch()
            _hsl.drawSummary()
            _hsl.animatedTransition()
        })
        createButton('clearAllSelectsButton', 'Clear Selection', () => {
            _hsl.resetSelected()
        })
        createButton('clearAllColorsButton', 'Clear Colors', () => {
            _hsl.resetColors()
            _hsl.updateSelected()
        })
    }

    function createCheckbox(id, label, default_checked) {
        const div = d3.select('#options-menu')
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

    function createButton(id, text, onclick) {
        d3.select('#options-menu')
            .append('button')
            .attr('id', id)
            .attr('class', 'btn btn-secondary option-input')
            .html(text)
            .on('click', onclick)
        d3.select('#options-menu')
            .append('br')
    }


    return options
}

// GETTERS
export function isForcedOutliers() {
    return d3.select('#forceOutlierCheck').property('checked')
}