# Demon Slayer: Infinite Nightfall — guía y paquete para publicar

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

**Versión: v1.26.0 (día 38 — modo Desafío con semilla fija y récords por personaje, y sinergia «Parry maestro»; 470 pruebas en verde).**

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

Cada habilidad gasta su enfriamiento (4-6 s en H1/H2, 25 s en la ULT), muestra su nombre al
lanzarla y el enfriamiento en el HUD (`H1 · 4s`, `H2 · listo`, `ULT · 25s`).

## Guardado local

- Se guarda en el **almacén local del navegador** (clave `infinite-nightfall.save`, versión 2):
  récords por modo, modo/personaje/arena elegidos, desbloqueos, ajustes de audio (música, efectos,
  silencio), accesibilidad (`ux.highContrast` y `ux.touchSize`) y remapeo de teclas (`controls`).
  Formato **v3** (también guarda los récords de Desafío por personaje). Sin cuenta, backend ni envío de datos.
- Se guarda al terminar una partida, al cambiar de modo/personaje/arena, al tocar audio o contraste y al salir.
- Los guardados antiguos (v0, v1 y v2) se **migran** solos (conservan récords, selección, audio y contraste alto; añaden las teclas y el tamaño táctil por defecto). Si el guardado está corrupto, incompleto o
  es de una versión más nueva, se recupera con valores por defecto y un **aviso discreto** en el
  menú. Si el almacén está lleno o bloqueado (modo privado), se juega igual **sin guardar** y se
  avisa una vez.
- **Borrar el progreso:** borra los datos del sitio en el navegador (o, en la consola,
  `localStorage.removeItem('infinite-nightfall.save')` y recarga).

## Audio y contraste alto

- **Audio original** sintetizado con Web Audio (sin archivos de sonido). El navegador exige un
  gesto: el audio se activa con el primer clic o toque (por ejemplo, **Iniciar partida**). El menú
  muestra «Audio: toca la pantalla para activarlo.».
- En **Opciones de audio** (menú): deslizadores de **Música** (60 % por defecto) y **Efectos**
  (80 %), y botón **Silencio: sí/no**. Se guardan.
- **Contraste alto (opcional):** botón «Contraste alto: sí/no» en el menú, con texto de ayuda.
  Sube el contraste de colores, bordes y foco (también en los botones de teclas, el tamaño táctil
  y los controles táctiles) y se guarda en el guardado v3.
- **Lector de pantalla:** una región discreta (`#sr-announcer`, `role=status`, `aria-live=polite`)
  anuncia **solo estados importantes**: oleada o ronda nueva, vida baja (al cruzar el 25 %, una vez
  y se rearma al recuperarse), aparición de jefe y cambio de fase, subida de nivel con cartas y
  fin de la partida (derrota o victoria). Los textos que cambian cada fotograma (FPS, combo, reloj,
  objetivo) no son regiones vivas: no hay ruido de fondo.
- **Accesibilidad:** ningún texto baja de 9 px; el foco es visible; la intro, la pausa, las cartas
  y el resultado son diálogos modales con foco automático; la pausa recuerda las teclas; el HUD se
  atenúa si el personaje queda debajo y el panel del jefe se oculta en pantallas estrechas.
  El lector de pantalla real (TalkBack/VoiceOver) no se ha podido probar en la nube (NV).

## Solución de problemas

- **No se oye nada:** el audio necesita un gesto (pulsa **Iniciar partida** o toca la pantalla);
  revisa **Silencio**, los deslizadores y el volumen multimedia del móvil.
- **No aparecen los controles táctiles:** solo salen en pantallas táctiles y dentro de la partida
  o el entrenamiento. Si te parecen pequeños o grandes, cambia **Táctil: Pequeño / Normal / Grande**
  en el menú.
- **Una tecla remapeada no responde:** en el menú, **Teclas** → **Restablecer teclas**; o pulsa
  **Esc** durante la captura para cancelar.
- **No se guardan los récords o los ajustes:** modo privado/incógnito o almacén bloqueado; se
  juega en memoria y el menú lo avisa.
- **El menú avisa de que el guardado se recuperó:** estaba corrupto o era de una versión más
  nueva; se usaron valores por defecto.
- **Una tecla de ataque no responde:** si se pulsó durante la oferta de cartas se descarta a
  propósito; elige la carta y vuelve a pulsar.
- **La imagen se ve pequeña o descentrada:** el escalado es pixel-perfect; por debajo de 384 px de
  ancho el ajuste no es entero (a propósito). En el móvil, gira a horizontal.
- **Va lento:** cierra otras pestañas o usa un navegador actualizado; el juego apunta a 60 FPS y
  se degrada a 30 FPS sin romper la simulación.
- **Abrir `index.html` en Android desde el gestor de archivos:** no está verificado; usa la URL
  publicada o un servidor local.

Auditoría y plan están en `docs/AUDITORIA_ENTREGA.md` y `docs/PLAN_POST_LANZAMIENTO.md` (repositorio, fuera del zip).

## Novedades de la v1.26.0 (día 38 — modo Desafío con semilla fija, récords por personaje y sinergia «Parry maestro»)

- **Modo Desafío:** semilla fija `infinite-nightfall-desafio`; mismas oleadas para todos, con récord propio por personaje (Tanjiro, Zenitsu e Inosuke) en el guardado v3.
- **Sinergia «Parry maestro»:** Reflejo dorado + Contragolpe → +30 ms de parry y +25 % de daño del primer golpe tras un parry. 470 pruebas en verde.

## Novedades de la v1.25.0 (día 37 — cierre de BUG-09 y BUG-11, rendimiento con perfil Medio en oleadas 21-30 y auditoría de file://)

- **BUG-09 y BUG-11:** cerrados y verificados (48 combinaciones de HUD del jefe sin desbordes; pulsaciones de combate durante las cartas descartadas; las teclas mantenidas no atacan).
- **Rendimiento:** Calidad Media en oleadas 21-30: 52-60 llamadas de dibujo y 60 FPS en Chrome de la nube; 463 pruebas en verde. `file://` y Android físico real: **NV**.

## Novedades de la v1.24.0 (día 36 — deuda de QA, balance del jefe 20 y la oleada 14, y lista para Android)

- **Balance:** el jefe de las patas (oleada 20) tiene 320 PV base (877 en la oleada 20; antes 969), avisos más largos (760/820 ms y 600/640 ms), enfriamiento de fase 2 de 880 ms y menos presión de adds. La embestida sigue sin poderse bloquear. La curva de escalado es algo más suave desde la oleada 14.
- **Android:** lista de comprobación paso a paso en `docs/PLAYTEST.md` (repositorio).
- **Pruebas:** 454 en verde. Las sesiones con personas y el Android físico real siguen **NV**.

## Novedades de la v1.23.0 (día 35 — calidad visual y kit de pruebas)

- **Calidad: Alta / Media** en el menú (guardada en `ux.quality`; compatible con guardados anteriores). **Media** quita sombras, estela, ondas y destello y deja el 30 % de partículas; no cambia la partida. Úsala en un Android medio si notas tirones.
- **Bot de simulación y kit de pruebas con personas:** solo en el repositorio (`docs/PLAYTEST_BOT.md`, `docs/PLAYTEST.md`).

## Novedades de la v1.22.0 (día 34 — dificultad percibida y variedad desde la oleada 20)

Desde la oleada 20 la tropa no se satura: formaciones tardías (`asedio`, `guardia`, `estela`), segunda acometida avisada y eventos de arena tardíos; `power` sube hasta 64 y se queda acotado.

**Novedades de la v1.21.0 (día 33 — accesibilidad):** remapeo de teclas, guardado v3, tamaño táctil Pequeño/Normal/Grande, contraste alto y lector de pantalla (428 pruebas).

**Novedades de la v1.20.0 (día 32 — S3 de QA):** oferta de 3 cartas con relleno que cura y música al quitar el silencio (419 pruebas).

**Novedades de la v1.19.0 (día 31 — arte definitivo):** sprites de arquetipos, jefes, maniquí y élite (411 pruebas).

**Novedades de la v1.18.0 (día 30 — entrega final):** auditoría, plan y paquete de entrega (402 pruebas).

**Novedades de la v1.17.0 (día 29):** documentación final y publicación (396 pruebas).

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
