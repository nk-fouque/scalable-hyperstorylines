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