import * as sceneStyle from "./scenes.js";
import {appearanceWidth, xDefaultWidth} from "./constants.js";

export function getChartDimensions(nScenes, mode) {
    var w = 500 + nScenes * xDefaultWidth()
    var h = 500 + nScenes * 1000
    if (mode === 'cluster-glyph') {
        w = 100 + nScenes * (sceneStyle.sceneWidth(mode) + 2 * sceneStyle.leftPadding(mode))
        h = 500 + nScenes * 1000
    }
    return [w, h]
}

export function layout(characteristic, split) {
    var style = {}
    if (split) {
        var hslBbox = d3.select('.hsl-container').node().getBoundingClientRect()
        style['yAxisSize'] = ((hslBbox.width) / appearanceWidth()) * 3
        style['yAxisMargin'] = 30
    } else {
        style['yAxisSize'] = sceneStyle.labelSize()[0]
        style['yAxisMargin'] = 0
    }
    return style[characteristic]
}