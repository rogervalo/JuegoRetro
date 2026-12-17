# Tasks: Evolución de nave por niveles

**Input**: Design documents from `/specs/003-ship-evolution/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Incluidos porque la constitución exige pruebas deterministas para
cambios de reglas. Escribir primero las pruebas de cada historia y comprobar que
fallan antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario para permitir
implementación y validación independientes. Las citas `data-model.md` →
`Entidad.campo` identifican las restricciones canónicas de cada campo.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: Historia de usuario (`US1`, `US2`, `US3`)
- Cada tarea incluye la ruta exacta del archivo afectado

## Path Conventions

- Proyecto único estático: `src/`, `tests/`, `assets/`, `styles/` e `index.html` en la raíz.
- Scripts clásicos con APIs en `globalThis.JuegoIA` y `module.exports` para Node.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constantes, entidad de nave y tipos de power-up compartidos por las
tres historias.

- [x] T001 [P] Añadir en `src/core/config.js` los campos de `data-model.md` → `GameConfig.evolutionMaxLevel`, `GameConfig.evolutionBonus`, `GameConfig.evolutionSpreadLevel2`, `GameConfig.evolutionSpreadLevel3` y `GameConfig.evolutionCrops`; retirar `doubleShotDuration` y conservar `Object.freeze`.
- [x] T002 [P] Añadir el campo `level: 1` a la entidad creada por `createShip` en `src/entities/ship.js`, respetando `data-model.md` → `Ship.x`, `Ship.y`, `Ship.width`, `Ship.height`, `Ship.speed` y `Ship.level`; no cambiar la caja de colisión ni la velocidad.
- [x] T003 [P] Actualizar `TYPES` en `src/entities/powerup.js` a `['evolution', 'shield', 'life']`, respetando `data-model.md` → `PowerUp.type`; retirar `'double'` de la entidad y de sus valores por defecto.
- [x] T004 [P] Retirar `doubleShot` de `src/state/game-state.js`, conservando `ActiveEffects.shield` según `data-model.md` → `ActiveEffects.shield`; actualizar cualquier inicialización o reinicio que lo mencione.

**Checkpoint**: Constantes, nave, power-ups y estado base listos para las historias.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Carga local de la imagen y utilidad de recorte compartida por el
renderizado de las tres historias.

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta completar esta fase.

- [x] T005 Añadir en `index.html` la carga asíncrona de `assets/naves.jpeg` con `new Image()` y un fallback que mantenga el sprite procedural si la imagen falla; no bloquear el bucle de juego ni mostrar una pantalla en blanco.
- [x] T006 [P] Añadir en `src/render/sprites.js` una utilidad de recorte por nivel que lea `GameConfig.evolutionCrops` de `data-model.md` → `GameConfig.evolutionCrops` y devuelva el rectángulo `{ x, y, w, h }` correspondiente a `Ship.level`; aplicar las `BeamMask` de `data-model.md` → `BeamMask` con `destination-out`; no leer píxeles con `getImageData()`.

**Checkpoint**: Imagen y recortes disponibles; US1, US2 y US3 pueden comenzar.

---

## Phase 3: User Story 1 - Evolución visual y patrón de disparo (Priority: P1) 🎯 MVP

**Goal**: La nave empieza en Nivel 1, evoluciona a Nivel 2 y Nivel 3 con los
sprites de `assets/naves.jpeg`, dispara 1, 2 y 3 proyectiles respectivamente y
conserva el nivel entre oleadas; en Nivel 3 los ítems extra dan 250 puntos.

**Independent Test**: Iniciar partida, conceder o recoger ítems de evolución y
comprobar sprite y proyectiles en orden 1 → 2 → 3, la persistencia durante 10
oleadas y la bonificación en Nivel 3; ejecutar
`node --test tests/unit/evolution.test.js tests/unit/collision.test.js tests/unit/game-state.test.js`.

### Tests for User Story 1

- [x] T007 [P] [US1] Crear `tests/unit/evolution.test.js` con pruebas de nivel inicial 1, disparo central, avance a Nivel 2 y Nivel 3, patrones de 1/2/3 proyectiles, persistencia durante 10 oleadas y bonificación de 250 puntos; cubrir `data-model.md` → `Ship.level`, `GameConfig.evolutionMaxLevel`, `GameConfig.evolutionBonus`, `GameConfig.evolutionSpreadLevel2` y `GameConfig.evolutionSpreadLevel3`.
- [x] T008 [P] [US1] Actualizar `tests/unit/collision.test.js` para verificar que cada nivel produce exactamente 1, 2 o 3 proyectiles y que la regla de una sola salva activa se mantiene; cubrir `data-model.md` → `Ship.level`.
- [x] T009 [P] [US1] Actualizar `tests/unit/game-state.test.js` para verificar que una partida nueva inicia con `Ship.level` 1 y que el estado ya no contiene `doubleShot`; cubrir `data-model.md` → `Ship.level` y `ActiveEffects.shield`.

### Implementation for User Story 1

- [x] T010 [US1] Implementar en `src/core/game.js` el patrón de disparo según `Ship.level`: 1 proyectil central, 2 paralelos con `GameConfig.evolutionSpreadLevel2` y 3 simultáneos con `GameConfig.evolutionSpreadLevel3`; conservar la regla de una sola salva activa. Citas: `data-model.md` → `Ship.level`, `GameConfig.evolutionSpreadLevel2` y `GameConfig.evolutionSpreadLevel3`.
- [x] T011 [US1] Implementar en `src/core/powerups.js` `applyPowerUp(state, powerUp, config)` para `powerUp.type === 'evolution'`: avanzar un nivel hasta `GameConfig.evolutionMaxLevel` o sumar `GameConfig.evolutionBonus` y actualizar `best` en Nivel 3. Citas: `data-model.md` → `PowerUp.type`, `Ship.level`, `GameConfig.evolutionMaxLevel` y `GameConfig.evolutionBonus`.
- [x] T012 [US1] Actualizar `drawShip` en `src/render/renderer.js` para dibujar el frame enmascarado del nivel actual con `ctx.globalCompositeOperation = 'screen'` y conservar posición, caja de colisión, aura de escudo y parpadeo. Citas: `data-model.md` → `Ship.level`, `GameConfig.evolutionCrops` y `BeamMask`.
- [x] T013 [US1] Retirar de `src/render/renderer.js` el texto e indicador HUD de disparo doble, conservando puntaje, récord, oleada, vidas y escudo; usar `data-model.md` → `ActiveEffects.shield` para el indicador restante.
- [x] T014 [US1] Validar US1 de forma independiente con `node --test tests/unit/evolution.test.js tests/unit/collision.test.js tests/unit/game-state.test.js` y una partida en `index.html`; corregir regresiones antes del checkpoint.

**Checkpoint**: US1 funcional y demostrable por sí sola.

---

## Phase 4: User Story 2 - Obtención del ítem de evolución (Priority: P2)

**Goal**: Los enemigos destruidos pueden soltar un ítem `evolution` que cae,
puede recogerse por contacto, avanza exactamente un nivel o bonifica en Nivel 3
y desaparece al cruzar el borde inferior.

**Independent Test**: Destruir enemigos hasta que aparezca un ítem, comprobar su
caída, recogida, avance de un solo nivel, desaparición inferior y consumo único
de varios ítems; ejecutar
`node --test tests/unit/powerups.test.js tests/unit/evolution.test.js`.

### Tests for User Story 2

- [x] T015 [P] [US2] Actualizar `tests/unit/powerups.test.js` con pruebas de drop de `evolution`, caída vertical, recogida por contacto, desaparición inferior, consumo único y límite de nivel; cubrir `data-model.md` → `PowerUp.x`, `PowerUp.y`, `PowerUp.width`, `PowerUp.height`, `PowerUp.velocityY`, `PowerUp.type` y `PowerUp.active`.
- [x] T016 [P] [US2] Ampliar `tests/unit/evolution.test.js` con la recogida de varios ítems en el mismo paso, comprobando que cada uno avanza como máximo un nivel y que los sobrantes en Nivel 3 solo suman puntos; cubrir `data-model.md` → `PowerUp.type`, `PowerUp.active` y `Ship.level`.

### Implementation for User Story 2

- [x] T017 [US2] Actualizar en `src/core/powerups.js` el conjunto de drops y la recompensa del jefe para incluir `'evolution'` y excluir `'double'`; citar `data-model.md` → `PowerUp.type`.
- [x] T018 [US2] Actualizar en `src/core/powerups.js` el avance y la recogida de power-ups para invocar `applyPowerUp(state, powerUp, config)` una sola vez por ítem, desactivarlo al recogerlo o al salir por el borde inferior y respetar el tope de nivel; citar `data-model.md` → `PowerUp.velocityY`, `PowerUp.width`, `PowerUp.height`, `PowerUp.type`, `PowerUp.active` y `Ship.level`.
- [x] T019 [US2] Añadir en `src/render/sprites.js` el icono neón cian de evolución (doble chevron hacia arriba) y su clave `sprites.powerUps.evolution`; usar `data-model.md` → `PowerUp.type` para el mapeo visual.
- [x] T020 [US2] Validar US2 de forma independiente con `node --test tests/unit/powerups.test.js tests/unit/evolution.test.js` y una partida que recoja varios ítems; corregir regresiones antes del checkpoint.

**Checkpoint**: US1 y US2 funcionan juntas y US2 puede demostrarse de forma aislada.

---

## Phase 5: User Story 3 - Reinicio de la evolución al perder una vida (Priority: P3)

**Goal**: Cualquier pérdida real de vida devuelve la nave a Nivel 1; los impactos
absorbidos por escudo o invulnerabilidad conservan el nivel.

**Independent Test**: Evolucionar a Nivel 2 o 3, provocar una pérdida de vida y
comprobar el regreso inmediato a Nivel 1; repetir con escudo e invulnerabilidad
activos y verificar que el nivel no cambia; ejecutar
`node --test tests/unit/evolution.test.js tests/unit/game-state.test.js`.

### Tests for User Story 3

- [x] T021 [P] [US3] Ampliar `tests/unit/evolution.test.js` con el reinicio a Nivel 1 tras `loseLife`, la conservación del nivel con escudo o invulnerabilidad y la prioridad de la pérdida de vida cuando coincide con una recogida; cubrir `data-model.md` → `Ship.level`, `GameState.invulnerabilityLeft` y `ActiveEffects.shield`.

### Implementation for User Story 3

- [x] T022 [US3] Actualizar `loseLife` en `src/core/game.js` para reiniciar `Ship.level` a 1 solo tras una pérdida real de vida, limpiar proyectiles si quedan vidas, activar la invulnerabilidad existente y pasar a `state.phase = 'gameover'` cuando no queden vidas; citar `data-model.md` → `Ship.level` y `GameState.invulnerabilityLeft`.
- [x] T023 [US3] Asegurar en `src/core/game.js` que el escudo y la invulnerabilidad absorben el impacto sin modificar `Ship.level`, y que la resolución de daño prevalece sobre la recogida en el mismo paso; citar `data-model.md` → `Ship.level` y `ActiveEffects.shield`.
- [x] T024 [US3] Validar US3 de forma independiente con `node --test tests/unit/evolution.test.js tests/unit/game-state.test.js` y una partida con escudo e invulnerabilidad; corregir regresiones antes del checkpoint.

**Checkpoint**: Las tres historias funcionan juntas sin regresiones.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validación final, rendimiento y limpieza de referencias obsoletas.

- [x] T025 [P] Ejecutar la suite completa `node --test tests/unit/*.test.js` y corregir cualquier fallo de evolución, power-ups, colisiones, estado, jefe o tabla.
- [x] T026 [P] Validar en Chrome y Firefox desde `file://index.html` que los tres sprites se ven sin fondo negro, halo ni haces, que las `BeamMask` de Nivel 2 y Nivel 3 se aplican, que la consola no muestra `SecurityError` y que no hay peticiones de red.
- [x] T027 Buscar y eliminar referencias funcionales a `double`, `doubleShot` y `doubleShotDuration` en `src/` y `tests/`, conservando solo aserciones negativas que verifican su ausencia; confirmar que el patrón de disparo depende solo de `Ship.level`.
- [x] T028 Revisar que `src/core/game.js`, `src/core/powerups.js`, `src/render/renderer.js` y `src/render/sprites.js` siguen por debajo de 300 líneas y que la lógica de evolución no depende del DOM.
- [x] T029 Actualizar `quickstart.md`, `research.md`, `contracts/` y `data-model.md` para reconciliar firmas (`applyPowerUp`), valores canónicos de `Ship`/`PowerUp`, claves de sprites, máscaras de haces y offsets de disparo; mantener las citas de campos canónicos.
- [x] T030 [P] Añadir `tests/performance/fps-harness.html` para medir SC-009 con oleada 10, jefe, cinco power-ups, ocho disparos, Nivel 3 y escudo activo; descartar 1,5 s de calentamiento, medir 5 s y exigir `avgFps >= 58` y `p95FrameMs <= 20`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias; puede iniciar de inmediato.
- **Foundational (Phase 2)**: depende de T001–T004; bloquea las tres historias.
- **US1 (Phase 3)**: depende de Foundational; es el MVP.
- **US2 (Phase 4)**: depende de Foundational y de la aplicación de evolución de US1 (T011).
- **US3 (Phase 5)**: depende de Foundational y de `Ship.level` de US1 (T002/T010).
- **Polish (Phase 6)**: depende de US1, US2 y US3.

### User Story Dependencies

- **US1**: independiente tras Foundational.
- **US2**: necesita `applyPowerUp(state, powerUp, config)` de US1, pero puede probarse con ítems concedidos.
- **US3**: necesita `Ship.level` y `loseLife` existentes; puede probarse con niveles concedidos.

### Parallel Opportunities

- T001–T004 pueden ejecutarse en paralelo (archivos distintos).
- T005 y T006 pueden ejecutarse en paralelo tras Setup.
- T007–T009 (pruebas US1) pueden ejecutarse en paralelo.
- T015 y T016 (pruebas US2) pueden ejecutarse en paralelo.
- T019 (icono) puede ejecutarse en paralelo con T017/T018.
- T025 y T026 (validación final) pueden ejecutarse en paralelo.

---

## Parallel Example: User Story 1

```bash
# Pruebas de US1 en paralelo
node --test tests/unit/evolution.test.js
node --test tests/unit/collision.test.js
node --test tests/unit/game-state.test.js
```

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Setup y Foundational.
2. Implementar US1: nivel, patrones de disparo, sprite y bonificación.
3. Validar US1 con pruebas y partida local.
4. Detenerse y demostrar el MVP antes de US2/US3.

### Incremental Delivery

1. US1 → evolución visual y disparo.
2. US2 → ítem coleccionable de evolución.
3. US3 → reinicio por pérdida de vida.
4. Polish → suite completa y validación en navegadores.

### Notes

- No modificar código del juego hasta que el usuario lo autorice.
- Las pruebas se escriben antes de la implementación de cada historia.
- No usar `getImageData()` ni `toDataURL()` sobre `assets/naves.jpeg`.
