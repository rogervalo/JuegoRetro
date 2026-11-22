# Data Model: Evolución de nave por niveles (3 Niveles)

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

## 1. Entidades del Sistema

### `Ship` (`src/entities/ship.js`)
Entidad que representa la nave del jugador.

| Campo | Tipo / Restricción | Valor Inicial | Descripción canónica |
|:---|:---|:---:|:---|
| `x` | `number` ($19 \le x \le 941$) | $480$ | Posición horizontal del centro de la nave. |
| `y` | `number` ($0 \le y \le 600$) | $548$ | Posición vertical del centro de la nave. |
| `width` | `number` ($w = 38$) | $38$ | Ancho de la caja de colisión (invariable por nivel). |
| `height` | `number` ($h = 24$) | $24$ | Alto de la caja de colisión (invariable por nivel). |
| `speed` | `number` ($v = 360$) | $360$ | Velocidad horizontal en px/s (invariable por nivel). |
| `level` | `integer` ($\in \{1, 2, 3\}$) | $1$ | **Nivel de evolución actual de la nave**. Determina el sprite visible y el patrón de disparo. |

*Nota*: La invulnerabilidad no es un campo de `Ship`; se almacena en `GameState.invulnerabilityLeft` (`src/state/game-state.js`) y se reinicia con `config.invulnerabilityTime`.

**Reglas de validación para `Ship.level`**:
- Solo puede tomar valores enteros en el rango cerrado $[1, 3]$.
- Comienza siempre en $1$ al instanciar la nave (`createShip(config)`).
- Se restablece a $1$ en `loseLife(state)`.

---

### `PowerUp` (`src/entities/powerup.js`)
Entidad coleccionable que cae verticalmente al destruir enemigos.

| Campo | Tipo / Restricción | Valor Inicial | Descripción canónica |
|:---|:---|:---:|:---|
| `x` | `number` | Coordenada $x$ del enemigo | Posición horizontal de caída. |
| `y` | `number` | Coordenada $y$ del enemigo | Posición vertical de caída. |
| `width` | `number` ($w = 16$) | $16$ | Ancho de la caja de colisión. |
| `height` | `number` ($h = 16$) | $16$ | Alto de la caja de colisión. |
| `vy` | `number` ($vy = 120$) | $120$ | Velocidad vertical descendente en px/s. |
| `type` | `string enum` $\in \{\text{'evolution'}, \text{'shield'}, \text{'life'}\}$ | Aleatorio ponderado | **Tipo de coleccionable**. Reemplaza de forma permanente al antiguo tipo `'double'`. |
| `active` | `boolean` | `true` | Estado activo; pasa a `false` al recogerse o al cruzar el límite inferior ($y > 600$). |

---

### `ActiveEffects` (`src/state/game-state.js`)
Temporizadores de efectos activos sobre la nave del jugador.

| Campo | Tipo / Restricción | Valor Inicial | Descripción canónica |
|:---|:---|:---:|:---|
| `shield` | `number` ($\ge 0$) | $0$ | Duración restante del escudo protector. |

*Nota sobre cambios*: Se retira definitivamente el campo `doubleShot` de `ActiveEffects`, ya que el patrón de disparo múltiple ahora es una propiedad permanente dependiente de `Ship.level`.

---

### `GameConfig` (`src/core/config.js`)
Constantes de balance y configuración de la funcionalidad de evolución.

| Campo | Tipo / Restricción | Valor | Descripción canónica |
|:---|:---|:---:|:---|
| `evolutionMaxLevel` | `integer` | $3$ | Nivel máximo de evolución alcanzable. |
| `evolutionBonus` | `integer` | $250$ | Puntos otorgados al recoger un ítem de evolución estando ya en Nivel 3. |
| `evolutionSpreadLevel2` | `number` | $8$ | Separación horizontal $\pm x$ para los 2 proyectiles paralelos de Nivel 2. |
| `evolutionSpreadLevel3` | `number` | $14$ | Separación horizontal $\pm x$ para los 2 proyectiles laterales de Nivel 3. |
| `evolutionCrops` | `Array<CropRect>` | 3 elementos | Coordenadas fuente $\{x, y, w, h\}$ de los sprites en `assets/naves.jpeg`. |

*Nota de retiro*: Se elimina `doubleShotDuration: 8.0` de `config.js`.

---

## 2. Transiciones de Estado

### Diagrama de Transición de Nivel de Nave

```text
               +---------------------------+
               |     Partida Nueva /       |
               |     Reinicio de juego     |
               +-------------+-------------+
                             |
                             v
                     +---------------+
                     |  NIVEL 1      | <------------------------------------+
                     |  (1 bala)     |                                      |
                     +-------+-------+                                      |
                             | Recoge 'evolution'                           |
                             v                                              |
                     +---------------+                                      |
                     |  NIVEL 2      |                                      |
                     |  (2 balas)    |                                      |
                     +-------+-------+                                      |
                             | Recoge 'evolution'                           |
                             v                                              |
+----------------->  +---------------+                                      |
|                    |  NIVEL 3      |                                      |
| Recoge 'evolution' |  (3 balas)    |                                      |
+-- (+250 puntos) -+ +-------+-------+                                      |
                             |                                              |
                             |               Pérdida de Vida (loseLife)     |
                             +----------------------------------------------+
```

### Reglas de Transición y Prioridad

1. **Recogida de Ítem (`applyPowerUp(state, 'evolution')`)**:
   - Si `state.ship.level < 3`:
     - `state.ship.level += 1`
     - El sprite visible y el patrón de disparo se actualizan en el mismo fotograma.
   - Si `state.ship.level === 3`:
     - `state.ship.level` permanece en $3$.
     - `state.score += config.evolutionBonus` ($250$ pts).
     - Se actualiza el récord en memoria si `state.score > state.best`.
2. **Pérdida de Vida (`loseLife(state)`)**:
   - Solo se ejecuta si el impacto no fue absorbido por `state.effects.shield > 0` ni por `state.invulnerabilityLeft > 0`.
   - Si hay pérdida real de vida:
     - `state.ship.level = 1` de forma inmediata.
     - Se limpian los proyectiles en pantalla (`state.bullets = []`).
     - Se activa el temporizador de invulnerabilidad (`state.invulnerabilityLeft = config.invulnerabilityTime`).
3. **Persistencia entre Oleadas**:
   - Al derrotar a todos los invasores o al jefe y avanzar `state.wave += 1`, `state.ship.level` se conserva intacto.
4. **Prioridad en Colisión Simultánea**:
   - Si en un mismo paso de simulación el jugador colisiona simultáneamente con un power-up de evolución y con un proyectil enemigo o invasor, la resolución de daño prevalece y la nave finaliza en Nivel 1.
