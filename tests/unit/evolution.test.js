'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { config } = require('../../src/core/config.js');
const game = require('../../src/core/game.js');
const gameState = require('../../src/state/game-state.js');
const powerups = require('../../src/core/powerups.js');
const bulletFactory = require('../../src/entities/bullet.js');

function playing() {
  const state = gameState.createGameState(config, 0);
  game.start(state, config, 0);
  return state;
}

function controls() {
  return { left: false, right: false, fireRequested: false };
}

test('la partida nueva inicia en nivel 1 con un disparo central', () => {
  const state = playing();
  assert.equal(state.ship.level, 1);

  const shots = game.fire(state, config);
  assert.equal(shots.length, 1);
  assert.equal(shots[0].x, state.ship.x);
  assert.equal(game.fire(state, config).length, 0);
});

test('el nivel 2 dispara dos proyectiles paralelos y respeta la salva', () => {
  const state = playing();
  state.ship.level = 2;

  const shots = game.fire(state, config);
  assert.equal(shots.length, 2);
  assert.equal(shots[0].x, state.ship.x - config.evolutionSpreadLevel2);
  assert.equal(shots[1].x, state.ship.x + config.evolutionSpreadLevel2);
  assert.equal(game.fire(state, config).length, 0);
  assert.equal(state.bullets.length, 2);
});

test('el nivel 3 dispara tres proyectiles y respeta la salva', () => {
  const state = playing();
  state.ship.level = 3;

  const shots = game.fire(state, config);
  assert.equal(shots.length, 3);
  assert.equal(shots[0].x, state.ship.x);
  assert.equal(shots[1].x, state.ship.x - config.evolutionSpreadLevel3);
  assert.equal(shots[2].x, state.ship.x + config.evolutionSpreadLevel3);
  assert.equal(game.fire(state, config).length, 0);
  assert.equal(state.bullets.length, 3);
});

test('recoger evolucion avanza un nivel y en nivel 3 bonifica sin superar el tope', () => {
  const state = playing();
  state.score = 0;
  state.best = 0;

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.advancePowerUps(state, 0, config);
  assert.equal(state.ship.level, 2);

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.advancePowerUps(state, 0, config);
  assert.equal(state.ship.level, 3);

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.advancePowerUps(state, 0, config);
  assert.equal(state.ship.level, config.evolutionMaxLevel);
  assert.equal(state.score, config.evolutionBonus);
  assert.equal(state.best, config.evolutionBonus);
});

test('varios items en el mismo paso avanzan como maximo un nivel cada uno', () => {
  const state = playing();
  state.score = 0;
  state.best = 0;

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.advancePowerUps(state, 0, config);
  assert.equal(state.ship.level, 3);
  assert.equal(state.powerUps.length, 0);

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  powerups.advancePowerUps(state, 0, config);
  assert.equal(state.ship.level, 3);
  assert.equal(state.score, config.evolutionBonus);
});

test('el nivel de evolucion se conserva al cambiar de oleada', () => {
  const state = playing();
  state.ship.level = 3;
  state.formation.enemies.forEach((enemy) => {
    enemy.alive = false;
  });

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(state.wave, 2);
  assert.equal(state.ship.level, 3);
});

test('el nivel de evolucion se conserva durante 10 oleadas consecutivas', () => {
  const state = playing();
  state.ship.level = 3;

  for (let i = 0; i < 10; i += 1) {
    state.invulnerabilityLeft = 1;
    if (state.boss) {
      state.boss.alive = false;
    } else {
      state.formation.enemies.forEach((enemy) => {
        enemy.alive = false;
      });
    }
    game.step(state, controls(), config.fixedStep, config);
  }

  assert.equal(state.wave, 11);
  assert.equal(state.ship.level, 3);
});

test('perder una vida reinicia la evolucion al nivel 1', () => {
  const state = playing();
  state.ship.level = 3;

  assert.equal(game.loseLife(state, config), true);
  assert.equal(state.ship.level, 1);
});

test('el escudo y la invulnerabilidad conservan el nivel de evolucion', () => {
  const state = playing();
  state.ship.level = 3;
  state.effects.shield = config.shieldDuration;
  assert.equal(game.loseLife(state, config), false);
  assert.equal(state.ship.level, 3);

  state.effects.shield = 0;
  state.invulnerabilityLeft = 1;
  assert.equal(game.loseLife(state, config), false);
  assert.equal(state.ship.level, 3);
});

test('la perdida de vida prevalece sobre la recogida en el mismo paso', () => {
  const state = playing();
  state.ship.level = 1;
  state.invulnerabilityLeft = 0;
  state.effects.shield = 0;

  powerups.dropPowerUp(state, state.ship.x, state.ship.y, config, 'evolution');
  state.bullets.push(
    bulletFactory.createBullet('enemy', state.ship.x, state.ship.y, config)
  );

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(state.ship.level, 1);
});
