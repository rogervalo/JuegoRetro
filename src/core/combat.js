(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.combat = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function dependencies() {
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      return {
        geometry: require('./geometry.js'),
        powerups: require('./powerups.js')
      };
    }
    return {
      geometry: globalThis.JuegoIA.geometry,
      powerups: globalThis.JuegoIA.powerups
    };
  }

  function resolvePlayerShots(state, config) {
    var deps = dependencies();
    var enemies = state.formation.enemies;
    for (var i = 0; i < state.bullets.length; i += 1) {
      var shot = state.bullets[i];
      if (!shot.active || shot.owner !== 'player') continue;

      if (state.boss && state.boss.alive && deps.geometry.overlaps(shot, state.boss)) {
        shot.active = false;
        state.boss.health = Math.max(0, state.boss.health - 1);
        if (state.boss.health === 0) state.boss.alive = false;
        continue;
      }

      for (var j = 0; j < enemies.length; j += 1) {
        var enemy = enemies[j];
        if (!enemy.alive) continue;
        var target = {
          x: enemy.x + state.formation.offsetX,
          y: enemy.y + state.formation.offsetY,
          width: enemy.width,
          height: enemy.height
        };
        if (deps.geometry.overlaps(shot, target)) {
          enemy.alive = false;
          shot.active = false;
          state.score += enemy.points;
          if (state.score > state.best) state.best = state.score;
          deps.powerups.maybeDrop(state, target.x, target.y, config);
          break;
        }
      }
    }
  }

  function finalizeBossDefeat(state, config) {
    var boss = state.boss;
    if (!boss || boss.alive || boss.rewarded || state.phase !== 'playing') return false;
    boss.rewarded = true;
    state.score += boss.points;
    if (state.score > state.best) state.best = state.score;
    dependencies().powerups.dropPowerUp(state, boss.x, boss.y, config, null, true);
    return true;
  }

  return {
    resolvePlayerShots: resolvePlayerShots,
    finalizeBossDefeat: finalizeBossDefeat
  };
});
