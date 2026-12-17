# Implementation Plan: Evolución de nave por niveles

**Branch**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-ship-evolution/spec.md`

## Summary

Añadir una evolución permanente de la nave del jugador en tres niveles visuales y
mecánicos, usando `assets/naves.jpeg` como fuente autorizada de los tres sprites.
La nave comienza en Nivel 1 con un disparo central; un nuevo ítem coleccionable
`evolution` la hace avanzar a Nivel 2 (dos proyectiles paralelos) y Nivel 3 (tres
proyectiles simultáneos). En Nivel 3, los ítems adicionales otorgan 250 puntos.
El nivel se conserva entre oleadas y solo se reinicia al perder una vida real; el
escudo y la invulnerabilidad no lo reinician.

Para respetar los Principios I, II y VI, el fondo negro se elimina en tiempo de
renderizado con `ctx.globalCompositeOperation = 'screen'` y recortes fuente
precalculados. Así se evita `getImageData()` y el error de canvas contaminado que
Chrome y Firefox lanzan al abrir `index.html` desde `file://`. La imagen se carga
de forma asíncrona y, si falla, se usa la nave procedural existente como
degradación. La lógica de evolución y los patrones de disparo permanecen puros y
comprobables en Node sin DOM.

## Technical Context

**Language/Version**: JavaScript ES2020+ en scripts clásicos con envoltorio IIFE
y exportación condicional a Node; Node 18+ para pruebas. Se mantiene la
excepción documentada de `file://` (ver *Complexity Tracking*).

**Primary Dependencies**: Ninguna. Solo Canvas 2D, DOM, `localStorage` y el
runner de pruebas integrado de Node.

**Storage**: Sin cambios. Se conserva la tabla de mejores puntajes de la feature
002 en `localStorage`; la evolución no se persiste entre sesiones.

**Testing**: `node --test tests/unit/*.test.js` con `node:assert/strict` para
reglas puras, más validación manual en Chrome y Firefox. Se añade
`tests/unit/evolution.test.js` y se actualizan las pruebas de power-ups,
colisiones y estado.

**Target Platform**: Escritorio con Chrome o Firefox estables, abriendo
`index.html` directamente desde disco, sin servidor ni instalación.

**Project Type**: Juego web estático de una sola página, sin backend.

**Performance Goals**: 60 FPS sostenidos (~16,67 ms por fotograma), paso fijo de
1/60 s y máximo de 5 pasos de recuperación. Los sprites se recortan con
`drawImage` acelerado por GPU; no hay lectura de píxeles ni asignaciones por
fotograma. La medición se realiza con `tests/performance/fps-harness.html`
(1,5 s de calentamiento, 5 s de muestra, `avgFps >= 58` y `p95FrameMs <= 20`).

**Constraints**: Cero dependencias, cero peticiones de red, apertura directa,
estética neón, archivos de hasta 300 líneas, lógica determinista sin DOM y sin
audio nuevo. No se añaden controles; se reutiliza la acción de disparo existente.

**Scale/Scope**: Un jugador, una partida activa, tres niveles de evolución, hasta
8 power-ups en campo y las oleadas, jefes, escudo, vidas y tabla existentes.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio / restricción | Estado | Evidencia en el diseño |
|-------------------------|--------|------------------------|
| I. Zero-Dependency Browser Stack (NON-NEGOTIABLE) | PASS | Sin librerías, CDN, servidor ni bundler; scripts clásicos y `index.html` directo |
| II. Frame Budget Discipline (NON-NEGOTIABLE) | PASS | `drawImage` con `screen` en GPU, sprites en caché y sin `getImageData` ni bucles de píxeles |
| III. Modular, Organized Code | PASS | Cambios acotados en `config`, `ship`, `powerups`, `game`, `sprites` y `renderer`; ningún archivo supera 300 líneas |
| IV. Deterministic, Separated Game Logic | PASS | `Ship.level`, patrones de disparo y reinicio por vida son puros y comprobables en Node sin DOM |
| V. Retro Neon Aesthetic Consistency | PASS | Mezcla aditiva `screen` sobre fondo `#05060f`, icono cian de evolución y aura de escudo existente |
| VI. Self-Contained Assets & Offline Operation | PASS | Se usa el recurso local `assets/naves.jpeg`; cero peticiones de red y fallback procedural |
| VII. Simplicity & Scope Discipline | PASS | Solo FR-001 a FR-022; se sustituye el disparo doble temporal y no se añade audio, móvil ni persistencia de evolución |
| Restricción: módulos ES | EXCEPTION | Se mantiene la excepción registrada en 001: los módulos ES no cargan desde `file://` |

**Gate result**: PASS antes y después del diseño. No hay violaciones nuevas; la
única desviación es la ya justificada sobre el formato de módulos.

## Project Structure

### Documentation (this feature)

```text
specs/003-ship-evolution/
├── plan.md              # Este archivo
├── research.md          # Decisiones de la fase 0
├── data-model.md        # Entidades y transiciones de la fase 1
├── quickstart.md        # Guía de validación de la fase 1
├── contracts/
│   ├── gameplay-contract.md
│   ├── asset-contract.md
│   └── ui-contract.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit.tasks)
```

### Source Code (repository root)

```text
index.html
assets/
├── naves.jpeg           # Fuente local de los tres sprites
└── ...
styles/
└── main.css
src/
├── core/
│   ├── config.js        # Constantes de evolución y recortes
│   ├── game.js          # Disparo por nivel, recogida y reinicio por vida
│   └── powerups.js      # Drop, avance y aplicación de evolution
├── entities/
│   ├── ship.js          # Nuevo campo level
│   ├── powerup.js       # TIPO evolution sustituye a double
│   └── bullet.js        # Sin cambios; salva activa existente
├── state/
│   └── game-state.js    # Efectos sin doubleShot
├── render/
│   ├── sprites.js       # Icono de evolución y carga de la imagen
│   ├── renderer.js      # Recorte screen y HUD sin disparo doble
│   └── theme.js
└── ...
tests/
└── unit/
    ├── evolution.test.js # Nuevo
    ├── powerups.test.js  # Actualizado
    ├── collision.test.js # Actualizado
    └── game-state.test.js
```

**Structure Decision**: Proyecto único y estático. Se conserva el patrón de
scripts clásicos con APIs en `globalThis.JuegoIA` y `module.exports` para Node.
`index.html` carga `assets/naves.jpeg` de forma asíncrona; el renderizador usa
los recortes de `GameConfig.evolutionCrops` y `screen` para integrar el sprite
sin fondo. `game.js` mantiene la orquestación y `powerups.js` concentra la
aplicación de la evolución. No se crean módulos nuevos: la funcionalidad cabe en
los archivos existentes sin superar el límite de 300 líneas.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Scripts clásicos con IIFE en lugar de módulos ES | Los módulos ES usan CORS y `file://` no es mismo origen; el principio I exige abrir `index.html` sin servidor y el IV exige lógica importable en Node | Módulos ES + servidor rompen la apertura directa; un único script rompe la modularidad y las pruebas aisladas |

No se añaden otras violaciones. La imagen se procesa únicamente mediante
composición `screen` en el canvas visible; no se lee el búfer de píxeles ni se
generan assets derivados.
