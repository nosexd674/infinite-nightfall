# Demon Slayer: Infinite Nightfall — guía y paquete para publicar

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

**Versión: v1.44.0 (día 56 — pista de giro para móviles en vertical; JS con margen recuperado; paquete listo para publicar; 581 pruebas en verde).**

**Presupuesto:** JS 628 484 ≤ 640 000 bytes (margen 11 516); `index.html` 20 584 ≤ 22 000; CSS 26 893 ≤ 27 000.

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

- **Supervivencia infinita:** oleadas sin techo; la 10 y cada 10 más tienen jefe (mano, patas, tormenta; se repiten). Récord: oleada más alta.
- **Arcade:** 5 rondas con semilla fija y jefe final (Demonio de la mano); récord: ganar, ronda, tiempo y XP.
- **Desafío:** semilla fija `infinite-nightfall-desafio`; récord por personaje (oleada, XP, tiempo).
- **Cacería:** 6 rondas sin jefe en el Santuario de las Brasas con la brasa viva; récord propio.
- **Entrenamiento (maniquí):** arena del Patio sin riesgo, sin nivel ni cartas; se sale por la
  pausa → Volver al menú.
- **Práctica:** sin récord y sin muerte; elige personaje, estilo y oleada inicial (1, 5, 10, 15, 20). En la pausa: «Siguiente oleada», «Dar nivel» y «Salir de práctica». Si quedan mejoras en cola, el HUD y la pausa muestran «! N mejora(s) en cola».

El resultado muestra «Modo: … · Récord de la sesión: …» (con «¡NUEVO RÉCORD!» si superas tu
marca), tiempo, golpes, daño recibido, parrys, combo, demonios, nivel, XP, mejoras, sinergias,
personaje, arena y jefe.

## Personajes

- **Tanjiro Kamado:** equilibrado (100 PV, alcance medio, 3 golpes). Corte de Agua (H1), Danza
  del Dios del Fuego (H2) y Sol de mediodía (ULT).
- **Tanjiro · Marca solar:** estilo alternativo con Corte abrasador (H1), Llamarada giratoria (H2) y Sol naciente (ULT); «Base / Marca solar».
- **Zenitsu Agatsuma:** rápido y frágil (80 PV, 150 px/s, 4 golpes); Primera Forma (H1), Contraataque instantáneo (H2, tras esquivar o parry) y Trueno y furia (ULT).
- **Inosuke Hashibira:** agresivo (120 PV, daño ×1,15, 5 golpes); Carga bestial (H1), Desgarro doble (H2) y Frenesí de colmillos (ULT).
- **Inosuke · Bestia indomable:** estilo alternativo con Embestida salvaje (H1), Tajo circular (H2) y Furia de colmillos (ULT); «Base / Bestia indomable».
- **Mitsuri Kanroji:** alcance largo y control (105 PV, 5 golpes); Látigo de amor (H1), Enredo de amor (H2) y Ola de amor (ULT).
- **Mitsuri · Pétalos de amor:** estilo alternativo con Látigo de pétalos (H1), Círculo de pétalos (H2) y Tormenta de amor (ULT); «Base / Pétalos de amor».

Cada habilidad gasta su enfriamiento (4-6 s en H1/H2, 25 s en la ULT) y muestra su nombre y enfriamiento en el HUD (`H1 · 4s`, `H2 · listo`, `ULT · 25s`).

## Guardado local

- Guardado en el almacén local del navegador (`infinite-nightfall.save`, formato **v3**): récords, selección, estilo, audio, accesibilidad y teclas; sin cuenta ni red.
- Los guardados v0/v1/v2 se migran solos; si están corruptos se recuperan con aviso; si el almacén está bloqueado se juega sin guardar.
- **Borrar el progreso:** borra los datos del sitio o ejecuta `localStorage.removeItem('infinite-nightfall.save')` y recarga.

## Audio y contraste alto

- **Audio Web Audio** (sin archivos): se activa al primer clic o toque; Música, Efectos y Silencio se guardan.
- **Contraste alto** opcional en el menú (se guarda en v3); textos ≥ 9 px, foco visible y diálogos modales.

## Solución de problemas

- **No se oye nada:** el audio necesita un gesto; revisa **Silencio**, los deslizadores y el volumen del móvil.
- **No aparecen los controles táctiles:** solo salen en pantallas táctiles y dentro de la partida o el entrenamiento; usa **Táctil: Pequeño / Normal / Grande**.
- **No se guardan los récords o los ajustes:** modo privado o almacén bloqueado; el menú lo avisa.

Auditoría y plan: `docs/AUDITORIA_ENTREGA.md` y `docs/PLAN_POST_LANZAMIENTO.md` (repositorio).

## Novedades de la v1.44.0 (día 56 — pista de giro para móviles en vertical; JS con margen recuperado; paquete listo para publicar)

- **Pista de giro:** en móviles y ventanas estrechas en vertical (≤ 600 px) se muestra una capa fija «Gira el móvil · El juego se juega en horizontal»; en horizontal desaparece y no bloquea nada. Solo HTML/CSS, sin región viva ni cambios en el juego, el balance o el guardado.
- **Presupuesto:** se recortan cabeceras históricas largas y comentarios CSS; JS **628 484 ≤ 640 000 bytes** (margen **11 516**), HTML 20 584, CSS 26 893. 581 pruebas.

## Novedades de la v1.43.0 (día 55 — accesibilidad de introducción, cartas y entrenamiento; contraste de foco en los 8 estilos; paquete listo para publicar)

- **Intro, cartas y entrenamiento accesibles:** diálogos etiquetados/descritos, Tab atrapado y foco devuelto al lienzo o al menú; pausa de la arena sin botones de Práctica. **Foco:** contraste ≥ 3:1 en los 8 estilos. 576 pruebas.

## Novedades de la v1.42.0 (día 54 — accesibilidad del menú de opciones, Teclas y resultado; avisos de estado sin pisarse; paquete listo para publicar)

- **Menú de opciones, Teclas y resultado:** nombres accesibles, Tab lógico, Escape y vuelta del foco. **Avisos:** un solo anunciador de combate sin repetir texto. 569 pruebas.

## Publicar en GitHub Pages (para el dueño)

1. Descomprime este ZIP: dentro están `index.html`, `README.md`, `styles/`, `src/` y `assets/`.
2. Abre el repositorio del sitio en GitHub (`nosexd674/infinite-nightfall`) y mira Settings → Pages: anota la rama y la carpeta que publica.
3. Sube `index.html`, `README.md`, `styles/`, `src/` y `assets/` a esa rama y carpeta (Add file → Upload files, o git), sustituyendo los anteriores; `index.html` debe quedar en la raíz publicada.
4. Haz commit con el mensaje «Publicar v1.44.0» y espera 1-2 minutos a que termine el despliegue.
5. Abre <https://nosexd674.github.io/infinite-nightfall/> con recarga forzada (Ctrl+F5): abajo debe decir v1.44.0.
6. Comprueba Iniciar partida, Práctica, pausa, Teclas (Esc cierra y devuelve el foco) y resultado (Tab entre los dos botones). No hace falta instalar nada ni ejecutar herramientas; no subas docs/, tests/ ni tools/.

## Novedades de la v1.41.0 (día 53 — accesibilidad de avisos y pausa, avisos sin solapes y textos con los 8 estilos)

- **Avisos y pausa accesibles; HUD y carteles sin solapes en 384×216; textos con los 8 estilos.** 563 pruebas.

## Novedades de la v1.40.0 (día 52 — indicador de cola de mejoras en HUD y pausa)

- **Solo en Práctica:** el HUD y la pausa avisan con «! N mejora(s) en cola» cuando quedan subidas sin carta; desaparece con 0 y queda oculto fuera de Práctica. Pausa compacta y contraste alto; 557 pruebas.

## Novedades de la v1.39.0 (día 51 — atajos de Práctica: siguiente oleada y dar nivel)

- **Atajos solo en Práctica (pausa):** «Siguiente oleada» avanza una oleada normal; «Dar nivel» sube un nivel con la oferta real y cola sin encimar cartas. No tocan récords ni guardado v3. 551 pruebas.

## Novedades de la v1.38.0 (día 50 — Práctica con oleada inicial, salida clara y contraste alto)

- **Práctica:** selector de oleada inicial y «Salir de práctica» en la pausa; HUD de jefe sin solape; contraste alto legible en 384×216 con los 8 estilos. 545 pruebas.

## Novedades de la v1.37.0 (día 49 — resultado claro y modo Práctica)

- **Resultado y Práctica:** sinergias con efecto, mejoras ordenadas y Práctica sin récord ni muerte. 539 pruebas.

## Novedades de la v1.36.0 (día 48 — auditoría de carta y resultado, y deuda de QA)

- **Carta y resultado (8 estilos):** avisos correctos, carta compacta sin scroll y HUD oculto; deuda de QA cerrada (D-198). 533 pruebas.

## Novedades de la v1.35.0 (día 47 — mejora 22 «Estilo depurado», solo con estilo base)

- **Estilo depurado:** +15 % de daño y +8 % de velocidad por nivel, solo con estilo base. 527 pruebas.

## Novedades de la v1.34.0 (día 46 — una sinergia propia para cada estilo alternativo restante)

- **Tres sinergias de estilo:** Trueno implacable, Cuerpo indomable y Jardín de pétalos, una por estilo alternativo. 521 pruebas.

## Novedades de la v1.33.0 (día 45 — sinergia «Amanecer del cazador» y mejora 21 «Pulso firme» para estilos alternativos)

- **Amanecer del cazador:** Marca solar + Pulso firme ≥ 1 → +15 % de daño. Pulso firme: mejora 21, +25 ms de parry; 515 pruebas.

## Novedades de la v1.32.0 (día 44 — modo «Cacería» con arena y evento propios, récord propio y selector en el menú)

- **Modo «Cacería» (`caceria`):** 6 rondas, arena Santuario de las Brasas y evento Brasa viva; récord propio; 509 pruebas.

## Novedades de la v1.31.0 (día 43 — estilo alternativo «Pétalos de amor» para Mitsuri y selector en el menú)

- **Mitsuri · Pétalos de amor (`mitsuri_petalos`):** octavo estilo, con selector, sprite y guardado v3; 504 pruebas.

## Novedades de la v1.30.0 (día 42 — cuarto personaje jugable: Mitsuri Kanroji, estilo base)
## Novedades de la v1.29.0 (día 41 — estilo alternativo Marca solar para Tanjiro y selector en el menú)
## Novedades de la v1.28.0 (día 40 — estilo alternativo Bestia indomable para Inosuke y selector en el menú)
## Novedades de la v1.27.0 (día 39 — cuarta arma/estilo para Zenitsu: Dios del Trueno, selector en el menú y sinergia «Paso relámpago»)
## Novedades de la v1.26.0 (día 38 — modo Desafío con semilla fija, récords por personaje y sinergia «Parry maestro»)
## Novedades de la v1.25.0 (día 37 — cierre de BUG-09 y BUG-11, rendimiento con perfil Medio en oleadas 21-30 y auditoría de file://)
## Novedades de la v1.24.0 (día 36 — deuda de QA, balance del jefe 20 y la oleada 14, y lista para Android)
## Novedades de la v1.23.0 (día 35 — calidad visual y kit de pruebas)
## Novedades de la v1.22.0 (día 34 — dificultad percibida y variedad desde la oleada 20)

**Novedades de la v1.21.0 (día 33 — accesibilidad):** teclas, guardado v3, tamaño táctil y lector (428). **Novedades de la v1.20.0 (día 32 — S3 de QA):** cartas y música (419). **Novedades de la v1.19.0 (día 31 — arte definitivo):** arte y maniquí (411). **Novedades de la v1.18.0 (día 30 — entrega final):** auditoría y plan (402). **Novedades de la v1.17.0 (día 29):** docs y publicación (396).


## Versiones anteriores (resumen)

- **v1.30.0 (día 42):** Mitsuri y Pétalos de amor.
- **v1.29.0 (día 41):** Marca solar.
- **v1.28.0 (día 40):** Bestia indomable.
- **v1.26.0 (día 38):** Desafío.
- **v1.25.0 (día 37):** BUG-09 y BUG-11.
- **v1.24.0 (día 36):** jefe de las patas y curva más suaves; 454 pruebas.
- **v1.23.0 (día 35):** calidad Alta/Media y kit de personas (446).
- **v1.22.0 (día 34):** variedad desde la oleada 20 (435).
- **v1.21.0 (día 33):** accesibilidad, teclas y guardado v3 (428).
- **v1.20.0 (día 32):** S3 de QA: cartas de relleno y música (419).
- **v1.19.0 (día 31):** arte definitivo (411).
- **v1.18.0 (día 30):** entrega final (402).
- **v1.17.0 (día 29):** documentación y publicación (396).
