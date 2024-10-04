export default function scenesInteractions() {
    var interaction = {
        clickedOnce: false,
        timerClick: undefined
    }
    var _hsl
    interaction.hsl = function (hsl) {
        _hsl = hsl
        return interaction
    }

    interaction.click = function (event, scene, sceneMode) {
        d3.contextMenu('close');
        event.stopPropagation();
        scene.isOpen = !scene.isOpen
        console.debug(scene)
        if (sceneMode === 'cluster-glyph') {
            _hsl.expandGlyph(scene)
        } else {
            _hsl.expandScene(scene)
        }
    }
    return interaction
}
