const _appearanceWidth = 7
const _sceneBaseHeight = 0
const _innerGlyphSize = 325

function getStyle(style, mode) {
    if (mode === undefined) {
        mode = 'default'
    }
    return style[mode]
}

export function appearanceWidth() {
    return _appearanceWidth
}

function sceneBaseHeight() {
    return _sceneBaseHeight
}

function innerGlyphSize() {
    return _innerGlyphSize
}

// Size of the intro labels' "hitbox" when detecting collisions with scenes and other intros [width, height]
export function labelSize(mode) {
    const style = {
        'default': [195, 30], 'cluster-glyph': [0, 0],
    }
    return getStyle(style, mode)
}

// Scene rectangle (closed) minimum height
export function pathSpace(mode) {
    const style = {
        'default': 25, 'cluster-glyph': 130,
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

// Value added to all scene X for placement
// TODO : Should probably be linked to relevant variables
export function leftPadding(mode) {
    const style = {
        'default': 20, 'cluster-glyph': 70,
    }
    return getStyle(style, mode)
}

export function rightPadding(mode) {
    const style = {
        'default': 10, 'cluster-glyph': 70,
    }
    return getStyle(style, mode)
}

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SCENE RECTANGLES
// Rectangles where the appearances appear (closed scene OR inner scene)
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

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
// Unsure how to modify this without breaking the visualization
// TODO : Should probably be linked to other relevant variables
export function scenePadding(mode) {
    const style = {
        'default': [5, 4, 5, 24], 'cluster-glyph': [0, innerGlyphSize(), 0, innerGlyphSize()],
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