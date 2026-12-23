# Inventario de assets y ledger de licencias

Actualizado: 2026-12-23 (v0.1.0, día 1)

## Assets

| ID | Archivo | Tipo | Autor | Origen | Licencia | Fecha | Notas |
|---|---|---|---|---|---|---|---|
| _(vacío)_ | | | | | | | |

No hay ningún asset externo en el proyecto. Los gráficos actuales son procedurales (Canvas 2D) y
viven en el código: `src/scenes/MenuScene.js` (cielo, estrellas, luna, montañas, árboles),
`src/scenes/ArenaScene.js` (suelo y muros) y `src/entities/Player.js` (personaje provisional
dibujado con rectángulos: haori verde, pelo oscuro y ojos según la orientación). Originales, sin
referencia a ningún fotograma del anime.

## Reglas de licencia

- Fan game no comercial. Sin anuncios, compras ni monetización.
- Prohibido usar material extraído del anime, manga o juegos oficiales.
- Cada asset nuevo debe tener autor, origen y licencia antes de entrar al repositorio.
- Si se usan nombres y personajes oficiales, el proyecto se presenta solo como fan game no oficial.

## Archivos referenciados

Ninguno. `index.html` solo carga CSS y scripts del propio proyecto; no hay fuentes, imágenes ni
audio externos, ni URLs de red.
