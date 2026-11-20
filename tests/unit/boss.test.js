'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { config } = require('../../src/core/config.js');
const game = require('../../src/core/game.js');
const gameState = require('../../src/state/game-state.js');
const formation = require('../../src/entities/formation.js');
const bossEntity = require('../../src/entities/boss.js');

function controls() {
  return { left: false, right: false, fireRequested: false };
}

function playing() {
  const state = gameState.createGameState(config, 0);
  game.start(state, config, 0);
  return state;
}

function bossWave(state, health) {
  state.wave = 3;
  state.formation = formation.createEmptyFormation(3, config);
  state.boss = bossEntity.createBoss(3, config);
  if (typeof health === 'number') state.boss.health = health;
  return state.boss;
}

test('cada tercera oleada se considera oleada de jefe', () => {
  assert.equal(bossEntity.isBossWave(1, config), false);
  assert.equal(bossEntity.isBossWave(2, config), false);
  assert.equal(bossEntity.isBossWave(3, config), true);
  assert.equal(bossEntity.isBossWave(6, config), true);
});

test('la vida, puntos, velocidad y cadencia escalan con cada jefe', () => {
  const first = bossEntity.createBoss(3, config);
  const second = bossEntity.createBoss(6, config);
  const third = bossEntity.createBoss(9, config);

  assert.equal(first.health, config.bossBaseHealth);
  assert.equal(second.health, config.bossBaseHealth + config.bossHealthGrowth);
  assert.equal(third.health, config.bossBaseHealth + config.bossHealthGrowth * 2);
  assert.equal(first.points, config.bossBasePoints);
  assert.equal(second.points, config.bossBasePoints + config.bossPointsGrowth);
  assert.ok(second.speed > first.speed);
  assert.ok(third.speed > second.speed);
  assert.ok(second.fireInterval < first.fireInterval);
  assert.ok(third.fireInterval < second.fireInterval);
});

test('el jefe rebota en los margenes y no desciende', () => {
  const boss = bossEntity.createBoss(3, config);
  boss.x = config.fieldWidth - boss.width / 2 - 1;
  boss.direction = 1;
  bossEntity.stepBoss(boss, 1, config);
  assert.equal(boss.direction, -1);
  assert.equal(boss.y, config.bossTop);
  assert.ok(boss.x <= config.fieldWidth - boss.width / 2 - 30);
});

test('el jefe respeta la cadencia de disparo', () => {
  const boss = bossEntity.createBoss(3, config);
  assert.equal(bossEntity.consumeBossFire(boss, config), false);
  boss.fireCooldown = 0;
  assert.equal(bossEntity.consumeBossFire(boss, config), true);
  assert.equal(boss.fireCooldown, boss.fireInterval);
  assert.equal(bossEntity.consumeBossFire(boss, config), false);
});

test('el jefe dispara cuando su cadencia llega a cero', () => {
  const state = playing();
  const boss = bossWave(state);
  boss.fireCooldown = 0;

  game.step(state, controls(), config.fixedStep, config);

  assert.equal(state.bullets.length, 1);
  assert.equal(state.bullets[0].owner, 'enemy');
  assert.equal(state.bullets[0].x, boss.x);
});
