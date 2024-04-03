export default function layout(characteristic) {
    var hslBbox = d3.select('.hsl-container').node().getBoundingClientRect()
    var style = {
        yAxisSize: ((hslBbox.width) / 7) * 3,
    }
    return style[characteristic]
}
  