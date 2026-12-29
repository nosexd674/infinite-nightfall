# Demon Slayer: Infinite Nightfall — guía y paquete para publicar

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

**Versión: v1.19.0 (día 31 — arte definitivo; 411 pruebas en verde).**

Este zip contiene todo lo necesario para jugar: `index.html`, este `README.md`, `styles/`,
`src/` (45 scripts clásicos) y `assets/` (solo el inventario de assets: el arte y el audio son
procedurales). No incluye pruebas, herramientas, documentación de desarrollo, capturas ni
historial git.

## Cómo jugar

- **En una computadora:** descomprime el zip y haz doble clic en `index.html` (Chrome, Edge o
  Firefox). No hace falta servidor ni internet.
- **En GitHub Pages:** sube el contenido de `dist/infinite-nightfall-pages/` (o descomprime este
  zip en la rama de publicación). El juego queda en la raíz del sitio.
- **En Android:** abre la URL publicada en Chrome, en **horizontal**. Los controles táctiles
  aparecen solos en la partida. Alternativa sin internet: sirve la carpeta en tu red con
  `python3 -m http.server 3000` y entra desde el teléfono a `http://IP-DE-TU-PC:3000/`.
- **Abrir `index.html` en Android desde el gestor de archivos:** no está verificado; usa la URL
  publicada o un servidor local.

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

## Modos de juego

- **Supervivencia infinita:** oleadas sin techo; al despejar la oleada 10 sale «¡HITO! LA NOCHE
  SIGUE» y la partida sigue (11, 12, 13…). La oleada 10 y cada 10 más son el encuentro de un jefe
  (Demonio de la mano en la 10, Demonio de las patas en la 20, Demonio de la tormenta en la 30;
  después se repiten). Récord: la oleada más alta.
- **Arcade:** 5 rondas con la misma semilla y curva comprimida, con el **Demonio de la mano** como
  jefe final en la ronda 5. Si superas la ronda 5 sale «¡NOCHE SUPERADA!». Récord: ganar, luego
  ronda alcanzada, luego menos tiempo y más XP.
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
  silencio) y la opción de contraste alto (`ux.highContrast`). Sin cuenta, backend ni envío de
  datos.
- Se guarda al terminar una partida, al cambiar de modo/personaje/arena, al tocar audio o
  contraste y al salir de la página.
- Los guardados antiguos (v0 y v1) se **migran** solos. Si el guardado está corrupto, incompleto o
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
  Sube el contraste de colores, bordes y foco y se guarda en el guardado v2.
- **Accesibilidad:** ningún texto baja de 9 px; el foco es visible; la intro, la pausa, las cartas
  y el resultado son diálogos modales con foco automático; la pausa recuerda las teclas; el HUD se
  atenúa si el personaje queda debajo y el panel del jefe se oculta en pantallas estrechas.

## Solución de problemas

- **No se oye nada:** el audio necesita un gesto (pulsa **Iniciar partida** o toca la pantalla);
  revisa **Silencio**, los deslizadores y el volumen multimedia del móvil.
- **No aparecen los controles táctiles:** solo salen en pantallas táctiles y dentro de la partida
  o el entrenamiento.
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

## Novedades de la v1.19.0 (día 31 — arte definitivo)

Primer bloque del plan post-lanzamiento que se puede hacer sin un Android físico: **arte
definitivo** con la misma tubería de sprites que el jugador y los enemigos principales. No cambian
las mecánicas, los datos de juego, el balance ni el audio.

- **Arquetipos nuevos con sprite animado:** emboscador, controlador y apoyo (reposo, correr,
  aviso, golpe, aturdido y muerte, en 4 direcciones).
- **Jefes con sprite animado:** Demonio de la mano, Demonio de las patas y Demonio de la tormenta,
  cada uno en **fase 1 y fase 2** (reposo, correr, aviso, golpe, aturdido y muerte, en 4
  direcciones), con el aviso del ataque y el aura de fase 2 encima como siempre.
- **Maniquí de entrenamiento** con sprite animado (reposo, aviso, golpe y aturdido) y **corona
  dorada** para las variantes **élite** (también en acechador, bruto y hostigador).
- Todos los colores nuevos están en la paleta del juego; no hay imágenes, fuentes ni audio
  externos: `assets/` sigue vacía de recursos y el paquete no hace peticiones de red.
- **Pruebas:** `tests/art2.test.js` (9 pruebas nuevas) + 402 anteriores → **411 pruebas en verde**.
- **Comprobación en Chrome de la nube:** v1.19.0, 60/60 FPS, sin errores del juego; Entrenamiento
  con el maniquí nuevo, Supervivencia real con teclas (8 impactos, 3 demonios) y partida con jefe
  «Demonio de las patas», élite dorada, controlador y apoyo en pantalla. Capturas
  `docs/capturas/dia31-arte-*.png` (en el repositorio, no en el zip).
- **NV:** Android físico (tacto real), `file://` en un escritorio real, GitHub Pages con HTTP/2
  real, otros navegadores, sensación real de juego y escucha real del audio.

**Novedades de la v1.18.0 (día 30 — entrega final):** entrega final y auditoría: checklist del GDD
en `docs/AUDITORIA_ENTREGA.md`, plan post-lanzamiento en `docs/PLAN_POST_LANZAMIENTO.md` y paquete
de entrega (402 pruebas).

**Novedades de la v1.17.0 (día 29):** documentación final y publicación: README del jugador y del
paquete reescritos como guías, pasos para publicar en GitHub Pages, documentos y enlaces al día
(396 pruebas).

## Versiones anteriores (resumen)

- **v1.19.0 (día 31):** arte definitivo: sprites animados de los arquetipos nuevos, de los tres jefes (fase 1 y fase 2), del maniquí y corona dorada de las élites (411 pruebas).
- **v1.18.0 (día 30):** entrega final y auditoría: checklist del GDD, plan post-lanzamiento y paquete de entrega (402 pruebas).
- **v1.17.0 (día 29):** documentación final y publicación: README del jugador, guía de publicación y documentos coherentes (396 pruebas).
- **v1.16.0 (día 28):** accesibilidad y UX: contraste alto opcional en el guardado v2, foco y
  diálogos modales, textos ≥ 9 px, ayuda de controles y 3 S3 de UX corregidos (390 pruebas).
- **v1.15.0 (día 27):** optimización medida: menos mutaciones de DOM y llamadas de dibujo por
  fotograma, menos basura y zip al máximo (383 pruebas).
- **v1.14.0 (día 26):** QA de regresión: 11 bugs priorizados, 2 S2 corregidos y 9 S3 anotados
  (376 pruebas).
- **v1.13.0 (día 25):** balance medido con bots; curación de «Sed de sangre» ajustada de +2 a +1
  PV por baja y nivel (368 pruebas).
- **v1.12.0 (día 24):** audio y feedback originales con Web Audio, mezcla y opciones (358
  pruebas).
- **v1.11.0 (día 23):** arte final inicial: spritesheets animados, paleta documentada y VFX
  prioritarios (348 pruebas).
- **v1.10.0 (día 22):** guardado local versionado (v1 → v2 el día 24), récords persistentes,
  desbloqueos y ajustes (333 pruebas).
- **v1.9.0 (día 21):** modos P0: Supervivencia infinita y Arcade con récord, resumen y reinicio
  (320 pruebas).
- **v1.8.0 (día 20):** jefes adicionales: Demonio de las patas y Demonio de la tormenta.
- **v1.7.0 (día 19):** arquetipos nuevos (emboscador, controlador, apoyo) y élites.
- **v1.6.0 (día 18):** dos arenas (Patio y Templo) y eventos temporales; **día 17:** habilidades
  H1/H2/ULT con efecto; **día 16:** tres personajes jugables; **día 15:** primer jefe; **día 14:**
  escalado 1-30 y partida sin techo; **día 13:** director de oleadas con semilla; **día 12:**
  coordinación; **día 11:** percepción; **días 1-10:** menú, combate con guardia/parry/esquiva,
  cartas, 20 mejoras y 6 sinergias.

## Créditos y licencia

- **Idea original y dirección:** Nose Xd, fan de Demon Slayer.
- **Diseño, código y arte:** equipo del proyecto (Buffy como agente de desarrollo).
- **Inspiración:** Demon Slayer: Kimetsu no Yaiba (Koyoharu Gotouge / Shueisha / ufotable). Este
  proyecto **no** está afiliado ni avalado por los titulares de la obra.
- **Fan game no comercial:** sin anuncios, sin compras, sin monetización. Todo el arte, el audio y
  los textos son originales (Canvas 2D y Web Audio); no se usa ningún recurso del anime, del manga
  ni de videojuegos oficiales.
