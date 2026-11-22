# Gameplay Contract: Evolución de nave y patrones de disparo

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](../spec.md)

## 1. Interfaz de Creación de Nave (`src/entities/ship.js`)

### `createShip(config)`
- **Parámetros**:
  - `config`: Objeto `GameConfig` con dimensiones y velocidad.
- **Retorno**:
  - Objeto `Ship` con:
    - `x: config.canvasWidth / 2`
    - `y: config.canvasHeight - 52`
    - `width: config.shipWidth`
    - `height: config.shipHeight`
    - `speed: config.shipSpeed`
    - `level: 1` *(nuevo campo canónico)*

---

## 2. Interfaz de Disparo (`src/core/game.js`)

### `fire(state)`
- **Condiciones previas**:
  - Debe cumplirse `countActivePlayerBullets(state.bullets) === 0` (regla de una única salva activa).
  - El estado no debe estar en `gameover` ni en pausa.
- **Comportamiento por nivel (`state.ship.level`)**:
  - **Nivel 1**:
    - Crea $1$ proyectil:
      - `createBullet(state.ship.x, state.ship.y - 12, -config.bulletSpeed, 'player')`
  - **Nivel 2**:
    - Crea $2$ proyectiles paralelos:
      - `createBullet(state.ship.x - config.evolutionSpreadLevel2, state.ship.y - 12, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x + config.evolutionSpreadLevel2, state.ship.y - 12, -config.bulletSpeed, 'player')`
  - **Nivel 3**:
    - Crea $3$ proyectiles simultáneos:
      - `createBullet(state.ship.x, state.ship.y - 12, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x - config.evolutionSpreadLevel3, state.ship.y - 8, -config.bulletSpeed, 'player')`
      - `createBullet(state.ship.x + config.evolutionSpreadLevel3, state.ship.y - 8, -config.bulletSpeed, 'player')`
- **Retorno**: Arreglo de entidades `Bullet` añadidas al estado (longitud 0, 1, 2 o 3).

---

## 3. Interfaz de Aplicación de Power-Ups (`src/core/powerups.js`)

### `applyPowerUp(state, type, config)`
- **Parámetros**:
  - `state`: Objeto de estado mutable del juego.
  - `type`: Cadena `string` $\in \{\text{'evolution'}, \text{'shield'}, \text{'life'}\}$.
  - `config`: Configuración de juego.
- **Efectos**:
  - `'evolution'`:
    - Si `state.ship.level < config.evolutionMaxLevel`:
      - `state.ship.level += 1`
    - Si `state.ship.level === config.evolutionMaxLevel`:
      - `state.score += config.evolutionBonus`
      - Si `state.score > state.best`: `state.best = state.score`
  - `'shield'`: `state.effects.shield = config.shieldDuration`
  - `'life'`: Incrementa `state.lives` en 1 si `state.lives < config.maxLives`, o bonifica con `config.lifeBonus` si está al tope.
- **Retorno**: Objeto descriptivo del resultado del consumo `{ type, applied: true, bonus: boolean }`.

---

## 4. Interfaz de Daño y Pérdida de Vida (`src/core/game.js`)

### `loseLife(state)`
- **Comportamiento**:
  - Si `state.effects.shield > 0`: absorbe impacto, no reduce vidas y no altera `state.ship.level`.
  - Si `state.invulnerabilityLeft > 0`: ignora impacto, no altera `state.ship.level`.
  - En caso de impacto destructivo real:
    - Reduce vidas: `state.lives -= 1`.
    - **Reinicio de evolución**: `state.ship.level = 1`.
    - Limpia proyectiles: `state.bullets = []`.
    - Activa invulnerabilidad: `state.invulnerabilityLeft = config.invulnerabilityTime`.
    - Si `state.lives <= 0`: `state.gameover = true`.
