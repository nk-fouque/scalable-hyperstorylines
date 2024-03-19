var _highlightColor = '#4292c6'
var _defaultOpa = 1
var _obscureOpa = 0.15
var _lineColor = '#bdbdbd'
var _dotColor = '#525252'
var _sceneRectangleColor = 'grey'
var _termColor = '#d94801'

var _default_stroke_width = 3
var _selected_stroke_width = 5

// STROKE WIDTH
function defaultStrokeWidth() {
    return _default_stroke_width
}

function selectedStrokeWidth() {
    return _selected_stroke_width
}

export function getLineStrokeWidth(isSelected, isTerm, hasColor) {
    if (isSelected || isTerm) {
        return selectedStrokeWidth()
    } else {
        return defaultStrokeWidth()
    }
}

// COLOR UTILS
function increaseSaturation(color) {
    let hsl_c = d3.hsl(color)
    hsl_c.s += 0.2
    return hsl_c
}

// COLOR GETTERS

export function selectedColor(color = undefined) {
    if (color === undefined) {
        return _highlightColor
    } else {
        return increaseSaturation(color)
    }
}

export function termColor() {
    return _termColor
}

export function defaultOpacity() {
    return _defaultOpa
}

export function obscureOpacity() {
    return _obscureOpa
}

// LINES
export function lineColor() {
    return _lineColor
}

export function getLineColor(isSelected, isTerm, hasColor) {
    if (hasColor) {
        if (isSelected) {
            if (isTerm) {
                return termColor()
            } else {
                return selectedColor(hasColor)
            }
        } else {
            return hasColor
        }
    } else {
        if (isSelected) {
            if (isTerm) {
                return termColor()
            } else {
                return selectedColor()
            }
        } else {
            return lineColor()
        }
    }
}

export function getOpacity(isSelectionActive, isSelected, isRelatedSelected) {
    if (isSelectionActive) {
        if (isSelected || isRelatedSelected) {
            return defaultOpacity()
        } else {
            return obscureOpacity()
        }
    } else {
        return defaultOpacity()
    }
}

// SCENES RECTS
export function sceneRectangleColor() {
    return _sceneRectangleColor
}

export function getSceneRectColor(isSelected) {
    if (isSelected) {
        return selectedColor()
    } else {
        return sceneRectangleColor()
    }
}

export function getSceneRectStrokeWidth(isSelected) {
    if (isSelected) {
        return 2
    } else {
        return 1
    }
}

// SCENES CIRCLES
export function dotColor() {
    return _dotColor
}

export function getSceneCircleFillColor(isSelected, isTerm) {
    if (isSelected) {
        if (isTerm)
            return termColor()
        else
            return selectedColor()
    } else {
        return dotColor()
    }
}

export function getSceneCircleStrokeColor() {
    return _dotColor
}

export function getSceneCircleRadius(scene) {
    return 3
}

// TEXT 
export function getTextColor(isSelected, isTerm) {
    if (isSelected) {
        if (isTerm) {
            return termColor()
        } else {
            return selectedColor()
        }
    } else {
        return '#000'
    }
}

export function getTextFontWeight(isSelected) {
    if (isSelected) {
        return 'bold'
    } else {
        return 'normal'
    }
}

// FILTER RECTS
export function getFilterRectColor(isTerm) {
    if (isTerm) {
        return termColor()
    } else {
        return selectedColor()
    }
}
