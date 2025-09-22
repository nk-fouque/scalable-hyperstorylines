import {
    appearanceWidth,
    defaultHighlightColor,
    defaultOpacity,
    defaultSceneRectStrokeWidth,
    defaultStrokeWidth,
    defaultStrokeWidthMax,
    dotColor,
    glyphColor,
    lineColor,
    lineOpacityModifier,
    obscureOpacity,
    obscureOpacityGlyph,
    proxyHighlightColor,
    sceneRectangleColor,
    selectedSceneRectStrokeWidth,
    selectedStrokeWidth,
    selectedStrokeWidthMax,
    termColor
} from "./constants.js";


// STROKE WIDTH
function localStrokeWidthMax(strokeWidth, maxStrokeWidth, maxSize) {
    return Math.min(maxSize * strokeWidth, maxStrokeWidth)
}

export function getLineStrokeWidth(isSelected, isTerm, hasColor, size, maxSize, isAggr) {
    var strokeWidth, maxStrokeWidth
    if (isSelected) {
        strokeWidth = selectedStrokeWidth()
        maxStrokeWidth = selectedStrokeWidthMax()
    } else {
        strokeWidth = defaultStrokeWidth()
        maxStrokeWidth = defaultStrokeWidthMax()
    }
    const size_factor = d3.scaleLinear()
        .domain([1, Math.min(2, maxSize), maxSize])
        .range([strokeWidth, strokeWidth * Math.min(2, maxSize), localStrokeWidthMax(strokeWidth, maxStrokeWidth, maxSize)])
    return size_factor(Math.max(size, isAggr ? 1.5 : 1))
}

// GENERAL
export function getOpacity(isSelectionActive, isSelected, isRelatedSelected, isProxySelected, isHidden) {
    if (isSelectionActive) {
        if (isSelected || isRelatedSelected || isProxySelected) return defaultOpacity()
        return isHidden ? 0 : obscureOpacity()
    } else {
        return isHidden ? 0 : defaultOpacity()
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

export function proxySelectedColor(color = undefined) {
    if (color === undefined) {
        return proxyHighlightColor()
    } else {
        return highlightColor(color)
    }
}

export function getGlyphColor(isIncluded, isSelected, hasColor, isProxySelected) {
    if (hasColor) {
        if (isIncluded || isSelected) return selectedColor(hasColor)
        if (isProxySelected) return proxySelectedColor(hasColor)
        return hasColor
    } else {
        if (isIncluded) return termColor()
        if (isSelected) return selectedColor()
        if (isProxySelected) return proxySelectedColor()
        return glyphColor()
    }
}

// LINES
export function getLineColor(isSelected, isTerm, hasColor, wiggle) {
    if (hasColor) {
        if (isTerm) return termColor() // Just for the demo
        if (isSelected || isTerm) return selectedColor(hasColor)
        return hasColor
    } else {
        if (isTerm) return termColor()
        if (isSelected) return selectedColor()
        if (wiggle) return "url(#gradLine)"
        return lineColor()
    }
}

export function getLineOpacity(isSelected, isTerm, hasColor, isHybrid) {
    return getOpacity(isSelected, isTerm, hasColor, false, isHybrid) * lineOpacityModifier()
}

// GLYPHS
export function getOpacityGlyph(isSelectionActive, isSelected, isRelatedSelected) {
    if (isSelectionActive) {
        if (isSelected) return defaultOpacity()
        return obscureOpacityGlyph()
    } else {
        return defaultOpacity()
    }
}

// SCENES RECTS
export function getSceneRectColor(isSelected) {
    if (isSelected) return selectedColor()
    return sceneRectangleColor()
}

export function getSceneRectStrokeWidth(isSelected) {
    if (isSelected) return selectedSceneRectStrokeWidth()
    return defaultSceneRectStrokeWidth()
}

// SCENES CIRCLES
export function getSceneCircleStrokeColor() {
    return dotColor()
}

export function getSceneCircleFillColor(isSelected, isTerm) {
    if (isTerm) return termColor()
    if (isSelected) return selectedColor()
    return dotColor()
}

export function getSceneCircleRadius(isSelected) {
    if (isSelected) return appearanceWidth() + 2
    return (appearanceWidth() - getSceneRectStrokeWidth(isSelected)) / 2
}

export function getSceneCircleOpacity(isSelectionActive, isSelected, isRelatedSelected) {
    if (isSelectionActive) {
        if (isSelected) return defaultOpacity()
        if (isRelatedSelected) return defaultOpacity() / 2
        return obscureOpacity()
    } else {
        return defaultOpacity()
    }
}

// TEXT
export function getTextColor(isSelected, isTerm, isProxySelected, isSelectedEditing) {
    var hasColor
    if (isTerm) hasColor = termColor()
    if (isSelected || isSelectedEditing) return selectedColor(hasColor)
    if (isProxySelected) return proxySelectedColor(hasColor)
    return '#000'
}

export function getTextFontWeight(isSelected, isProxySelected, isSelectedEditing) {
    if (isSelected || isProxySelected || isSelectedEditing) return 'bold'
    return 'normal'
}

// FILTER RECTS
export function getFilterRectColor(isTerm) {
    if (isTerm) return termColor()
    return selectedColor()
}
