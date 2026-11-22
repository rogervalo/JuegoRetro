'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { config } = require('../../src/core/config.js');
const game = require('../../src/core/game.js');
const gameState = require('../../src/state/game-state.js');
const formation = require('../../src/entities/formation.js');
const bossEntity = require('../../src/entities/boss.js');
const bulletFactory = require('../../src/entities/bullet.js');

function playing() {
  const state = gameState.createGameState(config, 0);
  game.start(state, config, 0);
  return state;
}

function controls() {
  return { left: false, right: false, fireRequested: false };
}

function bossWave(state, health) {
  state.wave = 3;
  state.formation = formation.createEmptyFormation(3, config);
  state.boss = bossEntity.createBoss(3, config);
  if (typeof health === 'number') state.boss.health = health;
  return state.boss;
}

test('un disparo del jugador elimina un invasor y suma puntos', () => {
  const state = playing();
  const enemy = state.formation.enemies[0];
  state.bullets.length = 0;
  state.bullets.push(
    bulletFactory.createBullet('player', enemy.x, enemy.y + state.formation.offsetY, config)
  );
  const previousScore = state.score;

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(enemy.alive, false);
  assert.equal(state.score, previousScore + enemy.points);
  assert.equal(state.bullets.length, 0);
});

test('solo puede existir una salva activa del jugador', () => {
  const state = playing();
  const shots = game.fire(state, config);
  assert.equal(shots.length, 1);
  assert.equal(game.fire(state, config).length, 0);
  assert.equal(state.bullets.length, 1);
});

test('el disparo se libera al salir del campo', () => {
  const state = playing();
  const shots = game.fire(state, config);
  const shot = shots[0];
  shot.y = -30;
  shot.velocityY = -config.bulletSpeed;
  game.step(state, controls(), config.fixedStep, config);
  assert.equal(shot.active, false);
  assert.equal(game.fire(state, config).length, 1);
});

test('el nivel 2 crea dos proyectiles y no supera la salva', () => {
  const state = playing();
  state.ship.level = 2;
  const shots = game.fire(state, config);
  assert.equal(shots.length, 2);
  assert.equal(game.fire(state, config).length, 0);
  assert.equal(state.bullets.length, 2);
});

test('el nivel 3 crea tres proyectiles y no supera la salva', () => {
  const state = playing();
  state.ship.level = 3;
  const shots = game.fire(state, config);
  assert.equal(shots.length, 3);
  assert.equal(game.fire(state, config).length, 0);
  assert.equal(state.bullets.length, 3);
});

test('un disparo del jugador reduce la vida del jefe', () => {
  const state = playing();
  const boss = bossWave(state);
  state.bullets.push(
    bulletFactory.createBullet('player', boss.x, boss.y, config)
  );
  const health = boss.health;

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(boss.health, health - 1);
  assert.equal(boss.alive, true);
});

test('derrotar al jefe otorga puntos, deja un power-up y avanza de oleada', () => {
  const state = playing();
  const boss = bossWave(state, 1);
  state.bullets.push(
    bulletFactory.createBullet('player', boss.x, boss.y, config)
  );
  const points = boss.points;

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(boss.alive, false);
  assert.equal(boss.rewarded, true);
  assert.equal(state.score, points);
  assert.equal(state.wave, 4);
  assert.equal(state.boss, null);
  assert.equal(state.formation.enemies.length > 0, true);
  assert.equal(state.powerUps.length, 1);
});

test('si la ultima vida cae con el jefe, no hay recompensa', () => {
  const state = playing();
  const boss = bossWave(state, 1);
  state.lives = 1;
  state.invulnerabilityLeft = 0;
  state.bullets.push(
    bulletFactory.createBullet('player', boss.x, boss.y, config)
  );
  state.bullets.push(
    bulletFactory.createBullet('enemy', state.ship.x, state.ship.y, config)
  );

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(state.phase, 'gameover');
  assert.equal(boss.alive, false);
  assert.equal(boss.rewarded, false);
  assert.equal(state.score, 0);
  assert.equal(state.powerUps.length, 0);
});
