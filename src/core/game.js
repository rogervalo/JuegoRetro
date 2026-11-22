(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.game = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function dependencies() {
    if (typeof module === 'object' && module.exports && typeof require === 'function') {
      return {
        ship: require('../entities/ship.js'),
        bullet: require('../entities/bullet.js'),
        formation: require('../entities/formation.js'),
        boss: require('../entities/boss.js'),
        gameState: require('../state/game-state.js'),
        geometry: require('./geometry.js'),
        powerups: require('./powerups.js'),
        combat: require('./combat.js')
      };
    }
    return {
      ship: globalThis.JuegoIA.ship,
      bullet: globalThis.JuegoIA.bullet,
      formation: globalThis.JuegoIA.formation,
      boss: globalThis.JuegoIA.boss,
      gameState: globalThis.JuegoIA.gameState,
      geometry: globalThis.JuegoIA.geometry,
      powerups: globalThis.JuegoIA.powerups,
      combat: globalThis.JuegoIA.combat
    };
  }

  function compactBullets(bullets) {
    var write = 0;
    for (var i = 0; i < bullets.length; i += 1) {
      if (bullets[i].active) {
        bullets[write] = bullets[i];
        write += 1;
      }
    }
    bullets.length = write;
  }

  function start(state, config, best) {
    var fresh = dependencies().gameState.createGameState(config, best);
    Object.keys(fresh).forEach(function (key) {
      state[key] = fresh[key];
    });
    state.phase = 'playing';
    return state;
  }

  function restart(state, config) {
    return start(state, config, state.best);
  }

  function startWave(state, deps, config) {
    if (deps.boss.isBossWave(state.wave, config)) {
      state.formation = deps.formation.createEmptyFormation(state.wave, config);
      state.boss = deps.boss.createBoss(state.wave, config);
    } else {
      state.formation = deps.formation.createFormation(state.wave, config);
      state.boss = null;
    }
  }

  function fire(state, config) {
    if (state.phase !== 'playing') return [];
    var deps = dependencies();
    if (deps.bullet.countActivePlayerBullets(state.bullets) > 0) return [];

    var y = state.ship.y - state.ship.height / 2 - 8;
    var level = state.ship.level;
    var shots = [];
    if (level >= config.evolutionMaxLevel) {
      var lateralY = state.ship.y - state.ship.height / 2 - 4;
      shots.push(deps.bullet.createBullet('player', state.ship.x, y, config));
      shots.push(deps.bullet.createBullet(
        'player', state.ship.x - config.evolutionSpreadLevel3, lateralY, config
      ));
      shots.push(deps.bullet.createBullet(
        'player', state.ship.x + config.evolutionSpreadLevel3, lateralY, config
      ));
    } else if (level === 2) {
      shots.push(deps.bullet.createBullet(
        'player', state.ship.x - config.evolutionSpreadLevel2, y, config
      ));
      shots.push(deps.bullet.createBullet(
        'player', state.ship.x + config.evolutionSpreadLevel2, y, config
      ));
    } else {
      shots.push(deps.bullet.createBullet('player', state.ship.x, y, config));
    }
    for (var i = 0; i < shots.length; i += 1) state.bullets.push(shots[i]);
    return shots;
  }

  function updateBest(state) {
    if (state.score > state.best) state.best = state.score;
    return state.best;
  }

  function loseLife(state, config) {
    var deps = dependencies();
    if (state.phase !== 'playing' || state.invulnerabilityLeft > 0) return false;
    if (deps.powerups.isShieldActive(state)) return false;
    state.lives -= 1;
    state.ship.level = 1;
    state.invulnerabilityLeft = config.invulnerabilityTime;
    if (state.lives <= 0) {
      state.lives = 0;
      state.phase = 'gameover';
      updateBest(state);
    } else {
      state.bullets.length = 0;
      if (!state.boss) {
        state.formation = deps.formation.createFormation(state.wave, config);
      }
    }
    return true;
  }

  function spawnEnemyShot(state, deps, config) {
    if (state.boss) {
      if (!state.boss.alive) return;
      if (!deps.boss.consumeBossFire(state.boss, config)) return;
      state.bullets.push(deps.bullet.createBullet(
        'enemy',
        state.boss.x,
        state.boss.y + state.boss.height / 2 + 10,
        config
      ));
      return;
    }

    if (!deps.formation.consumeEnemyFire(state.formation, config)) return;
    var alive = [];
    for (var i = 0; i < state.formation.enemies.length; i += 1) {
      if (state.formation.enemies[i].alive) alive.push(state.formation.enemies[i]);
    }
    if (alive.length === 0) return;
    var index = Math.floor(state.elapsedTime * 10) % alive.length;
    var shooter = alive[index];
    state.bullets.push(deps.bullet.createBullet(
      'enemy',
      shooter.x + state.formation.offsetX,
      shooter.y + state.formation.offsetY + shooter.height / 2 + 8,
      config
    ));
  }

  function checkPlayerDamage(state, deps, config) {
    if (state.invulnerabilityLeft > 0 || state.phase !== 'playing') return;
    if (deps.powerups.isShieldActive(state)) return;

    var ship = state.ship;
    for (var i = 0; i < state.bullets.length; i += 1) {
      var shot = state.bullets[i];
      if (shot.active && shot.owner === 'enemy' && deps.geometry.overlaps(shot, ship)) {
        loseLife(state, config);
        return;
      }
    }
    for (var j = 0; j < state.formation.enemies.length; j += 1) {
      var enemy = state.formation.enemies[j];
      if (!enemy.alive) continue;
      var target = {
        x: enemy.x + state.formation.offsetX,
        y: enemy.y + state.formation.offsetY,
        width: enemy.width,
        height: enemy.height
      };
      if (deps.geometry.overlaps(target, ship)) {
        loseLife(state, config);
        return;
      }
    }
    if (state.boss && state.boss.alive && deps.geometry.overlaps(state.boss, ship)) {
      loseLife(state, config);
    }
  }

  function checkWaveProgress(state, deps, config) {
    if (state.boss) {
      if (state.boss.alive) return;
      state.wave += 1;
      startWave(state, deps, config);
      state.bullets.length = 0;
      return;
    }

    var limits = deps.formation.bounds(state.formation);
    if (limits.lowest >= config.fieldHeight - 90) {
      loseLife(state, config);
      return;
    }
    var remaining = 0;
    for (var i = 0; i < state.formation.enemies.length; i += 1) {
      if (state.formation.enemies[i].alive) remaining += 1;
    }
    if (remaining === 0) {
      state.wave += 1;
      startWave(state, deps, config);
      state.bullets.length = 0;
    }
  }

  function step(state, input, dt, config) {
    if (state.phase !== 'playing') return state;
    var deps = dependencies();
    state.elapsedTime += dt;
    deps.powerups.updateEffects(state, dt);
    if (state.invulnerabilityLeft > 0) {
      state.invulnerabilityLeft = Math.max(0, state.invulnerabilityLeft - dt);
    }
    deps.ship.moveShip(state.ship, input, dt, config);
    if (state.boss) {
      deps.boss.stepBoss(state.boss, dt, config);
    } else {
      deps.formation.stepFormation(state.formation, dt, config);
    }
    if (input.fireRequested) {
      fire(state, config);
      input.fireRequested = false;
    }
    for (var i = 0; i < state.bullets.length; i += 1) {
      deps.bullet.advanceBullet(state.bullets[i], dt, config);
    }
    deps.powerups.advancePowerUps(state, dt, config);
    deps.combat.resolvePlayerShots(state, config);
    spawnEnemyShot(state, deps, config);
    checkPlayerDamage(state, deps, config);
    if (state.phase === 'playing') {
      deps.combat.finalizeBossDefeat(state, config);
    }
    if (state.phase === 'playing') {
      checkWaveProgress(state, deps, config);
    }
    compactBullets(state.bullets);
    return state;
  }

  return {
    start: start,
    restart: restart,
    fire: fire,
    updateBest: updateBest,
    loseLife: loseLife,
    step: step
  };
});
