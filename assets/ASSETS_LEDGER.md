# Inventario de assets y ledger de licencias

Actualizado: 2026-12-24 (v0.8.0, día 10)

## Assets

| ID | Archivo | Tipo | Autor | Origen | Licencia | Fecha | Notas |
|---|---|---|---|---|---|---|---|
| _(vacío)_ | | | | | | | |

No hay ningún asset externo en el proyecto. La pantalla de cartas de mejora (con la etiqueta de
sinergia `.card-syn` del día 9), el HUD de nivel y la línea de sinergias del resultado son
HTML + CSS del propio proyecto (`index.html`, `styles/main.css`), sin imágenes ni
fuentes externas. El hostigador del día 10 (cuerpo, línea de tiro, punto de mira y dardos) se
dibuja con Canvas en `src/entities/Enemy.js`, igual que el acechador y el bruto; sus colores
están en `enemyConfig.js` (paleta propia, sin recursos de terceros). Los gráficos actuales son procedurales (Canvas 2D) y
viven en el código: `src/scenes/MenuScene.js` (cielo, estrellas, luna, montañas, árboles),
`src/scenes/ArenaScene.js` (suelo, muros, corte de espada en arco, números de daño y cajas de
depuración), `src/entities/Player.js` (personaje provisional dibujado con rectángulos: haori verde,
pelo oscuro y ojos según la orientación) y `src/entities/TrainingDummy.js` (maniquí provisional de
rectángulos: cuerpo claro, soporte oscuro y cabeza con cinta; parpadea en blanco al recibir, dibuja
el arco de aviso y las estrellas de aturdimiento). Los efectos de defensa (escudo de guardia,
estela de la esquiva, estrellas de aturdimiento del jugador y avisos flotantes) también son
primitivas de Canvas en `src/scenes/ArenaScene.js`. Los enemigos (`src/entities/Enemy.js`: cuerpo,
hombros, cuernos, ojos, garras, marca en el suelo, arco de aviso, barra de vida y estrellas) y los
efectos del slice (`src/systems/Effects.js`: estela de la katana, onda de agua, estallido de fuego,
chispas y partículas) son igualmente formas y colores dibujados con Canvas. Originales, sin
referencia a ningún fotograma del anime.

## Reglas de licencia

- Fan game no comercial. Sin anuncios, compras ni monetización.
- Prohibido usar material extraído del anime, manga o juegos oficiales.
- Cada asset nuevo debe tener autor, origen y licencia antes de entrar al repositorio.
- Si se usan nombres y personajes oficiales, el proyecto se presenta solo como fan game no oficial.

## Archivos referenciados

Ninguno. `index.html` solo carga CSS y scripts del propio proyecto; no hay fuentes, imágenes ni
audio externos, ni URLs de red.
