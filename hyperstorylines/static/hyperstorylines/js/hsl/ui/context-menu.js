const contextMenu = document.getElementById("entity-context-menu");

export function entityContextMenu(interaction) {
    // console.log(interaction)
    var hsl = interaction.getHsl()
    var entityMenu = [
        {
            title: function (d) {
                if (hsl.isEntitySelected(d.character)) {
                    return 'Deselect'
                } else {
                    return 'Select'
                }
            },
            action: function (d) {
                hsl.select(d.character)
            },
            disabled: false // optional, defaults to false
        },
        {
            title: function (d) {
                if (hsl.isEntityFiltered(d.character)) {
                    return 'Remove From Filter'
                } else {
                    return 'Add to Filter'
                }
            },
            action: function (d) {
                hsl.filter(d.character)
            }
        },
        {
            title: 'Change Color',
            children: [
                {
                    title: 'Reset Color',
                    action: function (d) {
                        hsl.removeColor(d.character)
                        hsl.updateSelected()
                    }
                },
                {
                    title: 'Green',
                    action: function (d) {
                        hsl.addColor(d.character, 'green')
                        hsl.updateSelected()
                    }
                },
                {
                    title: 'Blue',
                    action: function (d) {
                        hsl.addColor(d.character, 'blue')
                        hsl.updateSelected()
                    }
                },
                {
                    title: 'Red',
                    action: function (d) {
                        hsl.addColor(d.character, 'red')
                        hsl.updateSelected()
                    }
                }
            ]
        }
    ]
    return entityMenu;
}
