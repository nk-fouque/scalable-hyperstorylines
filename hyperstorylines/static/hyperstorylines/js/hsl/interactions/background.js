export default function backgroundInteractions() {
    var interaction = {
        clickedOnce: false,
        timerClick: undefined
    }
    var _hsl
    interaction.hsl = function (hsl) {
        _hsl = hsl
        return interaction
    }

    interaction.click = function (event) {
        d3.contextMenu('close');
        event.stopPropagation();
        if (interaction.clickedOnce) {
            interaction.runDoubleClick()
        } else {
            interaction.timerClick = setTimeout(function () {
                interaction.runSimpleClick()
            }, 230)
            interaction.clickedOnce = true
        }
    }
    interaction.runSimpleClick = function () {
        click()
        interaction.clickedOnce = false
    }
    interaction.runDoubleClick = function () {
        interaction.clickedOnce = false
        clearTimeout(interaction.timerClick)
        doubleClick()
    }
    interaction.wheel = function (event) {
        if (event.ctrlKey) {
            const posX = event.target.firstChild.attributes.transform.value.replace('translate(', '').replace(')', '').split(',')[0]
            const posY = event.target.parentNode.parentNode.parentNode.scrollTop
            const portWidth = event.target.parentNode.clientWidth
            const portHeight = event.target.parentNode.parentNode.parentNode.clientHeight

            if (event.deltaY > 0) {
                // Zoom Out
                _hsl.moveToPositions([-posX - portWidth * 0.1, posY - portHeight * 0.05])
            } else if (event.deltaY < 0) {
                // Zoom In
                _hsl.moveToPositions([-posX + (event.layerX - (portWidth / 2)) * 0.1, posY + event.layerY * 0.05])
            }
        }
    }

    function click() {

    }

    function doubleClick() {
        _hsl.resetSelected()
        // _hsl.filter()
    }

    return interaction
}
