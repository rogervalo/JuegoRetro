# Asset Contract: `assets/naves.jpeg` y Renderizado

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](../spec.md)

## 1. Archivo Fuente

- **Ruta del archivo**: `assets/naves.jpeg`
- **Dimensiones base**: 2816 px (ancho) × 1536 px (alto).
- **Formato**: JPEG RGB (fondo negro `#000000` con 3 naves alineadas horizontalmente y haces de rayos superiores).

---

## 2. Definición Canónica de Recortes por Nivel

Para aislar cada nave excluyendo el fondo y las naves vecinas, se definen los siguientes rectángulos de recorte fuente. Los haces laterales que caen dentro de los recortes de Nivel 2 y Nivel 3 se eliminan después con máscaras `destination-out`:

```javascript
const EVOLUTION_CROPS = Object.freeze([
  // Nivel 1: Nave izquierda (el haz central termina en y=855, antes del recorte)
  Object.freeze({ x: 270, y: 870, w: 410, h: 433 }),
  // Nivel 2: Nave central (haces laterales hasta y≈849; el recorte inicia en y=798)
  Object.freeze({ x: 1069, y: 798, w: 644, h: 511 }),
  // Nivel 3: Nave derecha (haz central hasta y≈655; laterales hasta y≈950; recorte inicia en y=670)
  Object.freeze({ x: 1912, y: 670, w: 739, h: 633 })
]);
```

### 2.1 Máscaras de haces (`src/render/sprites.js`)

```javascript
const BEAM_MASKS = [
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
```

Las máscaras se aplican sobre el canvas offscreen de cada frame con
`ctx.globalCompositeOperation = 'destination-out'` y `ctx.fillRect(...)`; no se
lee el búfer de píxeles. La altura de las máscaras de Nivel 3 cubre los haces
hasta la raíz de las alas sin recortar el cuerpo de la nave.

---

## 3. Protocolo de Renderizado sin Canvas Taint

Para evitar el error de seguridad `SecurityError` en navegadores basados en Chromium y Gecko al abrir `file://index.html`:

1. **Prohibido**:
   - `ctx.getImageData()`
   - `canvas.toDataURL()`
   - Manipulación de búferes píxel a píxel en tiempo de ejecución.
2. **Requerido**:
   - Uso de la operación acelerada por GPU `screen` sobre frames precalculados:
   ```javascript
   function drawShipSprite(ctx, frame, dx, dy, dw, dh) {
     ctx.save();
     ctx.globalCompositeOperation = 'screen';
     ctx.drawImage(frame, dx, dy, dw, dh);
     ctx.restore();
   }
   ```
   - Los frames se crean una sola vez con `drawImage` y se limpian con las
     máscaras `BEAM_MASKS` mediante `destination-out`.
3. **Comportamiento del fondo**:
   - Los píxeles negros (`#000000`) del recorte resultan invisibles matemáticamente bajo la operación `'screen'`.
   - El fondo espacial del juego (`#05060f`), las estrellas y la cuadrícula cian se aprecian a través de las áreas exteriores del sprite sin artefactos.

---

## 4. Fallback y Carga Asíncrona

- `index.html` instancia `new Image()` y asigna `src = 'assets/naves.jpeg'`.
- Si la imagen aún no está cargada (`!image.complete` o `image.naturalWidth === 0`) o produce error:
  - El renderizador invoca el sprite procedural neón vectorial preexistente (`sprites.ship`).
  - La simulación del juego y las mecánicas de evolución (niveles 1, 2 y 3) continúan funcionando sin interrupción.
