# Data Model: Evolución de nave por niveles (3 Niveles)

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

## 1. Entidades del Sistema

### `Ship` (`src/entities/ship.js`)
Entidad que representa la nave del jugador.

| Campo | Tipo / Restricción | Valor Inicial | Descripción canónica |
|:---|:---|:---:|:---|
| `x` | `number` ($19 \le x \le 941$) | $480$ | Posición horizontal del centro de la nave. |
| `y` | `number` ($0 \le y \le 600$) | $552$ | Posición vertical del centro de la nave (`config.fieldHeight - 48`). |
| `width` | `number` ($w = 38$) | $38$ | Ancho de la caja de colisión (invariable por nivel). |
| `height` | `number` ($h = 22$) | $22$ | Alto de la caja de colisión (invariable por nivel). |
| `speed` | `number` ($v = 420$) | $420$ | Velocidad horizontal en px/s (`config.shipSpeed`, invariable por nivel). |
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
| `width` | `number` ($w = 26$) | $26$ | Ancho de la caja de colisión (`config.powerUpSize`). |
| `height` | `number` ($h = 26$) | $26$ | Alto de la caja de colisión (`config.powerUpSize`). |
| `velocityY` | `number` ($velocityY = 90$) | $90$ | Velocidad vertical descendente en px/s (`config.powerUpFallSpeed`). |
| `type` | `string enum` $\in \{\text{'evolution'}, \text{'shield'}, \text{'life'}\}$ | Aleatorio uniforme | **Tipo de coleccionable**. Se elige uniformemente entre los tres tipos y reemplaza al antiguo `'double'`. |
| `active` | `boolean` | `true` | Estado activo; pasa a `false` al recogerse o cuando `y - height / 2 > config.fieldHeight`. |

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

*Nota de retiro*: Se elimina `doubleShotDuration` de `config.js`.

---

### `BeamMask` (`src/render/sprites.js`)
Rectángulos relativos al recorte de cada nivel que se borran con
`globalCompositeOperation = 'destination-out'` para eliminar los haces laterales
de la imagen fuente sin leer píxeles.

| Nivel | Máscaras `{x, y, w, h}` | Cobertura fuente |
|:---:|:---|:---|
| 2 | `{x:169, y:0, w:82, h:54}`, `{x:392, y:0, w:84, h:54}` | Haces laterales hasta $y \approx 849$; el recorte inicia en $y=798$. |
| 3 | `{x:179, y:0, w:68, h:290}`, `{x:505, y:0, w:68, h:290}` | Haces laterales hasta $y \approx 950$; el recorte inicia en $y=670$. |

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

1. **Recogida de Ítem (`applyPowerUp(state, powerUp, config)`)**:
   - Si `powerUp.type === 'evolution'` y `state.ship.level < 3`:
     - `state.ship.level += 1`
     - El sprite visible y el patrón de disparo se actualizan en el mismo fotograma.
   - Si `powerUp.type === 'evolution'` y `state.ship.level === 3`:
     - `state.ship.level` permanece en $3$.
     - `state.score += config.evolutionBonus` ($250$ pts).
     - Se actualiza el récord en memoria si `state.score > state.best`.
   - En ambos casos, `powerUp.active = false`.
2. **Pérdida de Vida (`loseLife(state)`)**:
   - Solo se ejecuta si el impacto no fue absorbido por `state.effects.shield > 0` ni por `state.invulnerabilityLeft > 0`.
   - Si hay pérdida real de vida:
     - `state.ship.level = 1` de forma inmediata.
     - Se activa el temporizador de invulnerabilidad (`state.invulnerabilityLeft = config.invulnerabilityTime`).
     - Si quedan vidas, se limpian los proyectiles en pantalla (`state.bullets = []`); si no, `state.phase = 'gameover'` y `state.lives = 0`.
3. **Persistencia entre Oleadas**:
   - Al derrotar a todos los invasores o al jefe y avanzar `state.wave += 1`, `state.ship.level` se conserva intacto.
4. **Prioridad en Colisión Simultánea**:
   - Si en un mismo paso de simulación el jugador colisiona simultáneamente con un power-up de evolución y con un proyectil enemigo o invasor, la resolución de daño prevalece y la nave finaliza en Nivel 1.
