# Gameplay Contract: Evolución de nave y patrones de disparo

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](../spec.md)

## 1. Interfaz de Creación de Nave (`src/entities/ship.js`)

### `createShip(config)`
- **Parámetros**:
  - `config`: Objeto `GameConfig` con dimensiones y velocidad.
- **Retorno**:
  - Objeto `Ship` con:
    - `x: config.fieldWidth / 2`
    - `y: config.fieldHeight - 48`
    - `width: 38`
    - `height: 22`
    - `speed: config.shipSpeed` ($420$)
    - `level: 1` *(nuevo campo canónico)*

---

## 2. Interfaz de Disparo (`src/core/game.js`)

### `fire(state, config)`
- **Condiciones previas**:
  - Debe cumplirse `countActivePlayerBullets(state.bullets) === 0` (regla de una única salva activa).
  - `state.phase` no debe ser `'gameover'` ni `'paused'`.
- **Comportamiento por nivel (`state.ship.level`)**:
  - **Nivel 1**:
    - Crea $1$ proyectil en `y = state.ship.y - state.ship.height / 2 - 8`:
      - `createBullet(state.ship.x, y, -config.bulletSpeed, 'player')`
  - **Nivel 2**:
    - Crea $2$ proyectiles paralelos en el mismo `y`:
      - `createBullet(state.ship.x - config.evolutionSpreadLevel2, y, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x + config.evolutionSpreadLevel2, y, -config.bulletSpeed, 'player')`
  - **Nivel 3**:
    - Crea $3$ proyectiles simultáneos: el central en `y` y los laterales en `lateralY = state.ship.y - state.ship.height / 2 - 4`:
      - `createBullet(state.ship.x, y, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x - config.evolutionSpreadLevel3, lateralY, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x + config.evolutionSpreadLevel3, lateralY, -config.bulletSpeed, 'player')`
- **Retorno**: Arreglo de entidades `Bullet` añadidas al estado (longitud 0, 1, 2 o 3).

---

## 3. Interfaz de Aplicación de Power-Ups (`src/core/powerups.js`)

### `applyPowerUp(state, powerUp, config)`
- **Parámetros**:
  - `state`: Objeto de estado mutable del juego.
  - `powerUp`: Objeto `PowerUp` con `type` $\in \{\text{'evolution'}, \text{'shield'}, \text{'life'}\}$.
  - `config`: Configuración de juego.
- **Efectos**:
  - `powerUp.type === 'evolution'`:
    - Si `state.ship.level < config.evolutionMaxLevel`:
      - `state.ship.level += 1`
    - Si `state.ship.level === config.evolutionMaxLevel`:
      - `state.score += config.evolutionBonus`
      - Si `state.score > state.best`: `state.best = state.score`
  - `powerUp.type === 'shield'`: `state.effects.shield = config.shieldDuration`
  - `powerUp.type === 'life'`: Incrementa `state.lives` en 1 si `state.lives < config.maxLives`, o bonifica con `config.extraLifeBonus` si está al tope.
  - En todos los casos, `powerUp.active = false`.
- **Retorno**: El string `powerUp.type`.

---

## 4. Interfaz de Daño y Pérdida de Vida (`src/core/game.js`)

### `loseLife(state, config)`
- **Comportamiento**:
  - Si `state.effects.shield > 0`: absorbe impacto, no reduce vidas y no altera `state.ship.level`.
  - Si `state.invulnerabilityLeft > 0`: ignora impacto, no altera `state.ship.level`.
  - En caso de impacto destructivo real:
    - Reduce vidas: `state.lives -= 1`.
    - **Reinicio de evolución**: `state.ship.level = 1`.
    - Activa invulnerabilidad: `state.invulnerabilityLeft = config.invulnerabilityTime`.
    - Si `state.lives > 0`: limpia proyectiles (`state.bullets = []`).
    - Si `state.lives <= 0`: `state.lives = 0`, `state.phase = 'gameover'` y actualiza `state.best`.
