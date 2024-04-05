export default function sidebar() {
    var sidebar = {}
    var _hsl
    var _opened = false

    sidebar.hsl = function (hsl) {
        _hsl = hsl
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

    return sidebar
}