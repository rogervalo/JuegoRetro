(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.sprites = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function makeCanvas(width, height) {
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(width, height);
    }
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function glowRect(ctx, color, x, y, width, height, glow) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.fillRect(x, y, width, height);
    ctx.restore();
  }

  function createShipSprite(theme) {
    var canvas = makeCanvas(56, 40);
    var ctx = canvas.getContext('2d');
    glowRect(ctx, theme.ship, 18, 10, 20, 18, theme.glow);
    glowRect(ctx, theme.cyan, 8, 24, 40, 8, theme.glow * 0.6);
    glowRect(ctx, theme.lime, 24, 4, 8, 10, theme.glow * 0.7);
    return canvas;
  }

  function createInvaderSprite(theme, kind) {
    var canvas = makeCanvas(52, 40);
    var ctx = canvas.getContext('2d');
    var color = theme.invaders[kind];
    glowRect(ctx, color, 10, 10, 32, 14, theme.glow);
    glowRect(ctx, theme.background, 15, 14, 6, 6, 0);
    glowRect(ctx, theme.background, 31, 14, 6, 6, 0);
    if (kind === 0) {
      glowRect(ctx, color, 6, 4, 8, 6, theme.glow * 0.6);
      glowRect(ctx, color, 38, 4, 8, 6, theme.glow * 0.6);
    } else if (kind === 1) {
      glowRect(ctx, color, 14, 26, 6, 8, theme.glow * 0.6);
      glowRect(ctx, color, 32, 26, 6, 8, theme.glow * 0.6);
    } else {
      glowRect(ctx, color, 22, 26, 8, 8, theme.glow * 0.6);
    }
    return canvas;
  }

  function createBulletSprite(theme, color, height) {
    var canvas = makeCanvas(10, height + 12);
    var ctx = canvas.getContext('2d');
    glowRect(ctx, color, 4, 6, 3, height, theme.glow);
    return canvas;
  }

  function createPowerUpSprite(theme, type) {
    var canvas = makeCanvas(36, 36);
    var ctx = canvas.getContext('2d');
    var color = theme.powerUps[type];
    if (type === 'evolution') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = theme.glow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, 22);
      ctx.lineTo(18, 10);
      ctx.lineTo(28, 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 31);
      ctx.lineTo(18, 19);
      ctx.lineTo(28, 31);
      ctx.stroke();
      ctx.restore();
    } else if (type === 'shield') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = theme.glow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(18, 18, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(18, 18, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      glowRect(ctx, color, 15, 7, 6, 22, theme.glow);
      glowRect(ctx, color, 7, 15, 22, 6, theme.glow);
    }
    return canvas;
  }

  function createBossSprite(theme) {
    var canvas = makeCanvas(220, 120);
    var ctx = canvas.getContext('2d');
    glowRect(ctx, theme.boss, 20, 30, 180, 52, theme.glow);
    glowRect(ctx, theme.boss, 0, 44, 28, 24, theme.glow * 0.7);
    glowRect(ctx, theme.boss, 192, 44, 28, 24, theme.glow * 0.7);
    glowRect(ctx, theme.bossCore, 88, 40, 44, 32, theme.glow);
    glowRect(ctx, theme.background, 96, 48, 28, 12, 0);
    glowRect(ctx, theme.lime, 58, 54, 18, 10, theme.glow * 0.6);
    glowRect(ctx, theme.lime, 144, 54, 18, 10, theme.glow * 0.6);
    glowRect(ctx, theme.bossCore, 76, 88, 68, 8, theme.glow * 0.6);
    return canvas;
  }

  function createScanlines(config, theme) {
    var canvas = makeCanvas(config.fieldWidth, config.fieldHeight);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = theme.scanline;
    for (var y = 0; y < config.fieldHeight; y += 4) {
      ctx.fillRect(0, y, config.fieldWidth, 1);
    }
    return canvas;
  }

  function getShipCrop(level, config) {
    var crops = config.evolutionCrops;
    var index = Math.max(1, Math.min(crops.length, level || 1)) - 1;
    return crops[index];
  }

  var BEAM_MASKS = [
    [],
    [
      { x: 169, y: 0, w: 82, h: 54 },
      { x: 392, y: 0, w: 84, h: 54 }
    ],
    [
      { x: 179, y: 0, w: 68, h: 290 },
      { x: 505, y: 0, w: 68, h: 290 }
    ]
  ];

  function createShipFrames(image, config) {
    var frames = [];
    for (var i = 0; i < config.evolutionCrops.length; i += 1) {
      var crop = config.evolutionCrops[i];
      var canvas = makeCanvas(crop.w, crop.h);
      var ctx = canvas.getContext('2d');
      ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      var masks = BEAM_MASKS[i] || [];
      if (masks.length > 0) {
        ctx.globalCompositeOperation = 'destination-out';
        for (var j = 0; j < masks.length; j += 1) {
          var mask = masks[j];
          ctx.fillRect(mask.x, mask.y, mask.w, mask.h);
        }
      }
      frames.push(canvas);
    }
    return frames;
  }

  function createSpriteCache(config, theme, shipImage) {
    var shipFrames = null;

    function getShipFrame(level) {
      if (!shipImage || !shipImage.complete || !shipImage.naturalWidth) return null;
      if (!shipFrames) shipFrames = createShipFrames(shipImage, config);
      var index = Math.max(1, Math.min(shipFrames.length, level || 1)) - 1;
      return shipFrames[index];
    }

    return {
      ship: createShipSprite(theme),
      shipImage: shipImage || null,
      getShipCrop: getShipCrop,
      getShipFrame: getShipFrame,
      invaders: [
        createInvaderSprite(theme, 0),
        createInvaderSprite(theme, 1),
        createInvaderSprite(theme, 2)
      ],
      bullets: {
        player: createBulletSprite(theme, theme.bulletPlayer, 14),
        enemy: createBulletSprite(theme, theme.bulletEnemy, 12)
      },
      powerUps: {
        evolution: createPowerUpSprite(theme, 'evolution'),
        shield: createPowerUpSprite(theme, 'shield'),
        life: createPowerUpSprite(theme, 'life')
      },
      boss: createBossSprite(theme),
      scanlines: createScanlines(config, theme)
    };
  }

  return { createSpriteCache: createSpriteCache };
});
