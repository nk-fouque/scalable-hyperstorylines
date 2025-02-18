const _appearanceWidth = 7
const _sceneBaseHeight = 0
const _innerGlyphSize = 325

var _defaultStrokeWidth = 3
var _selectedStrokeWidth = 5
var _defaultStrokeWidthMax = 30
var _selectedStrokeWidthMax = 36

var _defaultSceneRectStrokeWidth = 1
var _selectedSceneRectStrokeWidth = 6

// Colors must correspond to colors in common.css
var _lineColor = '#bdbdbd'
var _dotColor = '#525252'
var _sceneRectangleColor = 'grey'
var _highlightColor = '#4292c6'
var _proxyHighlightColor = '#86b8da'
var _termColor = '#cf4c0b'
var _glyphColor = '#d9d9d9'
var _sceneScrollLineColor = '#bdbdbd'

var _defaultOpa = 1
var _obscureOpa = 0.15
var _lineOpaMod = 0.8

var _left = 195 // If changed, --left must be changed in hsl.css
var _xDefaultWidth = 75

// MISC
export function left() {
    return _left
}

export function xDefaultWidth() {
    return _xDefaultWidth
}

// SCENE SIZE
export function appearanceWidth() {
    return _appearanceWidth
}

export function sceneBaseHeight() {
    return _sceneBaseHeight
}

export function innerGlyphSize() {
    return _innerGlyphSize
}

// SCENE RECTANGLE
export function defaultSceneRectStrokeWidth() {
    return _defaultSceneRectStrokeWidth
}

export function selectedSceneRectStrokeWidth() {
    return _selectedSceneRectStrokeWidth
}

// LINE THICKNESS
export function defaultStrokeWidth() {
    return _defaultStrokeWidth
}

export function selectedStrokeWidth() {
    return _selectedStrokeWidth
}

export function defaultStrokeWidthMax() {
    return _defaultStrokeWidthMax
}

export function selectedStrokeWidthMax() {
    return _selectedStrokeWidthMax
}

// COLORS
export function defaultHighlightColor() {
    return _highlightColor
}

export function proxyHighlightColor() {
    return _proxyHighlightColor
}

export function termColor() {
    return _termColor
}

export function lineColor() {
    return _lineColor
}

export function glyphColor() {
    return _glyphColor
}

export function dotColor() {
    return _dotColor
}

export function sceneRectangleColor() {
    return _sceneRectangleColor
}

// OPACITY
export function defaultOpacity() {
    return _defaultOpa
}

export function obscureOpacity() {
    return _obscureOpa
}

export function obscureOpacityGlyph() {
    return _obscureOpa
}

export function lineOpacityModifier() {
    return _lineOpaMod
}