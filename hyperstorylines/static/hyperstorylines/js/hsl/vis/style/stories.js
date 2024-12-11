import {
    appearanceWidth,
    defaultHighlightColor,
    defaultOpacity,
    defaultStrokeWidth,
    defaultStrokeWidthMax,
    dotColor,
    lineColor,
    obscureOpacity,
    obscureOpacityGlyph,
    sceneRectangleColor,
    selectedStrokeWidth,
    selectedStrokeWidthMax,
    termColor, glyphColor, defaultSceneRectStrokeWidth, selectedSceneRectStrokeWidth
} from "./constants.js";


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
function highlightColor(color) {
    // let hcl_c = d3.hcl(color)
    // hcl_c.c += 150
    let hsl_c = d3.hsl(color)
    hsl_c.s = 1
    return hsl_c
}

// COLOR GETTERS
export function selectedColor(color = undefined) {
    if (color === undefined) {
        return defaultHighlightColor()
    } else {
        return highlightColor(color)
    }
}

export function getGlyphColor(isIncluded, isSelected, hasColor) {
    if (hasColor) {
        if (isIncluded || isSelected) {
            return selectedColor(hasColor)
        } else {
            return hasColor
        }
    } else {
        if (isSelected) {
            if (isIncluded) {
                return termColor()
            } else {
                return selectedColor()
            }
        } else {
            if (isIncluded) {
                return termColor()
            } else {
                return glyphColor()
            }
        }
    }
}

// LINES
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

// GLYPHS

export function getOpacityGlyph(isSelectionActive, isSelected, isRelatedSelected) {
    if (isSelectionActive) {
        if (isSelected) {
            return defaultOpacity()
        } else {
            return obscureOpacityGlyph()
        }
    } else {
        return defaultOpacity()
    }
}

// SCENES RECTS
export function getSceneRectColor(isSelected) {
    if (isSelected) {
        return selectedColor()
    } else {
        return sceneRectangleColor()
    }
}

export function getSceneRectStrokeWidth(isSelected) {
    if (isSelected) {
        return selectedSceneRectStrokeWidth()
    } else {
        return defaultSceneRectStrokeWidth()
    }
}

// SCENES CIRCLES
export function getSceneCircleStrokeColor() {
    return dotColor()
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

export function getSceneCircleRadius(isSelected) {
    if (isSelected) return appearanceWidth() + 2
    return (appearanceWidth() - getSceneRectStrokeWidth(isSelected)) / 2
}

export function getSceneCircleOpacity(isSelectionActive, isSelected, isRelatedSelected) {
    if (isSelectionActive) {
        if (isSelected) {
            return defaultOpacity()
        } else if (isRelatedSelected) {
            return defaultOpacity() / 2
        } else {
            return obscureOpacity()
        }
    } else {
        return defaultOpacity()
    }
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
