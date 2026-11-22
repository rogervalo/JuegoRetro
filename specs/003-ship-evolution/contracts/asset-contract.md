# Asset Contract: `assets/naves.jpeg` y Renderizado

**Feature**: `003-ship-evolution` | **Date**: 2026-11-21 | **Spec**: [spec.md](../spec.md)

## 1. Archivo Fuente

- **Ruta del archivo**: `assets/naves.jpeg`
- **Dimensiones base**: 2816 px (ancho) × 1536 px (alto).
- **Formato**: JPEG RGB (fondo negro `#000000` con 3 naves alineadas horizontalmente y haces de rayos superiores).

---

## 2. Definición Canónica de Recortes por Nivel

Para aislar cada nave excluyendo los rayos decorativos superiores, el fondo y las naves vecinas, se definen los siguientes rectángulos de recorte fuente:

```javascript
const EVOLUTION_CROPS = Object.freeze([
  // Nivel 1: Nave izquierda (haz central termina en y=855)
  Object.freeze({ x: 270, y: 870, w: 410, h: 433 }),
  // Nivel 2: Nave central (haces laterales terminan en y=849)
  Object.freeze({ x: 1069, y: 798, w: 644, h: 511 }),
  // Nivel 3: Nave derecha (haz central termina en y=655, laterales en y=799)
  Object.freeze({ x: 1912, y: 670, w: 739, h: 633 })
]);
```

---

## 3. Protocolo de Renderizado sin Canvas Taint

Para evitar el error de seguridad `SecurityError` en navegadores basados en Chromium y Gecko al abrir `file://index.html`:

1. **Prohibido**:
   - `ctx.getImageData()`
   - `canvas.toDataURL()`
   - Manipulación de búferes píxel a píxel en tiempo de ejecución.
2. **Requerido**:
   - Uso de la operación acelerada por GPU `screen`:
   ```javascript
   function drawShipSprite(ctx, image, level, dx, dy, dw, dh) {
     const crop = EVOLUTION_CROPS[level - 1];
     ctx.save();
     ctx.globalCompositeOperation = 'screen';
     ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, dx, dy, dw, dh);
     ctx.restore();
   }
   ```
3. **Comportamiento del fondo**:
   - Los píxeles negros (`#000000`) del recorte resultan invisibles matemáticamente bajo la operación `'screen'`.
   - El fondo espacial del juego (`#05060f`), las estrellas y la cuadrícula cian se aprecian a través de las áreas exteriores del sprite sin artefactos.

---

## 4. Fallback y Carga Asíncrona

- `index.html` instancia `new Image()` y asigna `src = 'assets/naves.jpeg'`.
- Si la imagen aún no está cargada (`!image.complete` o `image.naturalWidth === 0`) o produce error:
  - El renderizador invoca el sprite procedural neón vectorial preexistente (`sprites.ship`).
  - La simulación del juego y las mecánicas de evolución (niveles 1, 2 y 3) continúan funcionando sin interrupción.
