import barchart from "../vis/side-panel/barchart.js";
import details from "../vis/side-panel/articles-details.js";

export default function sidebar() {
    var sidebar = {}
    var _hsl
    var _opened = false

    var _active
    var _menus
    var _barchart
    var _details

    sidebar.hsl = function (hsl) {
        _hsl = hsl
        _barchart = barchart().hsl(hsl)
        _details = details().hsl(hsl)
        _menus = {
            "summary-barchart": "Summary Bar Chart",
            "articles-details": "Details",
            "options-side": "Options"
        }
        _active = "summary-barchart"
        createDropdown()
        addListeners()
        return sidebar
    }

    function addListeners() {
        d3.selectAll('.sidebar-btn')
            .on('click', function () {
                sidebar.toggle()
            })
    }

    // Sidebar open/close
    sidebar.toggle = function () {
        _opened = !_opened
        if (_opened) {
            open()
        } else {
            close()
        }
    }

    function open() {
        document.getElementById("mySidebar").style.width = "250px";
        document.getElementById("main-container").style.marginLeft = "250px";
        document.getElementById("hsl-legend-color").style.marginLeft = "250px";
        document.getElementById("sidebar-panel").style.visibility = "hidden";
        document.getElementById("searchByTerm-panel").style.marginLeft = "-120px"
        var w = Number(document.getElementById("svgHorizontalScrollbar").getAttribute("width")) - 250
        document.getElementById("svgHorizontalScrollbar").setAttribute("width", w)
        sidebar.draw()
    }

    function close() {
        document.getElementById("mySidebar").style.width = "0";
        document.getElementById("main-container").style.marginLeft = "0";
        document.getElementById("hsl-legend-color").style.marginLeft = "0";
        document.getElementById("sidebar-panel").style.visibility = "visible";
        document.getElementById("searchByTerm-panel").style.marginLeft = "0px"
        var w = Number(document.getElementById("svgHorizontalScrollbar").getAttribute("width")) + 250
        document.getElementById("svgHorizontalScrollbar").setAttribute("width", w)
    }

    sidebar.isOpen = function () {
        return _opened
    }

    // Menu controls
    function createDropdown() {
        d3.select('#sidebarSelect_label').html("Active Menu : " + _menus[_active])
        const btSelectMenuDrop = d3.select('#sidebarSelect')
        for (let menu in _menus) {
            btSelectMenuDrop
                .append('a')
                .attr('class', () => {
                    if (_active === menu) {
                        return 'dropdown-item active'
                    } else {
                        return 'dropdown-item'
                    }
                })
                .attr('id', menu + 'Select')
                .html(_menus[menu])
                .on('click', () => {
                    _active = menu
                    initActive()
                })
        }
    }

    function initActive() {
        d3.select('#sidebarSelect_label').html("Active Menu : " + _menus[_active])

        d3.selectAll('.sidebar-submenu').style('display', 'none')
        d3.select('#' + _active).style('display', 'block')

        d3.select('#sidebarSelect').selectAll('.dropdown-item').classed('active', false)
        d3.select('#' + _active + 'Select').classed('active', true)
    }

    // Barchart Controls
    sidebar.dimensions = function (uiSelectors) {
        return _barchart.dimensions(
            uiSelectors.getAllDimensions(),
            uiSelectors.getAllSelections(),
        )
    }

    sidebar.data = function (entitiesDict, data) {
        // Check if entity type is still the right type, can be wrong if barchart dimension has been changed while another barchart was loading
        const entitiesType = Object.values(entitiesDict)[0].type
        if (entitiesType === _barchart.getDim()) {
            _barchart.data(entitiesDict, data)
        } else {
            console.warn("Skipped updating barchart data for " + entitiesType)
        }
    }

    sidebar.draw = function (backgroundInteractions, entityInteractions) {
        if (_barchart.dataChanged()) {
            _barchart.clean()
            _barchart.draw(backgroundInteractions, entityInteractions)
        } else {
            console.warn("Barchart hasn't changed")
        }
    }

    sidebar.clean = function () {
        return _barchart.clean()
    }

    sidebar.updateAfterFilterAndSearch = function (selectedEntities) {
        _barchart.updateAfterFilterAndSearch(selectedEntities)
    }

    sidebar.updateSelected = function (data) {
        _barchart.updateSelected(data)
        _details.updateSelected(data)
    }

    sidebar.getBarchartDim = function () {
        return _barchart.getDim()
    }

    sidebar.reset = function () {
        _barchart.reset()
    }

    // Details controls
    sidebar.addEdgesDetails = function (_data, scene, yDim) {
        if (!_opened) {
            sidebar.toggle()
            _active = "articles-details"
            initActive()
        }
        return _details.addEdgesDetails(_data, scene, yDim)
    }

    sidebar.removeEdgesDetails = function (scene) {
        return _details.removeEdgesDetails(scene)
    }

    sidebar.addEntityDetails = function (_data, entity) {
        return _details.addEntity(_data, entity)
    }

    sidebar.removeEntityDetails = function (entity) {
        return _details.removeEntity(entity)
    }

    return sidebar
}