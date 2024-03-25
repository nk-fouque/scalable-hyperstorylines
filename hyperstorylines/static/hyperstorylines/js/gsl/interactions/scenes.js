export default function scenesInteractions() {
  var interaction = {
    clickedOnce: false,
    timerClick: undefined
  }
  var _gsl
  interaction.gsl = function (gsl) {
    _gsl = gsl
    return interaction
  }
  interaction.click = function (scene) {
  
  }
  return interaction
}
