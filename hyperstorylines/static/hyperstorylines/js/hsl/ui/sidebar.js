import barchart from "../vis/barchart.js";

export default function sidebar() {
    var sidebar = {}
    var _hsl
    var _barchart
    var _opened = false

    sidebar.hsl = function (hsl) {
        _hsl = hsl
        _barchart = barchart().hsl(hsl)
        return sidebar
    }

    sidebar.toggle = function () {
        _opened = !_opened
        if (_opened) {
            open()
        } else {
            close()
        }
    }

    sidebar.reset = function () {
        _barchart.reset()
    }

    sidebar.dimensions = function (uiSelectors) {
        return _barchart.dimensions(
            uiSelectors.getAllDimensions(),
            uiSelectors.getAllSelections(),
        )
    }

    sidebar.draw = function (entitiesDict, data, backgroundInteractions, entityInteractions) {
        return _barchart.draw(entitiesDict, data, backgroundInteractions, entityInteractions)
    }

    function open() {
        document.getElementById("mySidebar").style.width = "250px";
        document.getElementById("main-container").style.marginLeft = "250px";
        document.getElementById("hsl-article").style.marginLeft = "250px";
        document.getElementById("sidebar-panel").style.visibility = "hidden";
        document.getElementById("searchByTerm-panel").style.marginLeft = "-120px"
        var w = Number(document.getElementById("svgHorizontalScrollbar").getAttribute("width")) - 250
        document.getElementById("svgHorizontalScrollbar").setAttribute("width", w)
    }

    function close() {
        document.getElementById("mySidebar").style.width = "0";
        document.getElementById("main-container").style.marginLeft = "0";
        document.getElementById("hsl-article").style.marginLeft = "0";
        document.getElementById("sidebar-panel").style.visibility = "visible";
        document.getElementById("searchByTerm-panel").style.marginLeft = "0px"
        var w = Number(document.getElementById("svgHorizontalScrollbar").getAttribute("width")) + 250
        document.getElementById("svgHorizontalScrollbar").setAttribute("width", w)
    }

    sidebar.updateSelected = function (data) {
        _barchart.updateSelected(data)
    }

    sidebar.updateAfterFilterAndSearch = function (selectedEntities) {
        _barchart.updateAfterFilterAndSearch(selectedEntities)
    }

    sidebar.updateSelected = function (data) {
        _barchart.updateSelected(data)
    }

    sidebar.getBarchartDim = function () {
        return _barchart.getDim()
    }

    return sidebar
}