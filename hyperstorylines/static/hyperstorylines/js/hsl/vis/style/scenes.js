export default function sceneStyle(feature) {
    var style = {
        labelSize: [195, 30],
        pathSpace: 25,
        groupMargin: 10,
        leftPadding: 20,
        rightPadding: 10,
        sceneWidth: 7
    }
    return style[feature]
}

export function sceneStyle_map_glyph(feature) {
    var style = {
        //labelSize: [10, 30],
        labelSize: [0, 0],
        pathSpace: 130,
        groupMargin: 20,
        leftPadding: 70,
        rightPadding: 70,
        sceneWidth: 325,
        sceneHeight: 325
    }
    return style[feature]
}