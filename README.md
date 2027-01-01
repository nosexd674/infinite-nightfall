# Demon Slayer: Infinite Nightfall — guía y paquete para publicar

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

**Versión: v1.36.0 (día 48 — auditoría de carta y resultado, y deuda de QA; 533 pruebas en verde).**

Este zip contiene todo lo necesario para jugar: `index.html`, este `README.md`, `styles/`,
`src/` (45 scripts clásicos) y `assets/` (solo el inventario de assets: el arte y el audio son
procedurales). No incluye pruebas, herramientas, documentación de desarrollo, capturas ni
historial git.

## Cómo jugar

- **En una computadora de escritorio:** descomprime el zip y haz doble clic en `index.html` (Chrome, Edge o
  Firefox). No hace falta servidor ni internet.
- **En GitHub Pages:** sube el contenido de `dist/infinite-nightfall-pages/` (o descomprime este
  zip en la rama de publicación). El juego queda en la raíz del sitio.
- **En Android:** abre la URL publicada en Chrome, en **horizontal**; los controles táctiles
  aparecen solos. Sin internet: `python3 -m http.server 3000` y entra a `http://IP-DE-TU-PC:3000/`.
- **Abrir `index.html` en Android desde el gestor de archivos:** no está verificado; usa la URL
  publicada o un servidor local.

**Opciones del menú:** modo, personaje, arena, **Calidad**, **Táctil**, **Contraste alto** y **Teclas**.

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
- **Teclas (día 33):** botón **Teclas** en el menú para remapear; **Restablecer teclas** vuelve a WASD y U/I/O.
- **Táctil (día 33):** **Táctil: Pequeño / Normal / Grande** escala el joystick y los botones (0,85 / 1 / 1,2).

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
- **Cacería:** 6 rondas cortas y sin jefe en el Santuario de las Brasas, con la brasa viva
  empujando hacia la derecha todo el rato. Récord propio: completar las 6 rondas o la ronda alcanzada.
- **Entrenamiento (maniquí):** arena del Patio sin riesgo, sin nivel ni cartas; se sale por la
  pausa → Volver al menú.

El resultado muestra «Modo: … · Récord de la sesión: …» (con «¡NUEVO RÉCORD!» si superas tu
marca), tiempo, golpes, daño recibido, parrys, combo, demonios, nivel, XP, mejoras, sinergias,
personaje, arena y jefe.

## Personajes

- **Tanjiro Kamado:** equilibrado (100 PV, alcance medio, 3 golpes). Corte de Agua (H1), Danza
  del Dios del Fuego (H2) y Sol de mediodía (ULT).
- **Tanjiro · Marca solar:** estilo alternativo (95 PV, 62 de resistencia, 128 px/s, daño ×1,12,
  4 golpes, pesado 30, parry de 125 ms). Corte abrasador (H1), Llamarada giratoria (H2) y Sol
  naciente (ULT). Se elige con «Base / Marca solar» bajo el personaje; haori oscuro y arma de fuego.
- **Zenitsu Agatsuma:** velocidad explosiva (80 PV, 150 px/s, 4 golpes rápidos, daño ×0,9, parry
  corto que aturde más). Primera Forma (H1), Contraataque instantáneo (H2, solo tras esquivar o
  hacer parry) y Trueno y furia (ULT).
- **Inosuke Hashibira:** agresivo (120 PV, daño ×1,15, 5 golpes con más alcance, pesado 32, algo
  más lento). Carga bestial (H1), Desgarro doble (H2) y Frenesí de colmillos (ULT).
- **Inosuke · Bestia indomable:** estilo alternativo (130 PV, daño ×1,20, 4 golpes más lentos y
  amplios, pesado 38, parry de 150 ms). Embestida salvaje (H1), Tajo circular (H2) y Furia de
  colmillos (ULT). Se elige con «Base / Bestia indomable» bajo el personaje; sprite con hojas ámbar.
- **Mitsuri Kanroji:** alcance largo y control de zona (105 PV, 70 de resistencia, 116 px/s, daño
  ×1,05, 5 golpes con más alcance y arco, pesado 29 de alcance 76, parry de 135 ms). Látigo de amor
  (H1), Enredo de amor (H2) y Ola de amor (ULT).
- **Mitsuri · Pétalos de amor:** estilo alternativo (98 PV, 76 de resistencia, 112 px/s, daño ×1,12,
  4 golpes con más alcance y arco, pesado 34 de alcance 88, parry de 130 ms). Látigo de pétalos (H1),
  Círculo de pétalos (H2, radio 92) y Tormenta de amor (ULT, radio 128). Se elige con «Base / Pétalos
  de amor» bajo el personaje; haori rosa floral y látigo floral.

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
- **Accesibilidad:** textos ≥ 9 px, foco visible, diálogos modales y HUD atenuado si tapa al personaje.

## Solución de problemas

- **No se oye nada:** el audio necesita un gesto; revisa **Silencio**, los deslizadores y el volumen del móvil.
- **No aparecen los controles táctiles:** solo salen en pantallas táctiles y dentro de la partida o el entrenamiento; usa **Táctil: Pequeño / Normal / Grande**.
- **No se guardan los récords o los ajustes:** modo privado o almacén bloqueado; el menú lo avisa.

Auditoría y plan: `docs/AUDITORIA_ENTREGA.md` y `docs/PLAN_POST_LANZAMIENTO.md` (repositorio).

## Novedades de la v1.36.0 (día 48 — auditoría de carta y resultado, y deuda de QA)

- **Carta y resultado con los 8 estilos:** nombres correctos en las 22 mejoras y las 12 sinergias; aviso Activa/No activa de «Estilo depurado». Carta compacta sin scroll ni cortes; HUD oculto al elegir. BUG-04, BUG-06 y BUG-10 cerrados (D-198). 533 pruebas.

## Novedades de la v1.35.0 (día 47 — mejora 22 «Estilo depurado», solo con estilo base)

- **Estilo depurado (`estilo_depurado`):** mejora 22, máximo 2 niveles; +15 % de daño y +8 % de velocidad por nivel. **Solo con estilo base**; con alternativos no da efecto. Aviso «Activa: solo con estilo base.» o «No activa: requiere estilo base.». 22 mejoras, 12 sinergias y 51 niveles; 527 pruebas.

## Novedades de la v1.34.0 (día 46 — una sinergia propia para cada estilo alternativo restante)

- **Tres sinergias de estilo:** Trueno implacable (`trueno_implacable`, `zenitsu_rayo` + `cazador_estrellas` ≥ 1 → +20 % a aturdidos y +150 ms de parry); Cuerpo indomable (`cuerpo_indomable`, `inosuke_bestia` + `piel_hierro` ≥ 1 → -10 % daño y +20 PV); Jardín de pétalos (`jardin_petalos`, `mitsuri_petalos` + `tajo_amplio` ≥ 1 → +15 % área y +10 % alcance ligero). 521 pruebas.

## Novedades de la v1.33.0 (día 45 — sinergia «Amanecer del cazador» y mejora 21 «Pulso firme» para estilos alternativos)

- **Amanecer del cazador (`amanecer_cazador`):** Marca solar (`tanjiro_sol`) + Pulso firme (`pulso_firme`) ≥ 1 → +15 % de daño. Pulso firme: mejora 21, +25 ms de parry; 515 pruebas.

## Novedades de la v1.32.0 (día 44 — modo «Cacería» con arena y evento propios, récord propio y selector en el menú)

- **Modo «Cacería» (`caceria`):** finito de 6 rondas, sin jefe; arena **Santuario de las Brasas** (`santuario`) y evento **Brasa viva** (`brasa`); récord propio `caceria`; guardado v3 sin cambios; 509 pruebas.

## Novedades de la v1.31.0 (día 43 — estilo alternativo «Pétalos de amor» para Mitsuri y selector en el menú)

- **Mitsuri · Pétalos de amor (`mitsuri_petalos`):** octavo estilo; 98 PV, 112 px/s, daño ×1,12, cadena de 4 golpes y mayor alcance y área; selector en el menú, sprite propio y guardado v3; 504 pruebas.

## Novedades de la v1.30.0 (día 42 — cuarto personaje jugable: Mitsuri Kanroji, estilo base)
## Novedades de la v1.29.0 (día 41 — estilo alternativo Marca solar para Tanjiro y selector en el menú)
## Novedades de la v1.28.0 (día 40 — estilo alternativo Bestia indomable para Inosuke y selector en el menú)
## Novedades de la v1.27.0 (día 39 — cuarta arma/estilo para Zenitsu: Dios del Trueno, selector en el menú y sinergia «Paso relámpago»)
## Novedades de la v1.26.0 (día 38 — modo Desafío con semilla fija, récords por personaje y sinergia «Parry maestro»)
## Novedades de la v1.25.0 (día 37 — cierre de BUG-09 y BUG-11, rendimiento con perfil Medio en oleadas 21-30 y auditoría de file://)
## Novedades de la v1.24.0 (día 36 — deuda de QA, balance del jefe 20 y la oleada 14, y lista para Android)
## Novedades de la v1.23.0 (día 35 — calidad visual y kit de pruebas)
## Novedades de la v1.22.0 (día 34 — dificultad percibida y variedad desde la oleada 20)

**Novedades de la v1.21.0 (día 33 — accesibilidad):** teclas, guardado v3, tamaño táctil y lector (428). **Novedades de la v1.20.0 (día 32 — S3 de QA):** cartas de relleno y música (419). **Novedades de la v1.19.0 (día 31 — arte definitivo):** arte definitivo y maniquí (411). **Novedades de la v1.18.0 (día 30 — entrega final):** auditoría y plan (402). **Novedades de la v1.17.0 (día 29):** documentación y publicación (396).

- **v1.36.0 (día 48):** auditoría de cartas y resultado (8 estilos), carta compacta y HUD oculto al elegir; deuda de QA cerrada; 533 pruebas.
- **v1.35.0 (día 47):** mejora 22 «Estilo depurado», solo con estilo base; 527 pruebas.
- **v1.34.0 (día 46):** tres sinergias de estilo (Dios del Trueno, Bestia indomable y Pétalos de amor); 521 pruebas.
- **v1.33.0 (día 45):** sinergia «Amanecer del cazador» y mejora «Pulso firme»; 515 pruebas.
- **v1.32.0 (día 44):** modo «Cacería» con el Santuario de las Brasas, brasa viva, récord propio y selector; 509 pruebas.
- **v1.31.0 (día 43):** estilo «Pétalos de amor» para Mitsuri, sprite y selector; 504 pruebas; los cuatro personajes con dos estilos.
- **v1.30.0 (día 42):** cuarto personaje Mitsuri Kanroji con estilo base, sprite y selector; 497 pruebas.
- **v1.29.0 (día 41):** estilo Marca solar para Tanjiro y selector en el menú; 490 pruebas; los tres personajes con dos estilos.
- **v1.28.0 (día 40):** estilo Bestia indomable para Inosuke y selector en el menú; 484 pruebas.
- **v1.27.0 (día 39):** estilo Dios del Trueno para Zenitsu, selector en el menú, sinergia «Paso relámpago»; 478 pruebas.
- **v1.26.0 (día 38):** modo Desafío con semilla fija y récord por personaje, sinergia «Parry maestro»; 470 pruebas.
- **v1.25.0 (día 37):** cierre de BUG-09 y BUG-11, rendimiento con perfil Medio y auditoría de `file://`; 463 pruebas.

## Versiones anteriores (resumen)

- **v1.24.0 (día 36):** jefe de las patas y curva más suaves; 454 pruebas.
- **v1.23.0 (día 35):** calidad Alta/Media y kit de personas (446).
- **v1.22.0 (día 34):** variedad desde la oleada 20 (435).
- **v1.21.0 (día 33):** accesibilidad, teclas y guardado v3 (428).
- **v1.20.0 (día 32):** S3 de QA: cartas de relleno y música (419).
- **v1.19.0 (día 31):** arte definitivo (411).
- **v1.18.0 (día 30):** entrega final (402).
- **v1.17.0 (día 29):** documentación y publicación (396).
