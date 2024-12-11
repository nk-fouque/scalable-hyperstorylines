import {getTranslateCoordinates} from '../../hsl-utils.js'
import {left} from "../style/constants.js";

export default function horizontalScrollbar() {
    var scrollbar = {}
    var _domain
    var _range
    var _left
    var _size
    var _scaleContainer
    var _scaleChart
    var _delta
    var _height
    var _chart
    var _lines = []
    var _openSceneRects = []
    var _filterRects = []

    var _divId

    scrollbar.setDiv = function (divId) {
        _divId = divId
    }

    scrollbar.domain = function (value) {
        _domain = value
        return scrollbar
    }

    scrollbar.chart = function (chart) {
        _chart = chart
        return scrollbar
    }

    scrollbar.createContainers = function () {
        d3
            .select('.hsl-horizontal-scroll')
            .append('svg')
            .attr('id', 'svgHorizontalScrollbar')
            .attr('width', _range)
            .attr('height', _height)
            .style('background-color', '#f0f0f0')
            .append('g')
            .attr('id', 'markersContainer')
        d3
            .select('#svgHorizontalScrollbar')
            .append('rect')
            .attr('class', 'slider')
            .attr('x', 0)
            .attr('y', 0)
            .attr('width', _range)
            .attr('height', _height)

        d3.select('#svgHorizontalScrollbar')
            .select('.slider')
            .call(d3.drag()
                .on('start', (event) => {
                    var current = d3.select(event.sourceEvent.target).attr('x')
                    _delta = current - event.x
                })
                .on('drag', (event) => {
                    var x = event.x + _delta
                    scrollbar.move(x)
                })
                .on('end', () => {
                    _chart.updateScroll()
                })
            )
        return scrollbar
    }

    scrollbar.move = function (x, drag = false) {
        if (drag) x = _scaleChart(x)
        x = Math.max(-(_size / 4), x)
        x = Math.min(_range - (_size / 4), x)
        d3.select('#svgHorizontalScrollbar').selectAll('.slider').attr('x', x)
        var node = d3.select('#hsl-legend-x-svg').select('#hsl-legend-x-g').node()
        var t = getTranslateCoordinates(node)
        d3
            .select('#hsl-legend-x-svg')
            .selectAll('#hsl-legend-x-g')
            .attr('transform', 'translate(' + (-_scaleContainer(x)) + ',' + t.y + ')')
        d3
            .selectAll('#hsl-legend-x-extra-g')
            .attr('transform', 'translate(' + (-_scaleContainer(x)) + ',' + t.y + ')')
        var node = d3.select('#hsl-main').node()
        var t = getTranslateCoordinates(node)
        d3
            .selectAll('#hsl-main')
            .attr('transform', 'translate(' + (-_scaleContainer(x) - _left) + ',' + t.y + ')')
        _chart.updateScrollHorizontalDelayed()
        return scrollbar
    }

    scrollbar.updateSize = function () {
        _range = $('.hsl-horizontal-scroll').width()
        _height = $('.hsl-horizontal-scroll').height()
        _left = left()
        //_left = 0
        _scaleContainer = d3.scaleLinear().domain([0, _range]).range([0, _domain])
        _scaleChart = d3.scaleLinear().domain([0, _domain]).range([0, _range])
        _size = _scaleChart(_range)
        if (_size > _range) {
            _size = _range
        }
        d3
            .select('#svgHorizontalScrollbar')
            .attr('width', _range)
            .attr('height', _height)
        d3
            .selectAll('#horizontalScrollbar')
            .attr('width', _range)
            .attr('height', _height)
            .style('padding-left', _left)
        d3.selectAll('#svgHorizontalScrollbarLeft')
            .attr('width', left())
            .attr('height', _height)
        d3
            .selectAll('#svgHorizontalScrollbar')
            .selectAll('.slider')
            .attr('y', 2)
            .attr('height', _height - 4)
            .attr('width', _size)
        return scrollbar
    }

    scrollbar.addLine = function (x, color) {
        const newLine = {}
        newLine.x = x
        newLine.color = color
        _lines.push(newLine)
        d3
            .select('#svgHorizontalScrollbar')
            .select('#markersContainer')
            .append('line')
            .attr('class', 'hScrollLine')
            .attr('x1', _scaleChart(x))
            .attr('x2', _scaleChart(x))
            .attr('y1', 0)
            .attr('y2', _height / 2 - 1)
            .style('stroke', color)
            .style('stroke-width', 2)
        return scrollbar
    }

    scrollbar.addOpenSceneRect = function (x, width, color) {
        const newRect = {}
        newRect.x = x
        newRect.width = width
        newRect.color = color
        _openSceneRects.push(newRect)
        d3
            .select('#svgHorizontalScrollbar')
            .select('#markersContainer')
            .append('rect')
            .attr('class', 'hScrollRect')
            .attr('x', _scaleChart(x))
            .attr('y', _height / 2 + 1)
            .attr('width', _scaleChart(width))
            .attr('height', _height / 2)
            .style('fill', color)
        return scrollbar
    }

    scrollbar.addFilterRect = function (x, color) {
        const newRect = {}
        newRect.x = x
        newRect.color = color
        _filterRects.push(newRect)
        var svg = d3.select('#svgHorizontalScrollbar')
        var scaledX = _scaleChart(x)
        if (x === left()) {
            scaledX = 0
        }
        svg
            .select('#markersContainer')
            .append('rect')
            .attr('class', 'hScrollRect')
            .attr('x', scaledX)
            .attr('y', _height / 4)
            .attr('width', 4)
            .attr('height', _height / 2)
            .style('fill', '#f0f0f0')
            .style('stroke', color)
            .style('stroke-width', 1)
        return scrollbar
    }

    scrollbar.clean = function () {
        _lines = []
        _openSceneRects = []
        _filterRects = []
        scrollbar.cleanSVG()
    }

    scrollbar.cleanSVG = function () {
        d3.selectAll('.hScrollLine').remove()
        d3.selectAll('.hScrollRect').remove()
        return scrollbar
    }

    scrollbar.reDrawSelected = function () {
        scrollbar.cleanSVG()
        _lines.forEach(l => {
            scrollbar.addLine(l.x, l.color)
        })
        _openSceneRects.forEach(r => {
            scrollbar.addOpenSceneRect(r.x, r.width, r.color)
        })
        _filterRects.forEach(r => {
            scrollbar.addFilterRect(r.x, r.color)
        })
        return scrollbar
    }

    scrollbar.scaleChart = function (x) {
        return _scaleChart(x)
    }

    scrollbar.scaleContainer = function (x) {
        return _scaleContainer(x)
    }

    scrollbar.reset = function () {
        d3.select('#svgHorizontalScrollbar').select('.slider').attr('x', 0)
        _delta = 0
    }
    return scrollbar
}