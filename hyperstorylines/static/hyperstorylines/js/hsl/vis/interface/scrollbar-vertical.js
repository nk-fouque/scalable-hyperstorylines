import {getTranslateCoordinates} from '../../hsl-utils.js'

export default function verticalScrollbar() {
    var scrollbar = {}
    var _domain
    var _range
    var _scaleChart
    var _scaleContainer
    var _delta
    var _size
    var _width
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
        d3.select('.hsl-vertical-scroll')
            .append('svg')
            .attr('id', 'svgVerticalScrollbar')
            .attr('width', _width)
            .attr('height', _range)
            .style('background-color', '#f0f0f0')
            .append('g')
            .attr('id', 'markersContainer')
        d3
            .select('#svgVerticalScrollbar')
            .append('rect')
            .attr('class', 'slider')
            .attr('width', _width)
            .attr('height', _range)
            .attr('y', 0)

        d3.select('#svgVerticalScrollbar')
            .selectAll('.slider')
            .call(d3.drag()
                .on('start', (event) => {
                    var current = d3.select(event.sourceEvent.target).attr('y')
                    _delta = current - event.y
                })
                .on('drag', (event) => {
                    var y = event.y + _delta
                    scrollbar.move(y)
                })
                .on('end', () => {
                    _chart.updateScroll()
                })
            )
    }

    scrollbar.getPos = function () {
        return _scaleContainer(d3.select('#svgVerticalScrollbar').select('.slider').attr('y'))
    }

    // scrollbar.move = function (y) {
    //     y = Math.max(-(_size / 4), y)
    //     y = Math.min(_range - (_size / 4), y)
    //     d3.select('#svgVerticalScrollbar').select('.slider').attr('y', y)
    //     var node = d3.select('#hsl-legend-y-g').node()
    //     var t = getTranslateCoordinates(node)
    //     d3
    //         .selectAll('#hsl-legend-y-svg')
    //         .select('#hsl-legend-y-g')
    //         .attr('transform', 'translate(' + t.x + ',' + -_scaleContainer(y) + ')')
    //     var node = d3.select('#hsl-main').node()
    //     var t = getTranslateCoordinates(node)
    //     d3
    //         .select('#hsl-main')
    //         .attr('transform', 'translate(' + t.x + ',' + -_scaleContainer(y) + ')')
    //     // scrollbar.updateScroll()
    //     return scrollbar
    // }


    scrollbar.move = function (y, drag = false) {
        if (drag) y = _scaleChart(y)
        y = Math.max(0, y)
        y = Math.min(_range - _size, y)
        d3.select('#svgVerticalScrollbar').select('.slider').attr('y', y)
        $('.hsl-storylines').scrollTop(_scaleContainer(y));
        _chart.updateScrollVerticalDelayed()
        return scrollbar
    }

    function findPos(obj) {
        var curtop = 0;
        if (obj.offsetParent) {
            do {
                curtop += obj.offsetTop;
            } while (obj = obj.offsetParent);
            return [curtop];
        }
    }

    function scrollTopTween(scrollTop) {
        return function () {
            var i = d3.interpolateNumber(this.scrollTop, scrollTop);
            return function (t) {
                this.scrollTop = i(t);
            };
        };
    }

    scrollbar.scrollIntoView = function (element) {
        var promises = []
        const bbox = element.getBoundingClientRect()
        console.log(bbox)
        var y = findPos(element)[0] - 350
        promises.push(
            d3.select('.' + _divId)
                .select(".hsl-storylines").transition().duration(600)
                .tween("uniquetweenname", scrollTopTween(y))
                .end())
        y = _scaleChart(y)
        y = Math.max(0, y)
        y = Math.min(_range - _size, y)
        promises.push(
            d3.select('#svgVerticalScrollbar')
                .select('.slider')
                .transition()
                .duration(600)
                .attr('y', y)
                .end())
        Promise.all(promises).then(() => _chart.updateScrollVerticalDelayed())
        return scrollbar
    }

    scrollbar.updateSize = function () {
        _range = $('.hsl-vertical-scroll').height()
        _width = $('.hsl-vertical-scroll').width()
        _scaleContainer = d3.scaleLinear().domain([0, _range]).range([-25, _domain])
        _scaleChart = d3.scaleLinear().domain([-25, _domain]).range([0, _range])
        _size = _scaleChart(_range)
        if (_size > _range) {
            _size = _range
        }
        d3
            .selectAll('#svgVerticalScrollbar')
            .attr('width', _width)
            .attr('height', _range)
        d3
            .select('#svgVerticalScrollbar')
            .select('.slider')
            .attr('height', _size)
            .attr('width', _width)
        /*if (_size === _range) {
          d3
            .select('#svgVerticalScrollbar')
            .select('.slider')
            .style('visibility', 'hidden')
        } else {
          d3
            .select('#svgVerticalScrollbar')
            .select('.slider')
            .style('visibility', 'visible')
        }*/
        return scrollbar
    }

    scrollbar.addLine = function (y, color) {
        const newLine = {}
        newLine.y = y
        newLine.color = color
        _lines.push(newLine)
        d3
            .select('#svgVerticalScrollbar')
            .select('#markersContainer')
            .append('line')
            .attr('class', 'vScrollLine')
            .attr('x1', 0)
            .attr('x2', _width / 2 - 1)
            .attr('y1', _scaleChart(y))
            .attr('y2', _scaleChart(y))
            .style('stroke', color)
            .style('stroke-width', 2)
        return scrollbar
    }

    scrollbar.addOpenSceneRect = function (y, height, color) {
        const newRect = {}
        newRect.y = y
        newRect.height = height
        newRect.color = color
        _openSceneRects.push(newRect)
        d3
            .select('#svgVerticalScrollbar')
            .select('#markersContainer')
            .append('rect')
            .attr('class', 'vScrollRect')
            .attr('x', _width / 2 + 1)
            .attr('y', _scaleChart(y))
            .attr('width', _width / 2)
            .attr('height', _scaleChart(height))
            .style('fill', color)
        return scrollbar
    }

    scrollbar.addFilterRect = function (y, color) {
        const newRect = {}
        newRect.y = y
        newRect.color = color
        _filterRects.push(newRect)
        d3
            .select('#svgVerticalScrollbar')
            .select('#markersContainer')
            .append('rect')
            .attr('class', 'vScrollRect')
            .attr('x', _width / 4)
            .attr('y', _scaleChart(y))
            .attr('width', _width / 2)
            .attr('height', 4)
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
        return scrollbar
    }

    scrollbar.cleanSVG = function () {
        d3.selectAll('.vScrollLine').remove()
        d3.selectAll('.vScrollRect').remove()
        return scrollbar
    }

    scrollbar.reDrawSelected = function () {
        scrollbar.cleanSVG()
        _lines.forEach(l => {
            scrollbar.addLine(l.y, l.color)
        })
        _openSceneRects.forEach(r => {
            scrollbar.addOpenSceneRect(r.y, r.height, r.color)
        })
        _filterRects.forEach(r => {
            scrollbar.addFilterRect(r.y, r.color)
        })
        return scrollbar
    }

    scrollbar.scaleChart = function (y) {
        return _scaleChart(y)
    }

    scrollbar.scaleContainer = function (y) {
        return _scaleContainer(y)
    }

    scrollbar.reset = function () {
        d3.select('#svgVerticalScrollbar').select('.slider').attr('y', 0)
        _delta = 0
    }

    return scrollbar
}