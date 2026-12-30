# Demon Slayer: Infinite Nightfall — guía y paquete para publicar

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

**Versión: v1.28.0 (día 40 — estilo alternativo Bestia indomable para Inosuke y selector en el menú; 484 pruebas en verde).**

Este zip contiene todo lo necesario para jugar: `index.html`, este `README.md`, `styles/`,
`src/` (45 scripts clásicos) y `assets/` (solo el inventario de assets: el arte y el audio son
procedurales). No incluye pruebas, herramientas, documentación de desarrollo, capturas ni
historial git.

## Cómo jugar

- **En una computadora de escritorio:** descomprime el zip y haz doble clic en `index.html` (Chrome, Edge o
  Firefox). No hace falta servidor ni internet.
- **En GitHub Pages:** sube el contenido de `dist/infinite-nightfall-pages/` (o descomprime este
  zip en la rama de publicación). El juego queda en la raíz del sitio.
- **En Android:** abre la URL publicada en Chrome, en **horizontal**. Los controles táctiles
  aparecen solos en la partida. Alternativa sin internet: sirve la carpeta en tu red con
  `python3 -m http.server 3000` y entra desde el teléfono a `http://IP-DE-TU-PC:3000/`.
- **Abrir `index.html` en Android desde el gestor de archivos:** no está verificado; usa la URL
  publicada o un servidor local.

**Opciones del menú:** además de modo, personaje y arena, el menú tiene **Calidad** (Alta / Media), **Táctil** (Pequeño / Normal / Grande), **Contraste alto** y **Teclas**.

**Flujo:** menú (modo, personaje y arena) → **Iniciar partida** → introducción → **Comenzar** →
oleadas con aviso previo → al subir de nivel elige **una de tres cartas** con **1/2/3**, con el
ratón o tocándola → si caes, **Reintentar** o **Volver al menú**. El botón **Entrenamiento
(maniquí)** practica sin riesgo (el maniquí nunca te mata). La **pausa** (Esc, P o botón II)
permite Continuar, Reiniciar partida o Volver al menú y recuerda las teclas.

## Controles

| Acción | Teclado | Táctil (móvil) |
|---|---|---|
| Mover | WASD o flechas | Joystick virtual izquierdo (aparece donde pones el dedo) |
| Ataque ligero (cadena de 3) | J o clic izquierdo | Botón A |
| Ataque pesado | K | Botón PES |
| Habilidad 1 / 2 | U / I | Botones H1 / H2 |
| Ultimate | O | Botón ULT |
| Esquivar (invulnerable al inicio) | Espacio | Botón ESQ |
| Guardia / parry | L o Shift | Botón GRD |
| Pausa | Esc o P | Botón II |
| Elegir carta de mejora | 1 / 2 / 3 (o Numpad) | Tocar la carta |
| Interactuar | E | — (aún sin efecto) |
| Hitboxes de depuración | H o F1 | — |

- **Guardia:** mantén pulsado L, Shift o GRD; reduce el daño y gasta una resistencia que se
  recupera (si se agota, la guardia se rompe y quedas aturdido un momento).
- **Parry:** pulsa la guardia justo antes del golpe; anula el daño y aturde al demonio. Los
  avisos (arco rojo/naranja que se llena, línea azul del hostigador) indican cuándo llega el
  golpe. Los ataques **no bloqueables** (agarre, embestida) se esquivan o se paran con parry.
- Los controles táctiles solo aparecen en pantallas táctiles y solo dentro de la partida o el
  entrenamiento. El joystick se agarra en la franja izquierda inferior; los botones están a la
  derecha. Se puede mover y pulsar un botón a la vez.
- **Remapeo de teclas (día 33):** en el menú, botón **Teclas** → elige una acción (mover arriba,
  abajo, izquierda, derecha o H1/H2/ULT) y pulsa la tecla nueva. Si la tecla ya está ocupada
  (ataque, esquiva, guardia, pausa, 1/2/3 de las cartas u otra acción) avisa y no la cambia.
  **Restablecer teclas** vuelve a WASD y U/I/O. **Esc** cancela la captura. Las flechas siguen
  moviendo mientras mover siga en WASD; al cambiar la tecla de mover, la flecha deja de moverse.
- **Tamaño táctil (día 33):** en el menú, **Táctil: Pequeño / Normal / Grande** escala el joystick
  y los botones (0,85 / 1 / 1,2). Los botones grandes siguen dentro de la pantalla, sin tapar la
  zona del personaje, y las cartas y la pausa quedan por encima del táctil.

## Modos de juego

- **Supervivencia infinita:** oleadas sin techo; al despejar la oleada 10 sale «¡HITO! LA NOCHE
  SIGUE» y la partida sigue (11, 12, 13…). La oleada 10 y cada 10 más son el encuentro de un jefe
  (Demonio de la mano en la 10, Demonio de las patas en la 20, Demonio de la tormenta en la 30;
  después se repiten). Récord: la oleada más alta.
- **Arcade:** 5 rondas con la misma semilla y curva comprimida, con el **Demonio de la mano** como
  jefe final en la ronda 5. Si superas la ronda 5 sale «¡NOCHE SUPERADA!». Récord: ganar, luego
  ronda alcanzada, luego menos tiempo y más XP.
- **Desafío:** misma partida para todos con la semilla fija `infinite-nightfall-desafio` y la curva
  de Supervivencia; récord **por personaje** (oleada, más XP, menos tiempo).
- **Entrenamiento (maniquí):** arena del Patio sin riesgo, sin nivel ni cartas; se sale por la
  pausa → Volver al menú.

El resultado muestra «Modo: … · Récord de la sesión: …» (con «¡NUEVO RÉCORD!» si superas tu
marca), tiempo, golpes, daño recibido, parrys, combo, demonios, nivel, XP, mejoras, sinergias,
personaje, arena y jefe.

## Personajes

- **Tanjiro Kamado:** equilibrado (100 PV, alcance medio, 3 golpes). Corte de Agua (H1), Danza
  del Dios del Fuego (H2) y Sol de mediodía (ULT).
- **Zenitsu Agatsuma:** velocidad explosiva (80 PV, 150 px/s, 4 golpes rápidos, daño ×0,9, parry
  corto que aturde más). Primera Forma (H1), Contraataque instantáneo (H2, solo tras esquivar o
  hacer parry) y Trueno y furia (ULT).
- **Inosuke Hashibira:** agresivo (120 PV, daño ×1,15, 5 golpes con más alcance, pesado 32, algo
  más lento). Carga bestial (H1), Desgarro doble (H2) y Frenesí de colmillos (ULT).
- **Inosuke · Bestia indomable:** estilo alternativo (130 PV, daño ×1,20, 4 golpes más lentos y
  amplios, pesado 38, parry de 150 ms). Embestida salvaje (H1), Tajo circular (H2) y Furia de
  colmillos (ULT). Se elige con «Base / Bestia indomable» bajo el personaje; sprite con hojas ámbar.

Cada habilidad gasta su enfriamiento (4-6 s en H1/H2, 25 s en la ULT) y muestra su nombre y enfriamiento en el HUD (`H1 · 4s`, `H2 · listo`, `ULT · 25s`).

## Guardado local

- Se guarda en el **almacén local del navegador** (clave `infinite-nightfall.save`, formato **v3**):
  récords por modo y de Desafío por personaje, selección (incluido estilo), desbloqueos, audio,
  accesibilidad (`ux.highContrast`, `ux.touchSize`) y teclas (`controls`). Sin cuenta, backend ni envío de datos.
- Se guarda al terminar una partida, al cambiar de modo/personaje/arena/estilo, al tocar audio o contraste y al salir.
- Los guardados antiguos (v0, v1 y v2) se **migran** solos (conservan récords, selección, audio y contraste; añaden teclas y tamaño táctil). Si está corrupto o es de una versión más nueva, se recupera con valores por defecto y un **aviso discreto**; si el almacén está bloqueado (modo privado), se juega igual **sin guardar**.
- **Borrar el progreso:** borra los datos del sitio en el navegador (o, en la consola,
  `localStorage.removeItem('infinite-nightfall.save')` y recarga).

## Audio y contraste alto

- **Audio original** con Web Audio (sin archivos). Se activa con el primer clic o toque; el menú muestra «Audio: toca la pantalla para activarlo.». En **Opciones de audio**: **Música** (60 %), **Efectos** (80 %) y **Silencio: sí/no**; se guardan.
- **Contraste alto (opcional):** botón «Contraste alto: sí/no» en el menú; sube el contraste y se guarda en v3.
- **Lector de pantalla:** `#sr-announcer` (`aria-live=polite`) anuncia oleada, vida baja, jefe, nivel y fin de partida. El lector real (TalkBack/VoiceOver) es **NV**.
- **Accesibilidad:** textos ≥ 9 px, foco visible, diálogos modales y HUD atenuado si tapa al personaje.

## Solución de problemas

- **No se oye nada:** el audio necesita un gesto (pulsa **Iniciar partida** o toca la pantalla);
  revisa **Silencio**, los deslizadores y el volumen multimedia del móvil.
- **No aparecen los controles táctiles:** solo salen en pantallas táctiles y dentro de la partida o el entrenamiento; usa **Táctil: Pequeño / Normal / Grande**.
- **Una tecla remapeada no responde:** **Teclas** → **Restablecer teclas**; **Esc** cancela.
- **No se guardan los récords o los ajustes:** modo privado o almacén bloqueado; el menú lo avisa.
- **El menú avisa de que el guardado se recuperó:** estaba corrupto o era de versión más nueva; se usaron valores por defecto.
- **Una tecla de ataque no responde:** se descarta durante las cartas; elige la carta y vuelve a pulsar.
- **La imagen se ve pequeña:** el escalado es pixel-perfect; gira a horizontal en el móvil.
- **Va lento:** cierra pestañas o actualiza el navegador; apunta a 60 FPS y baja a 30.
- **Abrir `index.html` en Android desde el gestor de archivos:** no verificado; usa la URL publicada o un servidor local.

Auditoría y plan: `docs/AUDITORIA_ENTREGA.md` y `docs/PLAN_POST_LANZAMIENTO.md` (repositorio).

## Novedades de la v1.28.0 (día 40 — estilo alternativo Bestia indomable para Inosuke y selector en el menú)

- **Inosuke · Bestia indomable:** estilo alternativo (`inosuke_bestia`): 130 PV, 70 de resistencia, 102 px/s, daño ×1,20, cadena 11/12/14/20, pesado 38, parry de 150 ms y habilidades «Embestida salvaje», «Tajo circular» y «Furia de colmillos»; selector «Base / Bestia indomable» y sprite con hojas ámbar.
- **Guardado y curvas:** `selection.style` opcional en v3; récords y Desafío igual; 20 mejoras y 8 sinergias; oleadas, escalado y jefe 20 igual. 484 pruebas en verde.

## Novedades de la v1.27.0 (día 39 — cuarta arma/estilo para Zenitsu: Dios del Trueno, selector en el menú y sinergia «Paso relámpago»)

- **Zenitsu · Dios del Trueno:** estilo alternativo (`zenitsu_rayo`): 85 PV, 55 de resistencia, 142 px/s, cadena 8/9/10/15, pesado 27, parry de 120 ms y habilidades «Corte dorado», «Guardia del trueno» y «Dios del Trueno»; sprite con hoja dorada.
- **Guardado y sinergia «Paso relámpago»:** `selection.style` opcional en v3; Viento en los talones + Ritmo cortante → +10 % velocidad de ataque y -10 % enfriamiento de esquiva. Sin cambios en oleadas, escalado ni jefe 20. 478 pruebas en verde.

## Novedades de la v1.26.0 (día 38 — modo Desafío con semilla fija, récords por personaje y sinergia «Parry maestro»)

- **Modo Desafío:** semilla fija `infinite-nightfall-desafio`; mismas oleadas y récord por personaje (Tanjiro, Zenitsu e Inosuke) en v3.
- **Sinergia «Parry maestro»:** Reflejo dorado + Contragolpe → +30 ms de parry y +25 % del primer golpe tras parry. 470 pruebas.

## Novedades de la v1.25.0 (día 37 — cierre de BUG-09 y BUG-11, rendimiento con perfil Medio en oleadas 21-30 y auditoría de file://)

- **BUG-09 y BUG-11:** cerrados y verificados (48 combinaciones de HUD del jefe sin desbordes; pulsaciones de combate durante las cartas descartadas; las teclas mantenidas no atacan).
- **Rendimiento:** Calidad Media en oleadas 21-30: 52-60 llamadas de dibujo y 60 FPS en Chrome de la nube; 463 pruebas en verde. `file://` y Android físico real: **NV**.

## Novedades de la v1.24.0 (día 36 — deuda de QA, balance del jefe 20 y la oleada 14, y lista para Android)

- **Balance:** jefe de las patas (oleada 20) con 320 PV base (877 en la oleada 20), avisos de 760/820 y 600/640 ms, fase 2 más lenta y curva de escalado algo más suave desde la oleada 14.
- **Android:** lista de comprobación en `docs/PLAYTEST.md` (repositorio). 454 pruebas en verde. Sesiones con personas y Android físico real: **NV**.

## Novedades de la v1.23.0 (día 35 — calidad visual y kit de pruebas)

- **Calidad: Alta / Media** en el menú (`ux.quality`). **Media** quita sombras, estela, ondas y destello y deja el 30 % de partículas; no cambia la partida.
- **Bot y kit de pruebas con personas:** solo en el repositorio (`docs/PLAYTEST_BOT.md`, `docs/PLAYTEST.md`).

## Novedades de la v1.22.0 (día 34 — dificultad percibida y variedad desde la oleada 20)

Desde la oleada 20 la tropa no se satura: formaciones tardías (`asedio`, `guardia`, `estela`), segunda acometida avisada y eventos de arena tardíos; `power` sube hasta 64 y se queda acotado.

**Novedades de la v1.21.0 (día 33 — accesibilidad):** remapeo de teclas, guardado v3, tamaño táctil Pequeño/Normal/Grande y lector de pantalla (428 pruebas).

**Novedades de la v1.20.0 (día 32 — S3 de QA):** oferta de 3 cartas con relleno que cura y música al quitar el silencio (419 pruebas).

**Novedades de la v1.19.0 (día 31 — arte definitivo):** sprites de arquetipos, jefes, maniquí y élite (411 pruebas).

**Novedades de la v1.18.0 (día 30 — entrega final):** auditoría, plan y paquete de entrega (402 pruebas).

**Novedades de la v1.17.0 (día 29):** documentación final y publicación (396 pruebas).

- **v1.28.0 (día 40):** estilo Bestia indomable para Inosuke y selector en el menú; 484 pruebas.
- **v1.27.0 (día 39):** estilo Dios del Trueno para Zenitsu, selector en el menú, sinergia «Paso relámpago»; 478 pruebas.
- **v1.26.0 (día 38):** modo Desafío con semilla fija y récord por personaje, sinergia «Parry maestro»; 470 pruebas.
- **v1.25.0 (día 37):** cierre de BUG-09 y BUG-11, rendimiento con perfil Medio y auditoría de `file://`; 463 pruebas.

## Versiones anteriores (resumen)

- **v1.24.0 (día 36):** jefe de las patas más justo, curva más suave y lista para Android; 454 pruebas.
- **v1.23.0 (día 35):** calidad Alta/Media, bot y kit de personas (446 pruebas).
- **v1.22.0 (día 34):** variedad desde la oleada 20: formaciones tardías, segunda acometida y eventos (435 pruebas).
- **v1.21.0 (día 33):** accesibilidad: remapeo de teclas, guardado v3, tamaño táctil y lector (428 pruebas).
- **v1.20.0 (día 32):** S3 de QA: cartas de relleno y música al quitar el silencio (419 pruebas).
- **v1.19.0 (día 31):** arte definitivo: sprites de arquetipos, jefes, maniquí y élites (411 pruebas).
- **v1.18.0 (día 30):** entrega final, auditoría y plan (402 pruebas).
- **v1.17.0 (día 29):** documentación final y publicación (396 pruebas).
