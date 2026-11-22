(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.powerup = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TYPES = Object.freeze(['evolution', 'shield', 'life']);
  var nextId = 1;

  function createPowerUp(type, x, y, config) {
    return {
      id: nextId++,
      type: type,
      x: x,
      y: y,
      prevX: x,
      prevY: y,
      width: config.powerUpSize,
      height: config.powerUpSize,
      velocityY: config.powerUpFallSpeed,
      active: true
    };
  }

  function advancePowerUp(powerUp, dt, config) {
    powerUp.y += powerUp.velocityY * dt;
    if (powerUp.y - powerUp.height / 2 > config.fieldHeight) {
      powerUp.active = false;
    }
    return powerUp;
  }

  return {
    TYPES: TYPES,
    createPowerUp: createPowerUp,
    advancePowerUp: advancePowerUp
  };
});
