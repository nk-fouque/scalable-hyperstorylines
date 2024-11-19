export function getTranslateCoordinates(node) {
    const transform = node.getAttribute('transform')
    const result = {
        x: 0,
        y: 0
    }
    if (transform !== null) {
        const indexStartParentesis = transform.indexOf('(')
        const indexComma = transform.indexOf(',')
        result.x = Number(transform.substring(indexStartParentesis + 1, indexComma))
        result.y = Number(transform.substring(indexComma + 1, transform.length - 1))
    }
    return result
}

export function cleanName(string) {
    var result = string
    const to_replace = ['-', '(', ')', ' ', '.']
    to_replace.forEach(c => {
        result = replaceAll(result, c, '')
    })
    return result
}

export function getLinkGroupId(d, i) {

    var result = 'link-S-'
    var source = d.source
    if (source.scene) {
        result += 'scene-' + source.scene.id + '-'
    }
    result += 'char-' + source.character.id
    result += '-T-'
    var target = d.target
    if (target.scene) {
        result += 'scene-' + target.scene.id + '-'
    }
    result += 'char-' + target.character.id
    return validCssSelector(result)
}

function escapeRegExp(string) {
    return string.replace(/[.*+\-?^${}()|[\]\\]/g, '\\$&') // $& means the whole matched string
}

export function replaceAll(str, find, _replace) {
    return str.replace(new RegExp(escapeRegExp(find), 'g'), _replace)
}

export function nameCutter(name) {
    return name.substring(0, 20)
}

String.prototype.getAllIndices = function (strFind) {
    const regex = new RegExp(strFind, "ig");
    return this.matchAll(regex);
};

export function validCssSelector(str) {
    const regex = /[ ~!@$%^&*()+=,./';:"?><\[\]\\{}|`#]/ig
    return str.replaceAll(regex, '_')
}

export function narrativeLink(d) {
    var curvature = 0.5;
    var x0, x1, y0, y1, cx0, cy0, cx1, cy1, ci;
    x0 = d[0][0]
    y0 = d[0][1]
    x1 = d[1][0]
    y1 = d[1][1]
    ci = d3.interpolateNumber(x0, x1);
    cx0 = ci(curvature);
    cy0 = y0;
    cx1 = ci(1 - curvature);
    cy1 = y1;
    return "M" + x0 + "," + y0 +
        "C" + cx0 + "," + cy0 +
        " " + cx1 + "," + cy1 +
        " " + x1 + "," + y1;
}

export function loading() {
    d3.selectAll('.hsl-container').style('opacity', 0.7)
    d3.select('.loading').style('visibility', 'visible').style('pointer-events', 'all')
}

export function ready() {
    d3.selectAll('.hsl-container').style('opacity', 1)
    d3.select('.loading').style('visibility', 'hidden').style('pointer-events', 'none')
}

export function loadingSummary() {
    d3.selectAll('.hsl-barchart').style('opacity', 0.7)
    d3.select('.loading-summary').style('display', 'block').style('pointer-events', 'all')
}

export function readySummary() {
    d3.selectAll('.hsl-barchart').style('opacity', 1)
    d3.select('.loading-summary').style('display', 'none').style('pointer-events', 'none')
}