import * as sceneStyle from "./scenes.js";

export function getChartDimensions(nScenes, mode) {
    var w = 500 + nScenes * 30
    var h = 500 + nScenes * 1000
    if (mode === 'cluster-glyph') {
        w = 100 + nScenes * (sceneStyle.sceneWidth(mode) + 2 * sceneStyle.leftPadding(mode))
        h = 500 + nScenes * 1000
    }
    return [w, h]
}

export function layout(characteristic) {
    var hslBbox = d3.select('.hsl-container').node().getBoundingClientRect()
    var style = {
        yAxisSize: ((hslBbox.width) / 7) * 3,
    }
    return style[characteristic]
}