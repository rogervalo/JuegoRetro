(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.powerups = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function dependencies() {
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      return {
        powerup: require('../entities/powerup.js'),
        geometry: require('./geometry.js')
      };
    }
    return {
      powerup: globalThis.JuegoIA.powerup,
      geometry: globalThis.JuegoIA.geometry
    };
  }

  function nextRandom(state) {
    state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
    return state.rngState / 4294967296;
  }

  function randomType(state) {
    var types = dependencies().powerup.TYPES;
    return types[Math.floor(nextRandom(state) * types.length)];
  }

  function dropPowerUp(state, x, y, config, type, force) {
    if (state.powerUps.length >= config.maxPowerUps) {
      if (!force) return null;
      state.powerUps.shift();
    }
    var chosen = dependencies().powerup.TYPES.indexOf(type) === -1 ? randomType(state) : type;
    var powerUp = dependencies().powerup.createPowerUp(chosen, x, y, config);
    state.powerUps.push(powerUp);
    return powerUp;
  }

  function maybeDrop(state, x, y, config, roll) {
    if (state.powerUps.length >= config.maxPowerUps) return null;
    var value = typeof roll === 'number' ? roll : nextRandom(state);
    if (value >= config.powerUpDropChance) return null;
    return dropPowerUp(state, x, y, config, null, false);
  }

  function applyPowerUp(state, powerUp, config) {
    if (powerUp.type === 'double') {
      state.effects.doubleShot = config.doubleShotDuration;
    } else if (powerUp.type === 'shield') {
      state.effects.shield = config.shieldDuration;
    } else if (state.lives < config.maxLives) {
      state.lives += 1;
    } else {
      state.score += config.extraLifeBonus;
      if (state.score > state.best) state.best = state.score;
    }
    powerUp.active = false;
    return powerUp.type;
  }

  function advancePowerUps(state, dt, config) {
    var deps = dependencies();
    var collected = 0;
    var write = 0;
    for (var i = 0; i < state.powerUps.length; i += 1) {
      var powerUp = state.powerUps[i];
      if (!powerUp.active) continue;
      deps.powerup.advancePowerUp(powerUp, dt, config);
      if (powerUp.active && deps.geometry.overlaps(powerUp, state.ship)) {
        applyPowerUp(state, powerUp, config);
        collected += 1;
      }
      if (powerUp.active) {
        state.powerUps[write] = powerUp;
        write += 1;
      }
    }
    state.powerUps.length = write;
    return collected;
  }

  function updateEffects(state, dt) {
    state.effects.doubleShot = Math.max(0, state.effects.doubleShot - dt);
    state.effects.shield = Math.max(0, state.effects.shield - dt);
  }

  function isShieldActive(state) {
    return state.effects.shield > 0;
  }

  function isDoubleShotActive(state) {
    return state.effects.doubleShot > 0;
  }

  return {
    nextRandom: nextRandom,
    dropPowerUp: dropPowerUp,
    maybeDrop: maybeDrop,
    applyPowerUp: applyPowerUp,
    advancePowerUps: advancePowerUps,
    updateEffects: updateEffects,
    isShieldActive: isShieldActive,
    isDoubleShotActive: isDoubleShotActive
  };
});
