(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.renderer = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function lerp(from, to, alpha) {
    return from + (to - from) * alpha;
  }

  function previous(value, key, currentKey) {
    return typeof value[key] === 'number' ? value[key] : value[currentKey];
  }

  function pad(value, size) {
    var text = String(value);
    while (text.length < size) text = '0' + text;
    return text;
  }

  function createRenderer(canvas, config, theme, sprites) {
    var ctx = canvas.getContext('2d');
    canvas.width = config.fieldWidth;
    canvas.height = config.fieldHeight;

    function drawBackground() {
      ctx.fillStyle = theme.background;
      ctx.fillRect(0, 0, config.fieldWidth, config.fieldHeight);
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var x = 60; x < config.fieldWidth; x += 60) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, config.fieldHeight);
      }
      for (var y = 60; y < config.fieldHeight; y += 60) {
        ctx.moveTo(0, y);
        ctx.lineTo(config.fieldWidth, y);
      }
      ctx.stroke();
    }

    function drawSprite(sprite, x, y) {
      ctx.drawImage(
        sprite,
        Math.round(x - sprite.width / 2),
        Math.round(y - sprite.height / 2)
      );
    }

    function drawFormation(state, alpha) {
      var enemies = state.formation.enemies;
      var offsetX = lerp(
        previous(state.formation, 'prevOffsetX', 'offsetX'),
        state.formation.offsetX,
        alpha
      );
      var offsetY = lerp(
        previous(state.formation, 'prevOffsetY', 'offsetY'),
        state.formation.offsetY,
        alpha
      );
      for (var i = 0; i < enemies.length; i += 1) {
        var enemy = enemies[i];
        if (enemy.alive) {
          drawSprite(sprites.invaders[enemy.kind], enemy.x + offsetX, enemy.y + offsetY);
        }
      }
    }

    function drawPowerUps(state, alpha) {
      for (var i = 0; i < state.powerUps.length; i += 1) {
        var powerUp = state.powerUps[i];
        if (!powerUp.active) continue;
        var sprite = sprites.powerUps[powerUp.type];
        if (!sprite) continue;
        var px = lerp(previous(powerUp, 'prevX', 'x'), powerUp.x, alpha);
        var py = lerp(previous(powerUp, 'prevY', 'y'), powerUp.y, alpha);
        drawSprite(sprite, px, py);
      }
    }

    function drawBoss(state, alpha) {
      if (!state.boss || !state.boss.alive) return;
      var bx = lerp(previous(state.boss, 'prevX', 'x'), state.boss.x, alpha);
      drawSprite(sprites.boss, bx, state.boss.y);
    }

    function drawShieldAura(state, shipX) {
      if (state.effects.shield <= 0) return;
      var pulse = 0.5 + 0.5 * Math.sin(state.elapsedTime * 8);
      ctx.save();
      ctx.globalAlpha = 0.35 + pulse * 0.35;
      ctx.strokeStyle = theme.shield;
      ctx.shadowColor = theme.shield;
      ctx.shadowBlur = theme.glow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        shipX,
        state.ship.y,
        state.ship.width * 0.95,
        state.ship.height * 1.25,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }

    function drawShipImage(state, shipX) {
      if (typeof sprites.getShipFrame !== 'function') return false;
      var frame = sprites.getShipFrame(state.ship.level);
      if (!frame) return false;
      var scale = Math.min(56 / frame.width, 40 / frame.height);
      var width = frame.width * scale;
      var height = frame.height * scale;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(
        frame,
        Math.round(shipX - width / 2),
        Math.round(state.ship.y - height / 2),
        Math.round(width),
        Math.round(height)
      );
      ctx.restore();
      return true;
    }

    function drawShip(state, alpha) {
      var shipX = lerp(previous(state.ship, 'prevX', 'x'), state.ship.x, alpha);
      drawShieldAura(state, shipX);
      var blinking = state.invulnerabilityLeft > 0 &&
        Math.floor(state.invulnerabilityLeft * 12) % 2 === 0;
      if (!blinking) {
        if (!drawShipImage(state, shipX)) drawSprite(sprites.ship, shipX, state.ship.y);
      }
    }

    function drawEntities(state, alpha) {
      drawFormation(state, alpha);
      drawBoss(state, alpha);
      drawPowerUps(state, alpha);

      for (var i = 0; i < state.bullets.length; i += 1) {
        var bullet = state.bullets[i];
        var sprite = bullet.owner === 'player' ? sprites.bullets.player : sprites.bullets.enemy;
        var bx = lerp(previous(bullet, 'prevX', 'x'), bullet.x, alpha);
        var by = lerp(previous(bullet, 'prevY', 'y'), bullet.y, alpha);
        drawSprite(sprite, bx, by);
      }

      drawShip(state, alpha);
    }

    function drawEffects(state) {
      if (state.effects.shield <= 0) return;
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.cyan;
      ctx.shadowColor = theme.cyan;
      ctx.fillText('ESCUDO ' + state.effects.shield.toFixed(1) + 's', 20, 62);
    }

    function drawBossBar(state) {
      var boss = state.boss;
      if (!boss) return;
      var width = 420;
      var x = (config.fieldWidth - width) / 2;
      var y = 56;
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.magenta;
      ctx.shadowColor = theme.magenta;
      ctx.fillText('JEFE', config.fieldWidth / 2, 34);
      ctx.shadowBlur = 0;
      ctx.fillStyle = theme.healthBack;
      ctx.fillRect(x, y, width, 12);
      var ratio = boss.maxHealth > 0 ? boss.health / boss.maxHealth : 0;
      ctx.fillStyle = theme.health;
      ctx.shadowColor = theme.health;
      ctx.shadowBlur = 8;
      ctx.fillRect(x, y, width * ratio, 12);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = theme.cyan;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, width, 12);
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.text;
      ctx.fillText(boss.health + ' / ' + boss.maxHealth, x + width + 10, y - 1);
    }

    function drawHud(state) {
      ctx.save();
      ctx.font = theme.font;
      ctx.textBaseline = 'top';
      ctx.shadowBlur = 8;
      ctx.shadowColor = theme.cyan;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.fillText('PUNTOS ' + pad(state.score, 6), 20, 14);
      ctx.fillText('VIDAS ' + state.lives, 20, 38);
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.magenta;
      ctx.fillText('OLEADA ' + state.wave, config.fieldWidth / 2, 14);
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.lime;
      ctx.shadowColor = theme.lime;
      ctx.fillText('RECORD ' + pad(state.best, 6), config.fieldWidth - 20, 14);
      drawEffects(state);
      drawBossBar(state);
      ctx.restore();
    }

    function render(state, alpha) {
      drawBackground();
      if (state.phase !== 'start') {
        drawEntities(state, alpha);
        drawHud(state);
      }
      ctx.globalAlpha = 0.5;
      ctx.drawImage(sprites.scanlines, 0, 0);
      ctx.globalAlpha = 1;
    }

    return { render: render, ctx: ctx };
  }

  return { createRenderer: createRenderer };
});
