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

    function click() {

    }

    function doubleClick() {
        _hsl.resetSelected()
        // _hsl.filter()
    }

    return interaction
}
