# Quickstart & Verification Guide: Evolución de nave por niveles

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

Esta guía detalla los procedimientos para validar de principio a fin el sistema de evolución permanente de 3 niveles tanto de forma automatizada (Node.js) como visual (navegador).

---

## 1. Validación Automatizada (Pruebas Unitarias)

La lógica de simulación, cálculo de proyectiles, transiciones de nivel y persistencia no depende del DOM ni de Canvas. Se valida directamente con el ejecutor nativo de Node.js.

### Ejecución de Pruebas

```bash
# Ejecutar todas las pruebas unitarias del proyecto
node --test tests/unit/*.test.js

# Ejecutar específicamente las pruebas de evolución y colisiones
node --test tests/unit/evolution.test.js tests/unit/collision.test.js tests/unit/powerups.test.js
```

### Criterios de Aceptación Automatizados

1. **Estado Inicial**:
   - `createShip(config).level === 1`.
   - `fire(state)` genera exactamente 1 bala central en `state.ship.y - state.ship.height / 2 - 8`.
2. **Progresión a Nivel 2**:
   - `applyPowerUp(state, { type: 'evolution' }, config)` incrementa `ship.level` a 2.
   - `fire(state)` genera exactamente 2 balas paralelas con separación $\pm 8$ px.
3. **Progresión a Nivel 3**:
   - Otro `applyPowerUp(state, { type: 'evolution' }, config)` incrementa `ship.level` a 3.
   - `fire(state)` genera exactamente 3 balas simultáneas (1 central y 2 laterales $\pm 14$ px).
4. **Bonificación en Nivel 3**:
   - Con `ship.level === 3`, `applyPowerUp(state, { type: 'evolution' }, config)` mantiene `ship.level === 3` y añade 250 puntos a `state.score`.
5. **Reinicio por Pérdida de Vida**:
   - Si `state.ship.level === 3` y se invoca `loseLife(state)`, `state.ship.level` regresa inmediatamente a 1.
   - Si el impacto es absorbido por `state.effects.shield > 0` o `state.invulnerabilityLeft > 0`, el nivel NO se reinicia.
6. **Regla de Salva Única**:
   - Con cualquier nivel (1, 2 o 3 balas), `fire(state)` no permite disparar mientras al menos un proyectil de la salva permanezca en `state.bullets`.
7. **Persistencia Prolongada**:
   - `state.ship.level === 3` se conserva tras 10 oleadas consecutivas sin perder una vida.

---

## 2. Validación Manual / Visual en Navegador

### Preparación

1. Abrir directamente `index.html` en Google Chrome o Mozilla Firefox mediante el protocolo de archivo local:
   ```text
   file:///Users/Roger/ProgA/Playwright%20Workspace/JuegoIA/index.html
   ```
2. Abrir las Herramientas de Desarrollador (F12) y verificar la pestaña **Consola**.

### Escenarios de Verificación Visual

- **Escenario 1: Nivel 1 y Disparo Base**:
  - Iniciar partida.
  - Verificar que la nave mostrada corresponde a la nave izquierda de `assets/naves.jpeg`.
  - Comprobar que no hay rectángulos negros ni líneas residuales de los rayos láser superiores; las máscaras `destination-out` deben eliminar los haces laterales de Nivel 2 y Nivel 3.
  - Presionar Espacio y verificar 1 proyectil central.
- **Escenario 2: Ítem de Evolución y Nivel 2**:
  - Destruir invasores hasta que aparezca el ítem de evolución (icono cian con doble chevron `^ ^`).
  - Recoger el ítem.
  - Verificar que el sprite cambia instantáneamente a la nave central (alas doradas/azules).
  - Presionar Espacio y verificar 2 proyectiles paralelos.
- **Escenario 3: Nivel 3 y Bonificación**:
  - Recoger un segundo ítem de evolución.
  - Verificar que el sprite cambia a la nave derecha (alas anchas azul/naranja).
  - Presionar Espacio y verificar 3 proyectiles simultáneos.
  - Recoger un tercer ítem de evolución y comprobar que el marcador suma 250 puntos sin alterar el sprite.
- **Escenario 4: Pérdida de Vida y Reinicio**:
  - Estando en Nivel 3, permitir que un proyectil enemigo impacte la nave.
  - Comprobar que tras perder la vida la nave vuelve de inmediato al sprite de Nivel 1 y al disparo simple.
- **Escenario 5: Cero Errores de Consola**:
  - Confirmar que la consola no presenta ninguna advertencia ni error del tipo `SecurityError: Tainted canvas`.

---

## 3. Medición de Rendimiento (SC-009)

El arnés reproducible está en `tests/performance/fps-harness.html`. Carga la partida con oleada 10, jefe, cinco power-ups, ocho disparos, Nivel 3 y escudo activo; descarta 1,5 s de calentamiento y mide 5 s de renderizado continuo.

### Procedimiento

1. Abrir `tests/performance/fps-harness.html` en Chrome o Firefox.
2. Esperar a que el panel `#result` muestre el JSON final con `"status": "done"`.
3. Comprobar el resultado contra el criterio:
   - `avgFps >= 58`.
   - `p95FrameMs <= 20`.
4. Si se automatiza con Playwright, esperar `window.__FPS_RESULT__.status === 'done'` y leer `window.__FPS_RESULT__`.

### Resultado de referencia

Medición local del 2026-11-24 en macOS, Playwright en modo headless:

| Navegador | FPS medios | p95 frame | Frame máximo | Resultado |
|-----------|------------|-----------|--------------|-----------|
| Chromium  | 119,82     | 16,70 ms  | 33,40 ms     | PASS      |
| Firefox   | 116,30     | 17,44 ms  | 149,50 ms    | PASS      |

La tasa absoluta depende de la frecuencia del monitor; el criterio relevante es que el percentil 95 se mantenga dentro del presupuesto de 20 ms.
