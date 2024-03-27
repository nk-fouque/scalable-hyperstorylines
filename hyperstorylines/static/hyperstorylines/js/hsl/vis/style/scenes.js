const _appearanceWidth = 7
const _miniMapSize = 325

function getStyle(style, mode) {
    if (mode === undefined) {
        mode = 'default'
    }
    return style[mode]
}

function appearanceWidth() {
    return _appearanceWidth
}

function miniMapSize() {
    return _miniMapSize
}

export function labelSize(mode) {
    const style = {
        'default': [195, 30],
        'map-glyph': [0, 0],
    }
    return getStyle(style, mode)
}

export function pathSpace(mode) {
    const style = {
        'default': 25,
        'map-glyph': 130,
    }
    return getStyle(style, mode)
}

export function groupMargin(mode) {
    const style = {
        'default': 10,
        'map-glyph': 20,
    }
    return getStyle(style, mode)
}

export function leftPadding(mode) {
    const style = {
        'default': 20,
        'map-glyph': 70,
    }
    return getStyle(style, mode)
}

export function rightPadding(mode) {
    const style = {
        'default': 10,
        'map-glyph': 70,
    }
    return getStyle(style, mode)
}

export function sceneWidth(mode) {
    const style = {
        'default': appearanceWidth(),
        'map-glyph': miniMapSize(),
    }
    return getStyle(style, mode)
}

export function sceneHeight(mode, height) {
    const style = {
        'default': height,
        'map-glyph': miniMapSize(),
    }
    return getStyle(style, mode)
}

export function scenePadding(mode) {
    const style = {
        'default': [5, 4, 5, 24],
        'map-glyph': [0, miniMapSize(), 0, miniMapSize()],
    }
    return getStyle(style, mode)
}

export function whiteRectangleX(mode) {
    const style = {
        'default': -appearanceWidth() / 2 - 5,
        'map-glyph': -appearanceWidth(),
    }
    return getStyle(style, mode)
}

export function whiteRectangleY(mode) {
    const style = {
        'default': -1,
        'map-glyph': 0,
    }
    return getStyle(style, mode)
}

export function whiteRectangleWidth(mode) {
    const style = {
        'default': appearanceWidth() + 10,
        'map-glyph': appearanceWidth() * 2 + miniMapSize(),
    }
    return getStyle(style, mode)
}

export function whiteRectangleHeight(mode, height) {
    const style = {
        'default': height + 2,
        'map-glyph': miniMapSize(),
    }
    return getStyle(style, mode)
}

export function sceneRectangleX(mode) {
    const style = {
        'default': -appearanceWidth() / 2,
        'map-glyph': 0,
    }
    return getStyle(style, mode)
}