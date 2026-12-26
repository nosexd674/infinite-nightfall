# Inventario de assets y ledger de licencias

Actualizado: 2026-12-26 (v1.10.0, día 22)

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

## Notas por versión

- **v1.10.0 (día 22):** sin arte ni audio nuevos. La línea de récords del menú
  (`#menu-records`, `.menu-records`) y el aviso de guardado (`#save-note`, `.save-note`) son
  HTML + CSS del propio proyecto (`index.html`, `styles/main.css`), sin imágenes ni fuentes
  externas. Los textos de aviso («Guardado actualizado a la versión 1.», «El guardado estaba
  dañado…», etc.) están en `src/data/saveConfig.js` (`DS.SAVE_CONFIG.notices`). El guardado usa
  `localStorage` del navegador (datos del jugador, no assets). La captura
  `docs/capturas/dia22-menu-records-guardados.png` es una pantalla del propio juego en Chrome (no
  es un asset del paquete). El paquete no añade imágenes, fuentes ni audio.
- **v1.9.0 (día 21):** sin arte ni audio nuevos. El selector de modo del menú
  (`#mode-select`, botones `.mode-btn`), la descripción del modo (`#mode-desc`), la línea de modo
  y récord del resultado (`#result-mode`) y el botón «Reiniciar partida» de la pausa
  (`#btn-pause-restart`) son HTML + CSS del propio proyecto (`index.html`, `styles/main.css`), sin
  imágenes ni fuentes externas. Los textos nuevos («Ronda n/5», «Modo: …», «Récord de la sesión: …»,
  «¡NUEVO RÉCORD!», «¡NOCHE SUPERADA!» del final de Arcade) son cadenas del código
  (`src/data/modeConfig.js`, `src/systems/ModeRecords.js`, `src/scenes/RunScene.js`,
  `src/ui/Screens.js`). La captura `docs/capturas/dia21-arcade-resultado.png` es una pantalla del
  propio juego en Chrome (no es un asset del paquete). El paquete no añade imágenes, fuentes ni
  audio.
- **v1.4.0 (día 16):** sin arte ni audio nuevos: los personajes (Tanjiro, Zenitsu e Inosuke) se
  dibujan con primitivas de Canvas en `Player.draw` (haori verde; haori amarillo con triángulos;
  torso desnudo, máscara de jabalí y dos espadas) y la vista previa del menú usa el mismo dibujo
  sobre un lienzo de 40×40. Textos nuevos: selector del menú, «PV … · Vel … · Daño ×… · Cadena …
  golpes», «Personaje: …» en el resultado y la tarjeta de cada personaje. Las capturas
  `docs/capturas/dia16-menu-personajes.png` y `docs/capturas/dia16-zenitsu-oleada2.png` son
  pantallas del propio juego en Chrome (no son assets del paquete). El paquete no añade imágenes,
  fuentes ni audio.
- **v1.3.0 (día 15):** sin arte nuevo ni archivos de imagen: el jefe «Demonio de la mano» se dibuja
  en el momento con Canvas (`Boss.draw`, igual que los demonios; sin recursos externos). Textos
  nuevos del HUD: «DEMONIO DE LA MANO · FASE 2», «BARRIDO», «¡AGARRE! ESQUIVA O PARRY», «¡FASE 2!»,
  «¡JEFE DERROTADO!», «Oleada 10/10 · JEFE», y la línea del resultado «Jefe: …». La captura
  `docs/capturas/dia15-jefe-fase2.png` es una pantalla del propio juego en Chrome (no es un asset
  del paquete). El paquete no añade imágenes, fuentes ni audio.
- **v1.2.0 (día 14):** sin arte nuevo. El escalado (`scalingConfig.js`, `LevelScaling.js`) no
  dibuja nada; el HUD usa el mismo texto de siempre («Oleada n/10» / «Oleada n · sin techo») y la
  captura `docs/capturas/dia14-oleada11.png` es una pantalla del propio juego en Chrome (no es un
  asset del paquete). El paquete no añade imágenes, fuentes ni audio.
- **v1.1.0 (día 13):** sin arte nuevo. El director de oleadas no dibuja nada (solo datos y lógica);
  el HUD y el resultado usan el texto de siempre («Oleada n/10», «Las diez oleadas han caído…»,
  «… en la oleada n de 10.»). El paquete no añade imágenes, fuentes ni audio.
- **v1.0.0 (día 12):** sin arte nuevo. La coordinación no dibuja nada propio; la marca «…» de los
  enemigos que esperan turno y el texto de depuración del coordinador se dibujan con `fillText` de
  Canvas y la fuente del sistema (monoespaciada en negrita 8 px), igual que el «?» y el «!». El
  paquete no añade imágenes, fuentes ni audio.
- **v0.9.0 (día 11):** sin arte nuevo. La línea de visión y los obstáculos de datos
  (`arena.obstacles`, hoy vacía) no dibujan nada; la marca «?» de los enemigos que han perdido al
  jugador y el texto de depuración se dibujan con `fillText` de Canvas y la fuente del sistema
  (monoespaciada en negrita 8 px), igual que los números de daño y el «!» del hostigador. El
  paquete no añade imágenes, fuentes ni audio.

- **v1.5.0 (día 17):** sin arte nuevo. Las habilidades H1/H2/ULT se dibujan en el momento con
  primitivas de Canvas (`ArenaScene._drawSkill`, reutilizado por `RunScene`): arcos delante en
  las direccionales, anillos en las de área, radios giratorios en el giro y puntos de estela en
  las embestidas, con los colores `#57b7e8` (Tanjiro, agua), `#ffe24a` (Zenitsu, rayo) y
  `#9be36a` (Inosuke, verde bestial). El nombre de la habilidad sobre el personaje usa el
  `fillText` y la fuente del sistema del feedback existente; los chips del HUD (`H1`, `H2`,
  `ULT`) son texto y CSS. El paquete no añade imágenes, fuentes ni audio.

- **v1.6.0 (día 18):** sin arte nuevo. Las columnas del Templo de la Niebla y el suelo/tejado
  verdemar se dibujan en el momento con `fillRect` de Canvas (`RunScene.render` → `a.theme`,
  `a.obstacles`); el Patio conserva su tema. El selector de arena del menú, el aviso del evento del
  HUD (`EVENTO: … · EN CAMINO` / `ACTIVO`) y la línea «Arena: …» del resultado son texto y CSS. La
  captura `docs/capturas/dia18-templo-evento.png` es una pantalla del propio juego en Chrome (no es
  un asset del paquete). El paquete no añade imágenes, fuentes ni audio.

- **v1.7.0 (día 19):** sin arte nuevo. El emboscador, el controlador y el apoyo se dibujan en el
  momento con primitivas de Canvas (`Enemy.draw`, ramas `cfg.shape === 'ambusher' | 'controller' |
  'support'` con los colores de `src/data/enemyConfig.js`; silueta encapuchada y arco de aviso,
  orbe violeta cardinal y haz verde con «+» de cura), y la élite añade un **aura dorada** (`EL.aura`
  `#ffd75a`) y el sufijo «· ÉLITE». El chip `#hud-status` («RALENTIZADO · Ns»), el anillo violeta
  del jugador ralentizado y la nota de controles son texto/Canvas/CSS. Las capturas
  `docs/capturas/dia19-controlador-ralentizado.png` y `docs/capturas/dia19-elite-oleada5.png` son
  pantallas del propio juego en Chrome (no son assets del paquete). El paquete no añade imágenes,
  fuentes ni audio.

- **v1.8.0 (día 20):** sin arte nuevo. El Demonio de las patas y el Demonio de la tormenta se
  dibujan en el momento con primitivas de Canvas (`Boss.draw` → `_drawPatas` / `_drawTormenta`,
  según `cfg.shape`, con los colores de `src/data/bossConfig.js`: patas y placas verdemar con
  pinzas, manto morado con núcleo y chispas; fase 2 con paleta propia), igual que el Demonio de
  la mano (que conserva su dibujo). Las cajas de ataque (pinza en cruz, carril de la embestida,
  onda cuadrada), las líneas punteadas de puntería y los orbes en vuelo son `fillRect`/`strokeRect`
  de Canvas. Las capturas `docs/capturas/dia20-patas-embestida.png` y
  `docs/capturas/dia20-tormenta-orbe.png` son pantallas del propio juego en Chrome (no son assets
  del paquete). El paquete no añade imágenes, fuentes ni audio.

## Archivos referenciados

Ninguno. `index.html` solo carga CSS y scripts del propio proyecto; no hay fuentes, imágenes ni
audio externos, ni URLs de red.
