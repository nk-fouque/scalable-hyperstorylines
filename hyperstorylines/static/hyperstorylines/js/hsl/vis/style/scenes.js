import {appearanceWidth, sceneBaseHeight, innerGlyphSize, left, defaultStrokeWidthMax} from "./constants.js"

function getStyle(style, mode) {
    if (mode === undefined) {
        mode = 'default'
    }
    return style[mode]
}

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// GLOBAL
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function xWidth(mode) {
    return sceneWidth(mode) + leftPadding(mode) + rightPadding(mode)
}

// Size of the intro labels' : [width, height]
// Affects "hitbox" when detecting collisions
export function labelSize(mode) {
    const style = {
        'default': [left(), 30], 'cluster-glyph': [0, 0],
    }
    return getStyle(style, mode)
}

// Vertical space allocated around an appearance
export function pathSpace(mode) {
    const style = {
        'default': defaultStrokeWidthMax(), 'cluster-glyph': 130,
    }
    return getStyle(style, mode)
}

// Vertical margin between grouped communities
export function groupMargin(mode) {
    const style = {
        'default': 10, 'cluster-glyph': 20,
    }
    return getStyle(style, mode)
}

// Padding to the left of scene (between scene and X bar or between scene and last scene)
export function leftPadding(mode) {
    const style = {
        'default': 50, 'cluster-glyph': 70,
    }
    return getStyle(style, mode)
}

// Padding to the right of scene (between scene and X bar, does not affect distance between scenes)
export function rightPadding(mode) {
    const style = {
        'default': 20, 'cluster-glyph': 70,
    }
    return getStyle(style, mode)
}

export function outliersOffset(mode) {
    return labelSize(mode)[0]
}

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SCENE RECTANGLES
// Rectangles where the appearances appear (closed scene OR inner scene)
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sceneSize(mode) {
    return [appearanceWidth(mode), sceneHeight(mode, 0)]
}

// Position of the scene rectangle left border from the center of appearance circles
export function sceneRectangleX(mode) {
    const style = {
        'default': -appearanceWidth() / 2, 'cluster-glyph': 0,
    }
    return getStyle(style, mode)
}

// Scene rectangle width
export function sceneWidth(mode) {
    const style = {
        'default': appearanceWidth(), 'cluster-glyph': innerGlyphSize(),
    }
    return getStyle(style, mode)
}

// Scene rectangle height
// In default mode, uses the height of the scene provided (calculated from number of appearances)
// In glyph mode provides a fixed glyph size
export function sceneHeight(mode, height) {
    const style = {
        'default': sceneBaseHeight() + height, 'cluster-glyph': innerGlyphSize(),
    }
    return getStyle(style, mode)
}

// Variables controlling the position scenes on their line
export function scenePadding(mode) {
    const style = {
        'default': [5, 4, 5, 4 + leftPadding(mode)], 'cluster-glyph': [0, innerGlyphSize(), 0, innerGlyphSize()],
    }
    return getStyle(style, mode)
}

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// WHITE RECTANGLES
// Low opacity rectangles around scenes providing a distinction between links outside and inside the scenes
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// The additional width the white rectangle should provide
function whiteRectangleExtraWidth(mode) {
    const style = {
        'default': 5, 'cluster-glyph': appearanceWidth(),
    }
    return getStyle(style, mode)
}


// Starting X position for the white rectangle
export function whiteRectangleX(mode) {
    return sceneRectangleX(mode) - whiteRectangleExtraWidth(mode)
}

// Starting Y position for the white rectangle
export function whiteRectangleY(mode) {
    const style = {
        'default': -1, 'cluster-glyph': 0,
    }
    return getStyle(style, mode)
}

// Width of the white rectangle
export function whiteRectangleWidth(mode) {
    const style = {
        'default': appearanceWidth() + 2 * whiteRectangleExtraWidth(mode),
        'cluster-glyph': innerGlyphSize() + 2 * whiteRectangleExtraWidth(mode),
    }
    return getStyle(style, mode)
}

// Height of the white rectangle
export function whiteRectangleHeight(mode, height) {
    const style = {
        'default': height + 2, 'cluster-glyph': innerGlyphSize(),
    }
    return getStyle(style, mode)
}

// Clip path width
export function clipPathWidth(mode) {
    const style = {
        'default': whiteRectangleExtraWidth(mode) + 0.5,
        'cluster-glyph': whiteRectangleExtraWidth(mode) + 0.5,
    }
    return getStyle(style, mode)
}

export function clipPathHeight(mode) {
    const style = {
        'default': pathSpace(mode),
        'cluster-glyph': pathSpace(mode),
    }
    return getStyle(style, mode)
}