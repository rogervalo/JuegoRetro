# Research: Evolución de nave por niveles (3 Niveles)

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](./spec.md)

## Decision 1: Eliminación de fondo negro y compatibilidad estricta con protocolo `file://`

- **Decisión**: Utilizar composición por hardware `ctx.globalCompositeOperation = 'screen'` directamente sobre el canvas del juego con `ctx.drawImage()`, usando recortes de origen exactos (`sx, sy, sw, sh`).
- **Justificación**:
  - En Google Chrome y Mozilla Firefox, al abrir `index.html` bajo el protocolo `file://`, cualquier intento de leer píxeles con `ctx.getImageData()` o `canvas.toDataURL()` provoca un error de seguridad de canvas infectado (`SecurityError: The operation is insecure` o `Tainted canvas`).
  - La operación matemática de mezcla `'screen'` ($1 - (1 - D) \times (1 - S)$) convierte cualquier píxel negro puro ($S = 0$) en una contribución completamente neutra ($D_{final} = D_{fondo}$), haciendo desaparecer el fondo negro sólido al 100% sin costo de CPU ni lectura de píxeles.
  - Los detalles visuales de la nave (cabina dorada, alas metálicas, brillos de propulsión neón) se integran de forma natural y limpia sobre el fondo espacial oscuro (`#05060f`) y la cuadrícula del juego.
  - Respeta de forma irrestricta los Principios I (Zero-Dependency Browser Stack), II (Frame Budget de 60 FPS) y VI (Self-Contained Assets).
- **Alternativas descartadas**:
  - *Procesamiento de píxeles en canvas offscreen (`getImageData`)*: Descartado porque falla en Chromium en `file://`.
  - *Generación de sprite sheet PNG transparente offline*: Descartado para no requerir herramientas externas de edición o pasos de compilación en el repositorio, manteniendo el archivo original `assets/naves.jpeg`.
  - *Incrustación en Base64 data URL*: Descartado por inflar innecesariamente el código fuente.

## Decision 2: Delimitación de coordenadas fuente y exclusión de rayos láser

- **Decisión**: Utilizar rectángulos de recorte fuente medidos analíticamente sobre `assets/naves.jpeg` (resolución original 2816 × 1536 px):
  - **Nivel 1 (Izquierda)**: `sx: 270`, `sy: 870`, `sw: 410`, `sh: 433` (Centro visual en $x \approx 475$). El haz central concluye en $y \approx 855$, antes del recorte.
  - **Nivel 2 (Centro)**: `sx: 1069`, `sy: 798`, `sw: 644`, `sh: 511` (Centro visual en $x \approx 1390$). Los haces laterales concluyen en $y \approx 849$ y se eliminan con máscaras.
  - **Nivel 3 (Derecha)**: `sx: 1912`, `sy: 670`, `sw: 739`, `sh: 633` (Centro visual en $x \approx 2281$). El haz central concluye en $y \approx 655$; los laterales llegan hasta $y \approx 950$ y se eliminan con máscaras de altura $290$ px.
- **Justificación**: Aísla el cuerpo, alas y propulsores de cada nave sin capturar los rayos láser decorativos superiores ni solapar las naves contiguas. Los haces que caen dentro de los recortes de Nivel 2 y Nivel 3 se borran con `destination-out` sin leer píxeles.
- **Alternativas descartadas**:
  - *División uniforme en 3 columnas iguales*: Descartada porque las naves tienen diferentes anchos y posiciones verticales, lo que capturaría rayos y fondos indeseados.

## Decision 3: Patrones de disparo y regla de salva única

- **Decisión**:
  - **Nivel 1**: 1 proyectil central en `(ship.x, ship.y - ship.height / 2 - 8)`.
  - **Nivel 2**: 2 proyectiles paralelos en `(ship.x - 8, ship.y - ship.height / 2 - 8)` y `(ship.x + 8, ship.y - ship.height / 2 - 8)`.
  - **Nivel 3**: 3 proyectiles simultáneos: central en `(ship.x, ship.y - ship.height / 2 - 8)` y dos laterales en `(ship.x - 14, ship.y - ship.height / 2 - 4)` y `(ship.x + 14, ship.y - ship.height / 2 - 4)`.
  - **Regla de salva única**: Se valida `countActivePlayerBullets(state.bullets) === 0` antes de permitir un nuevo disparo. Todos los proyectiles generados en una salva deben salir de pantalla o colisionar antes de poder disparar de nuevo.
- **Justificación**: Cumple con FR-006, FR-007, FR-008 y FR-009 preservando el equilibrio y la mecánica clásica del juego.

## Decision 4: Reemplazo del coleccionable temporal `double` por `evolution`

- **Decisión**: El power-up temporal de disparo doble (`double`) queda permanentemente sustituido por el power-up permanente de evolución (`evolution`). El conjunto de tipos queda en `['evolution', 'shield', 'life']`.
- **Justificación**:
  - Evita inconsistencias de diseño entre una mejora temporal y niveles fijos con patrones de 1, 2 y 3 balas.
  - Elimina la necesidad de `effects.doubleShot` y su indicador HUD en pantalla.
  - El escudo (`shield`) y la vida extra (`life`) se conservan sin modificaciones.
- **Alternativas descartadas**:
  - *Mantener disparo doble como efecto temporal acumulativo*: Descartado porque superaría los 3 proyectiles máximos y rompería los requisitos FR-007 y FR-008.

## Decision 5: Carga asíncrona de imagen con degradación procedimental (Fallback)

- **Decisión**: En `index.html`, cargar `assets/naves.jpeg` de forma no bloqueante. `sprites.js` crea los sprites; si la imagen está cargada la utiliza, y si no ha cargado o falla, degrada automáticamente a la nave procedural vectorial neón existente.
- **Justificación**: Garantiza robustez total: el bucle de juego nunca se bloquea ni muestra una pantalla en blanco si el archivo tarda en leerse o no se encuentra.

## Decision 6: Medición reproducible de SC-009

- **Decisión**: Validar SC-009 con `tests/performance/fps-harness.html`, un arnés sin dependencias que carga la partida en oleada 10 con jefe, cinco power-ups, ocho disparos, Nivel 3 y escudo activo. Descarta 1,5 s de calentamiento y mide 5 s de `requestAnimationFrame`; publica `avgFps`, `p95FrameMs`, `maxFrameMs` y `frames` en `window.__FPS_RESULT__`.
- **Criterio**: `avgFps >= 58` y `p95FrameMs <= 20`. El umbral de 58 FPS absorbe la variación del monitor sin aceptar caídas sostenidas por debajo del presupuesto de 16,67 ms; el percentil 95 evita que un pico aislado invalide la medición.
- **Justificación**: Convierte SC-009 en una comprobación objetiva y repetible, sin añadir dependencias de ejecución al juego ni medir con herramientas externas no documentadas.
