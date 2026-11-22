# UI Contract: Renderizado de Entidades y HUD

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](../spec.md)

## 1. Modificaciones en el HUD (`src/render/renderer.js`)

- **Eliminación de indicador temporal**:
  - Se retira la sección de dibujo del texto de estado `DOBLE` (anteriormente activado cuando `state.effects.doubleShot > 0`).
- **Elementos HUD conservados**:
  - `SCORE`: Puntuación actual (incluyendo bonificaciones de 250 puntos).
  - `BEST`: Mejor puntuación histórica / de la sesión.
  - `WAVE`: Número de oleada actual.
  - `LIVES`: Contador e iconos de vidas restantes.
  - `ESCUDO`: Indicador del tiempo restante de escudo (`state.effects.shield`).

---

## 2. Sprite de Power-Up de Evolución (`src/render/sprites.js`)

- **Diseño del icono**:
  - Glifo vectorial neón estilizado que representa mejora ascendente: doble chevron o flecha doble apuntando hacia arriba (`^ ^`).
  - **Color**: Cian brillante (`#00f0ff`) con resplandor neón exterior (`ctx.shadowColor = '#00f0ff'`, `ctx.shadowBlur = 6`).
  - **Dimensiones**: $16 \times 16$ píxeles, pre-renderizado en un canvas en memoria dentro de `createSpriteCache`.
  - **Clave en caché**: `sprites.powerups.evolution`.

---

## 3. Renderizado de la Nave del Jugador (`src/render/renderer.js`)

- **Selección de nivel**:
  - La nave se dibuja en la posición interpolada `(renderX, renderY)` con dimensiones visuales adaptadas (ancho: 44 px, alto: 32 px para preservar estética y proporciones relativas).
  - Se selecciona el recorte correspondiente a `state.ship.level` ($1$, $2$ o $3$).
- **Efectos visuales superpuestos**:
  - **Invulnerabilidad**: Si `state.invulnerabilityLeft > 0`, se aplica parpadeo visual modulando la opacidad (`ctx.globalAlpha = Math.floor(timer * 20) % 2 === 0 ? 0.3 : 1.0`).
  - **Escudo activo**: Si `state.effects.shield > 0`, se dibuja el anillo neón cian elíptico alrededor de la nave, centrado en `(renderX, renderY)`.
