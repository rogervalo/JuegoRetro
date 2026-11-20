(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.boss = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function isBossWave(wave, config) {
    return wave % config.bossEvery === 0;
  }

  function encounterFor(wave, config) {
    return Math.max(1, Math.floor(wave / config.bossEvery));
  }

  function createBoss(wave, config) {
    var encounter = encounterFor(wave, config);
    var maxHealth = config.bossBaseHealth + config.bossHealthGrowth * (encounter - 1);
    var points = config.bossBasePoints + config.bossPointsGrowth * (encounter - 1);
    var speed = Math.min(
      config.bossSpeedMax,
      config.bossSpeed + config.bossSpeedGrowth * (encounter - 1)
    );
    var fireInterval = Math.max(
      config.bossFireIntervalMin,
      config.bossFireInterval - config.bossFireIntervalStep * (encounter - 1)
    );
    return {
      wave: wave,
      encounter: encounter,
      x: config.fieldWidth / 2,
      y: config.bossTop,
      prevX: config.fieldWidth / 2,
      width: config.bossWidth,
      height: config.bossHeight,
      health: maxHealth,
      maxHealth: maxHealth,
      alive: true,
      rewarded: false,
      points: points,
      speed: speed,
      direction: 1,
      fireInterval: fireInterval,
      fireCooldown: fireInterval
    };
  }

  function stepBoss(boss, dt, config) {
    var margin = boss.width / 2 + 30;
    boss.x += boss.direction * boss.speed * dt;
    if (boss.x > config.fieldWidth - margin) {
      boss.x = config.fieldWidth - margin;
      boss.direction = -1;
    } else if (boss.x < margin) {
      boss.x = margin;
      boss.direction = 1;
    }
    boss.fireCooldown = Math.max(0, boss.fireCooldown - dt);
    return boss;
  }

  function consumeBossFire(boss, config) {
    if (boss.fireCooldown > 0) return false;
    boss.fireCooldown = boss.fireInterval;
    return true;
  }

  return {
    isBossWave: isBossWave,
    encounterFor: encounterFor,
    createBoss: createBoss,
    stepBoss: stepBoss,
    consumeBossFire: consumeBossFire
  };
});
