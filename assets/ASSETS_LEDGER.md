# Inventario de assets y ledger de licencias

Actualizado: 2027-01-02 (v1.37.0, día 49)

## Assets

| ID | Archivo | Tipo | Autor | Origen | Licencia | Fecha | Notas |
|---|---|---|---|---|---|---|---|
| `sprite.player.tanjiro` | `src/systems/Sprites.js` + `src/data/spriteConfig.js` (sin archivo de imagen) | spritesheet procedural (7 animaciones × 4 direcciones) | Proyecto (arte original de Buffy para el proyecto) | Código propio: `paintHumanoid`/`paintWeapon`; fotograma 16×20 | Original del proyecto (fan game no comercial); no derivado de material oficial | 2026-12-26 | Día 23. Colores de `src/data/palette.js` |
| `sprite.player.zenitsu` | ídem | spritesheet procedural (7 × 4) | Proyecto (Buffy) | `paintHumanoid`/`paintWeapon` (haori con triángulos, pelo con puntas) | Original del proyecto | 2026-12-26 | Día 23 |
| `sprite.player.inosuke` | ídem | spritesheet procedural (7 × 4) | Proyecto (Buffy) | `paintHumanoid`/`paintWeapon` (máscara de jabalí, dos espadas) | Original del proyecto | 2026-12-26 | Día 23 |
| `sprite.player.mitsuri` | ídem | spritesheet procedural (7 × 4) | Proyecto (Buffy) | `paintHumanoid`/`paintWeapon` (haori blanco, pelo rosa con puntas verdes, látigo rosa) | Original del proyecto | 2026-12-31 | Día 42. Colores `mitsuri.*` de `src/data/palette.js` |
| `sprite.player.mitsuri_petalos` | ídem | spritesheet procedural (7 × 4) | Proyecto (Buffy) | `paintHumanoid`/`paintWeapon` (haori rosa floral, brillo de pétalos, pelo rosa con puntas verdes, látigo floral) | Original del proyecto | 2026-12-31 | Día 43. Colores `mitsuri.petalo`, `mitsuri.petalo2` y `mitsuri.latigo` de `src/data/palette.js` |
| `sprite.enemy.stalker` | `src/systems/Sprites.js` + `spriteConfig.js` | spritesheet procedural (6 animaciones × 4 direcciones, 20×22) | Proyecto (Buffy) | `paintStalker` | Original del proyecto | 2026-12-26 | Día 23 |
| `sprite.enemy.brute` | ídem | spritesheet procedural (6 × 4, 28×30) | Proyecto (Buffy) | `paintBrute` | Original del proyecto | 2026-12-26 | Día 23 |
| `sprite.enemy.harrier` | ídem | spritesheet procedural (6 × 4, 20×22) | Proyecto (Buffy) | `paintHarrier` | Original del proyecto | 2026-12-26 | Día 23 |
| `sprite.enemy.ambusher` | `src/systems/Sprites.js` + `spriteConfig.js` | spritesheet procedural (6 animaciones × 4 direcciones, 20×22) | Proyecto (Buffy) | `paintAmbusher` | Original del proyecto | 2026-12-29 | Día 31. Colores `enemy.ambusher.*` de `src/data/palette.js` |
| `sprite.enemy.controller` | ídem | spritesheet procedural (6 × 4, 22×24) | Proyecto (Buffy) | `paintController` (túnica y bastón con orbe) | Original del proyecto | 2026-12-29 | Día 31. Colores `enemy.controller.*` |
| `sprite.enemy.support` | ídem | spritesheet procedural (6 × 4, 22×24) | Proyecto (Buffy) | `paintSupport` (túnica flotante, halo y talismán) | Original del proyecto | 2026-12-29 | Día 31. Colores `enemy.support.*` |
| `elite.crown` | ídem | superposición procedural por fotograma (`eliteRuns`) | Proyecto (Buffy) | `paintElite` (corona dorada encima de la cabeza) | Original del proyecto | 2026-12-29 | Día 31. Colores `vfx.gold` y `vfx.fireHi`; se activa con `opts.elite` |
| `sprite.boss.mano` | ídem | spritesheet procedural (6 × 4, 64×64) | Proyecto (Buffy) | `paintMano` (fase 1 `mano` y fase 2 `mano2`) | Original del proyecto | 2026-12-29 | Día 31. Colores `boss.mano.*` y `boss.mano2.*` |
| `sprite.boss.patas` | ídem | spritesheet procedural (6 × 4, 68×54) | Proyecto (Buffy) | `paintPatas` (fase 1 `patas` y fase 2 `patas2`) | Original del proyecto | 2026-12-29 | Día 31. Colores `boss.patas.*` y `boss.patas2.*` |
| `sprite.boss.tormenta` | ídem | spritesheet procedural (6 × 4, 52×66) | Proyecto (Buffy) | `paintTormenta` (fase 1 `tormenta` y fase 2 `tormenta2`) | Original del proyecto | 2026-12-29 | Día 31. Colores `boss.tormenta.*` y `boss.tormenta2.*` |
| `sprite.dummy` | ídem | spritesheet procedural (4 animaciones × 4 direcciones, 24×28) | Proyecto (Buffy) | `paintDummy` (poste, paja, cuerdas, cabeza y diana) | Original del proyecto | 2026-12-29 | Día 31. Colores `dummy.*` |

No hay ninguna imagen ni audio externos: los «archivos» de la tabla son código propio que genera los
fotogramas en memoria (no hay PNG en el repositorio ni en el paquete). Autor: el proyecto (Buffy como
agente de desarrollo). Licencia: arte original del proyecto para este fan game no comercial; ninguna
referencia a fotogramas del anime, manga o juegos oficiales.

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

- **v1.11.0 (día 23):** **arte final inicial**. Sprites originales procedurales en `src/systems/Sprites.js` (con datos en `src/data/spriteConfig.js`): jugador Tanjiro/Zenitsu/Inosuke (reposo, correr ×4 direcciones, ataque ×3, esquiva, guardia, parry, daño) y enemigos principales acechador, bruto y hostigador (reposo, correr, aviso, golpe, aturdido, muerte). Sin archivos de imagen: se genera todo con rectángulos de Canvas y la paleta `src/data/palette.js` (tabla en `docs/PALETA.md`). VFX nuevos en `src/systems/Effects.js` (estela, impactos, parry, anillo de muerte) y avisos en `src/entities/Enemy.js` con colores de paleta. **Pendiente (NV, no hecho):** jefes (mano, patas, tormenta), maniquí, arquetipos nuevos del día 19 (emboscador, controlador, apoyo) y élites conservan su dibujo provisional por rectángulos; no hay audio. La captura `docs/capturas/dia23-arte-en-partida.png` es una pantalla del propio juego en Chrome (no es un asset del paquete). El paquete no añade imágenes, fuentes ni audio.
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

- **v1.15.0 (día 27):** **sin cambios de assets**. Día de optimización: solo cambia código (`src/ui/Screens.js`, `src/scenes/ArenaScene.js`, `src/scenes/RunScene.js`, `src/entities/Enemy.js`), pruebas (`tests/perf.test.js`), herramientas de medición (`tools/perf/`, `docs/PERF.md`, `docs/perf/`) y documentos. El arte y el audio siguen siendo procedurales y no hay recursos nuevos; las capturas `docs/capturas/dia27-optimizacion-*.png` son pantallas del propio juego y no van en el paquete.

- **v1.14.0 (día 26):** **sin cambios de assets**. Día de QA de regresión: solo cambia código (`src/scenes/RunScene.js`, `src/main.js`), pruebas (`tests/qa.test.js`) y documentos. No hay imágenes, fuentes, audio ni recursos nuevos; las capturas `docs/capturas/dia26-qa-*.png` son pantallas del propio juego y no van en el paquete.

- **v1.13.0 (día 25):** **sin cambios de assets**. Día de balance: solo se añaden documentos (`docs/BALANCE.md`), mediciones (`docs/balance/`) y herramientas de desarrollo (`tools/balance/`), que no van en el paquete; el único cambio de datos es la curación de la mejora «Sed de sangre» (`src/data/progressionConfig.js`, +2 → +1 PV por baja). No hay imágenes, fuentes, audio ni recursos nuevos.

- **v1.12.0 (día 24):** **audio original nuevo, sin archivos**. Todos los sonidos se sintetizan en
  el navegador con Web Audio a partir de `src/data/audioConfig.js` (`DS.AUDIO_CONFIG`) y
  `src/systems/Audio.js` (`DS.Audio`): 15 efectos (ataque ligero y pesado, habilidad, impacto e
  impacto pesado, parry, esquiva, guardia, daño, muerte de enemigo, aviso de ataque, nivel/mejora,
  jefe, selección de menú y oleada) y 2 pistas de música en bucle («Noche de la Mariposa» para el
  menú y «Filo en la Niebla» para la partida), compuestas para este proyecto por el agente Buffy
  (notas MIDI y recetas de síntesis escritas a mano; sin muestras, sin melodías de terceros, nada
  del anime ni de juegos oficiales). **Autor:** equipo del proyecto (Buffy). **Origen:** código
  propio. **Licencia:** la del proyecto (fan game no comercial). No se añaden archivos de audio al
  paquete (`assets/` sigue vacía); el paquete no hace peticiones de red.

## Archivos referenciados

Ninguno. `index.html` solo carga CSS y scripts del propio proyecto; no hay fuentes, imágenes ni
audio externos (el audio se sintetiza con Web Audio), ni URLs de red.

- **v1.16.0 (día 28):** **sin cambios de assets**. Día de accesibilidad y UX: solo cambia código (`index.html`, `styles/main.css`, `src/ui/Screens.js`, `src/main.js`, `src/scenes/RunScene.js`, `src/systems/Save.js`, `src/systems/SessionFlow.js`, `src/data/saveConfig.js`), pruebas (`tests/ux.test.js`) y documentos. No hay imágenes, fuentes, audio ni recursos nuevos; las capturas `docs/capturas/dia28-ux-*.png` son pantallas del propio juego y no van en el paquete. El guardado v2 añade el campo opcional `ux` (contraste alto) sin recursos externos.

- **v1.17.0 (día 29):** **sin cambios de assets**. Día de documentación final y publicación: solo cambian documentos (`README.md`, `docs/README_PACKAGE.md`, `docs/PUBLICACION_PAGES.md`, `CONTEXTO.md`, `docs/CHECKPOINT.md`, `docs/CHANGELOG.md`, `docs/GDD.md`, `docs/DECISIONES.md`, `docs/PLAN_PRIMEROS_3_DIAS.md`), pruebas (`tests/docs.test.js` y la versión 1.17.0 en las pruebas existentes), la versión en `src/data/config.js` y `package.json`, y el zip regenerado. No hay imágenes, fuentes, audio ni recursos nuevos; las capturas `docs/capturas/dia29-publicacion-*.png` son pantallas del propio juego y no van en el paquete. `assets/` sigue vacía de recursos y el paquete no hace peticiones de red.

- **v1.18.0 (día 30):** **sin cambios de assets**. Día de entrega final y auditoría: solo cambian documentos (`docs/AUDITORIA_ENTREGA.md`, `docs/PLAN_POST_LANZAMIENTO.md`, `README.md`, `docs/README_PACKAGE.md`, `docs/PUBLICACION_PAGES.md`, `CONTEXTO.md`, `docs/CHECKPOINT.md`, `docs/CHANGELOG.md`, `docs/GDD.md`, `docs/DECISIONES.md`, `docs/PLAN_PRIMEROS_3_DIAS.md`), pruebas (`tests/entrega.test.js`, `tests/docs.test.js` y la versión 1.18.0 en las pruebas existentes), la versión en `src/data/config.js` y `package.json`, y el zip regenerado. No hay imágenes, fuentes, audio ni recursos nuevos; las capturas `docs/capturas/dia30-entrega-*.png` son pantallas del propio juego y no van en el paquete. `assets/` sigue vacía de recursos y el paquete no hace peticiones de red.

- **v1.19.0 (día 31):** **arte definitivo con la misma tubería de sprites** (`src/systems/Sprites.js` + `src/data/spriteConfig.js` + paleta en `src/data/palette.js`, tabla en `docs/PALETA.md`). Sprites animados originales de los arquetipos nuevos **emboscador**, **controlador** y **apoyo** (6 animaciones × 4 direcciones), de los tres jefes **mano**, **patas** y **tormenta** en **fase 1 y fase 2** (`mano`/`mano2`, `patas`/`patas2`, `tormenta`/`tormenta2`; 6 animaciones × 4 direcciones, fotogramas 64×64, 68×54 y 52×66), del **maniquí** de entrenamiento (4 animaciones × 4 direcciones) y **corona dorada** de las variantes **élite** (`eliteRuns` por fotograma, `opts.elite`; también sobre los enemigos principales). `Enemy.draw`, `Boss.draw` (`spriteId` y `getSpriteState`) y `TrainingDummy.draw` usan la hoja con reserva de rectángulos si no hay `DS.Sprites`; todos los colores nuevos están en la paleta y los sprites nuevos no añaden archivos: `assets/` sigue sin imágenes ni audio y el paquete no hace peticiones de red. Las capturas `docs/capturas/dia31-arte-*.png` son pantallas del propio juego (Chrome de la nube; las de arquetipos y jefes son el canvas del juego con `DS.Sprites.draw`) y no van en el paquete. **NV:** Android físico, `file://`, sensación real de juego y escucha real del audio.
- **v1.22.0 (día 34):** **sin cambios de assets** (dificultad percibida y variedad desde la oleada 20: formaciones tardías, segunda acometida y eventos de arena en datos y código; sin imágenes ni sonidos nuevos)
- **v1.21.0 (día 33):** **sin cambios de assets** (accesibilidad: remapeo de teclas, tamaño táctil y lector de pantalla; sin imágenes ni sonidos nuevos)

**v1.20.0 (día 32):** **sin cambios de assets**. Día de cierre de los S3 de QA: no hay sprites, paleta ni audio nuevos; las cartas de relleno (`venda_campo`, `balsamo_hierbas`) son datos en `src/data/progressionConfig.js` y textos del juego, sin recursos nuevos. `assets/` sigue sin imágenes ni audio.


- **v1.23.0 (día 35):** **sin cambios de assets**. Día de calidad visual, bot de simulación y kit de pruebas: solo cambia código (`src/data/config.js`, `src/systems/Effects.js`, `src/systems/Save.js`, `src/systems/SessionFlow.js`, `src/ui/Screens.js`, `src/main.js`, `src/scenes/RunScene.js`, `src/scenes/ArenaScene.js`, `src/entities/Player.js`, `src/entities/Enemy.js`, `src/entities/Boss.js`, `src/entities/TrainingDummy.js`, `index.html`), herramientas fuera del paquete (`tools/sim/sim-bot.js`), pruebas (`tests/quality.test.js`, `tests/simbot.test.js` y ajustes en `tests/acc.test.js`, `tests/ux.test.js`, `tests/save.test.js`) y documentos (`docs/PLAYTEST.md`, `docs/PLAYTEST_BOT.md`, `docs/sim/informe-bot-dia35.json`, capturas `docs/capturas/dia35-*.png`, que no van en el zip). No hay imágenes, fuentes, audio ni recursos nuevos; el arte y el audio siguen siendo procedurales y el paquete no hace peticiones de red.

- **v1.24.0 (día 36):** **sin cambios de assets**. Día de deuda de QA (BUG-04 y BUG-10 revisados), balance con el bot (curva de escalado y jefe de las patas) y lista para Android físico: cambian solo datos de balance (`src/data/scalingConfig.js`, `src/data/bossConfig.js`), la versión (`src/data/config.js`, `package.json`), herramientas (`tools/sim/sim-bot.js` con `meta.rules`, `tools/sim/run-suite.js`), pruebas (`tests/day36.test.js` y ajustes en `tests/boss.test.js`, `tests/bosses.test.js`, `tests/simbot.test.js` y pruebas de versión/documentos) y documentos (`docs/QA.md`, `docs/DECISIONES.md`, `docs/CHANGELOG.md`, `docs/BALANCE.md`, `docs/balance/curvas.md`, `docs/GDD.md`, `docs/PERF.md`, `docs/PLAYTEST.md`, `docs/PLAYTEST_BOT.md`, `docs/sim/informe-bot-dia36-*.json`, `docs/capturas/dia36-*.png`, `README.md`, `CONTEXTO.md` y planes). No hay imágenes, fuentes, audio ni recursos nuevos; el arte y el audio siguen siendo procedurales y el paquete no hace peticiones de red.


- **v1.25.0 (día 37):** **sin cambios de assets**. Día de cierre de BUG-09 y BUG-11, rendimiento con perfil Medio en oleadas 21-30 y auditoría de `file://`: cambian solo `src/data/config.js` (versión), `package.json`, `styles/main.css` (`overflow: hidden` defensivo en `.hud-dummy.is-boss`), pruebas (`tests/day37.test.js` y ajustes de versión/documentos), documentos y herramientas de medición en `docs/perf/` (fuera del zip). No hay imágenes, fuentes, audio ni recursos nuevos; `assets/` sigue sin recursos y el paquete no hace peticiones de red.


- **v1.29.0 (día 41):** **sin cambios de assets** (el sprite `tanjiro_sol` es arte procedural por código; cambian datos y lógica de `src/`). Día del estilo alternativo Marca solar para Tanjiro y selector en el menú.
- **v1.30.0 (día 42):** **sin cambios de assets** (el sprite `mitsuri` es arte procedural por código; cambian datos y lógica de `src/`). Día del cuarto personaje jugable Mitsuri Kanroji, solo con estilo base.
- **v1.31.0 (día 43):** **sin cambios de assets** (el sprite `mitsuri_petalos` es arte procedural por código; cambian datos y lógica de `src/`). Día del estilo alternativo «Pétalos de amor» para Mitsuri y de la comparación de los 8 estilos.
- - **v1.37.0 (día 49):** **sin cambios de assets** (modo Práctica y resultado usan los sprites y el audio existentes).
**v1.36.0 (día 48):** **sin cambios de assets** (la auditoría y la deuda de QA cambian `styles/main.css` y `src/ui/Screens.js`, sin imágenes ni sonido). Día de la carta compacta y del HUD oculto al elegir.
- **v1.35.0 (día 47):** **sin cambios de assets** (la mejora 22 es un dato en `src/data/progressionConfig.js` y el aviso de carta reutiliza `.card-syn` con una clase de color en `styles/main.css`, sin imágenes). Día de «Estilo depurado».
- **v1.34.0 (día 46):** **sin cambios de assets** (las tres sinergias de estilo son datos en `src/data/progressionConfig.js`; HUD y cartas ya eran HTML/CSS sin imágenes). Día de «Trueno implacable», «Cuerpo indomable» y «Jardín de pétalos».
- **v1.33.0 (día 45):** **sin cambios de assets** (la sinergia y la mejora son datos y lógica de `src/`; el chip `#hud-synergy` es HTML/CSS sin imágenes). Día de la sinergia «Amanecer del cazador» y la mejora «Pulso firme».
- **v1.32.0 (día 44):** **sin cambios de assets** (el Santuario de las Brasas y el evento Brasa viva usan dibujo procedural y colores de datos en `src/data/arenaConfig.js`). Día del modo Cacería.
- **v1.28.0 (día 40):** **sin cambios de assets** (el sprite `inosuke_bestia` es arte procedural por código; cambian datos y lógica de `src/`). Día del estilo alternativo Bestia indomable para Inosuke y selector en el menú.
- **v1.27.0 (día 39):** **sin cambios de assets** (el sprite `zenitsu_trueno` es arte procedural por código; cambian datos y lógica de `src/`). Día del estilo Dios del Trueno para Zenitsu, selector en el menú y sinergia «Paso relámpago».
- **v1.26.0 (día 38):** **sin cambios de assets**. Día del modo Desafío con semilla fija, récords por personaje y sinergia «Parry maestro»: cambian solo datos y lógica (`src/data/modeConfig.js`, `src/data/progressionConfig.js`, `src/systems/ModeRecords.js`, `src/systems/SessionFlow.js`, `src/ui/Screens.js`, `src/data/config.js`), la versión (`package.json`), pruebas (`tests/day38.test.js` y ajustes de versión/documentos) y documentos (`docs/DECISIONES.md`, `docs/BALANCE.md`, `docs/balance/curvas.md`, `docs/CHANGELOG.md`, `docs/GDD.md`, `docs/CHECKPOINT.md`, planes, README, README_PACKAGE, PUBLICACION_PAGES, AUDITORIA_ENTREGA, CONTEXTO, capturas `docs/capturas/dia38-*.png`, fuera del zip). No hay imágenes, fuentes, audio ni recursos nuevos; `assets/` sigue sin recursos y el paquete no hace peticiones de red.
- **v1.38.0 (día 50):** **sin cambios de assets** (selector de oleada y botón de salida en UI; arte y audio procedurales sin cambios).
- **v1.39.0 (día 51):** **sin cambios de assets** (atajos de Práctica en UI; arte y audio procedurales sin cambios).
- **v1.40.0 (día 52):** **sin cambios de assets** (indicador de cola en UI; arte y audio procedurales sin cambios).
- **v1.41.0 (día 53):** **sin cambios de assets** (accesibilidad, avisos y textos; arte y audio procedurales sin cambios).
- **v1.42.0 (día 54):** **sin cambios de assets** (accesibilidad de menú, Teclas y resultado; avisos de estado; arte y audio procedurales sin cambios).
- **v1.43.0 (día 55):** **sin cambios de assets** (accesibilidad de intro, cartas y entrenamiento; contraste de foco; arte y audio procedurales sin cambios).
- **v1.44.0 (día 56):** **sin cambios de assets** (pista de giro en HTML/CSS; arte y audio procedurales sin cambios).
- **v1.45.0 (día 57):** **sin cambios de assets** (botón de pausa táctil en HTML/CSS/JS; arte y audio procedurales sin cambios).
