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
    termColor, glyphColor, defaultSceneRectStrokeWidth, selectedSceneRectStrokeWidth, lineOpacityModifier
} from "./constants.js";


// STROKE WIDTH
function localStrokeWidthMax(strokeWidth, maxStrokeWidth, maxSize) {
    return Math.min(maxSize * strokeWidth, maxStrokeWidth)
}

export function getLineStrokeWidth(isSelected, isTerm, hasColor, size, maxSize) {
    var strokeWidth, maxStrokeWidth
    if (isSelected || isTerm) {
        strokeWidth = selectedStrokeWidth()
        maxStrokeWidth = selectedStrokeWidthMax()
    } else {
        strokeWidth = defaultStrokeWidth()
        maxStrokeWidth = defaultStrokeWidthMax()
    }
    const size_factor = d3.scaleLinear()
        .domain([1, maxSize])
        .range([strokeWidth, localStrokeWidthMax(strokeWidth, maxStrokeWidth, maxSize)])
    return size_factor(Math.max(size, 1))
}

// GENERAL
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

export function getLineOpacity(isSelected, isTerm, hasColor) {
    return getOpacity(isSelected, isTerm, hasColor) * lineOpacityModifier()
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
export function getTextColor(isSelected, isTerm, isSelectedEditing) {
    if (isSelected) {
        if (isTerm) {
            return termColor()
        } else {
            return selectedColor()
        }
    } else {
        if (isSelectedEditing) {
            return selectedColor()
        } else {
            return '#000'
        }
    }
}

export function getTextFontWeight(isSelected, isSelectedEditing) {
    if (isSelected || isSelectedEditing) {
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
