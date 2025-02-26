import {validCssSelector} from "../hsl-utils.js";

export default function baseType() {

    var _available
    var _active
    var _hsl
    var selector = {}

    selector.hsl = function (hsl) {
        _hsl = hsl
        _available = {}
        return selector
    }

    selector.createContainers = function () {
        const container = d3
            .select('.toolbar')
            .append('div')
            .attr('id', 'base-type-panel')
            .attr('class', 'base-type-panel')
            .append('div').attr('class', 'btn-group')

        container
            .append('button')
            .attr('type', 'button')
            .attr('class', 'btn btn-secondary dropdown-toggle')
            .attr('data-bs-toggle', 'dropdown')
            .attr('aria-haspopup', 'true')
            .attr('aria-expanded', 'false')
            .attr('id', 'base-type-selector-label')

        container
            .append('div')
            .attr('class', 'dropdown-menu')
            .attr('id', 'base-type-selector')
    }

    selector.types = function (dataset, data, defaultType) {
        selector.reset()
        _available = data
        var def
        for (let typeName in data) {
            const type = data[typeName]
            d3.select('#base-type-selector')
                .append('a')
                .attr('class', 'dropdown-item')
                .attr('id', validCssSelector(type.uri))
                .attr('uri', type.uri)
                .html(type.name)
                .on('click', (event, d) => {
                    _active = type.uri
                    _hsl.changeBaseType(dataset, type.name, type.uri)
                })
            if (def === undefined || type.uri === defaultType) def = type
        }
        _active = def.uri
        _hsl.changeBaseType(dataset, def.name, def.uri)
    }

    selector.getActive = function () {
        return _active
    }

    selector.getActiveName = function () {
        return _available[_active].name
    }

    selector.reset = function () {
        d3.select('#base-type-selector')
            .selectAll('a')
            .remove()
        return selector
    }

    return selector
}