# Demon Slayer: Infinite Nightfall — paquete para GitHub Pages

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

Versión: **v1.16.0 (día 28 — accesibilidad y UX: foco y diálogos, textos más legibles, contraste alto opcional, ayuda de controles y 3 S3 de UX corregidos)**.

**Novedades de la v1.16.0 (día 28):** **accesibilidad y UX** (GDD §14, fila 28). No hay mecánicas, datos ni balance nuevos: el juego se juega igual, pero todo lo que se ve y se toca es más claro y accesible. Detalle en `docs/UX.md` (en el repositorio, no dentro del zip).

- **Contraste alto (opcional):** botón «Contraste alto: sí/no» en el menú, con texto de ayuda. Sube el contraste de colores y bordes y marca más el foco. Se guarda en el guardado v2 como campo opcional `ux: { highContrast }`; los guardados v2 anteriores sin `ux` y los v0/v1 siguen cargando y migrando igual, y un valor inválido se repara con aviso.
- **Foco y diálogos:** intro, resultado, cartas y pausa son diálogos modales (`role="dialog"`, `aria-modal`). El foco entra solo: menú → Iniciar partida, intro → Comenzar, pausa → Continuar (y vuelve al cerrar), cartas → primera carta, resultado → Reintentar/Jugar de nuevo. Anillo de foco visible también en cartas y deslizadores.
- **Textos y contraste:** ningún texto por debajo de 9 px (antes había 7,5 y 8 px en cartas y HUD); el subtítulo del título y el nombre de habilidad lanzada ganan contraste; el panel de cartas puede desplazarse si hace falta.
- **Ayuda de controles:** la pausa muestra el recordatorio de teclas (WASD/flechas, J, K, L/Shift, Espacio, U/I/O, 1/2/3); el botón de pausa indica «Esc o P»; el botón de FPS tiene etiqueta accesible.
- **Arreglos S3 de UX:** **BUG-03** el HUD se atenúa si el jugador queda debajo (esquina superior derecha); **BUG-09** el nombre del jefe y el aviso de su ataque ya no se parten en dos líneas (clase `is-boss`, barra estrecha y, a 1×, barra oculta); **BUG-11** un ataque pulsado durante la oferta de cartas se descarta y no sale al elegir. **BUG-04** (escalado fraccionario por debajo de 384 px) se mantiene a propósito: un zoom entero sería 0 o recortaría la vista.
- **Pruebas:** `tests/ux.test.js` (7 pruebas: BUG-11, BUG-09, BUG-03, BUG-04 documentado, foco y diálogos, contraste alto en el guardado v2, legibilidad y contraste). **390 pruebas en total** (383 anteriores + 7 nuevas).
- **Chrome de la nube:** v1.16.0, consola vacía, **60 FPS** y carga de 431 ms; Supervivencia (Tanjiro, 15 impactos, oferta con la tecla 1) y Arcade (Inosuke, ronda 1/5, 10 impactos), contraste alto activado/recargado/apagado, pausa con foco y ayuda, HUD de jefe a 1× y HUD atenuado en la esquina. Capturas `docs/capturas/dia28-ux-*.png`.
- La partida, los modos, el guardado v2, los récords, los jefes, las cartas, el arte, el audio y el balance siguen igual.

**Novedades de la v1.15.0 (día 27):**

**Novedades de la v1.15.0 (día 27):** **optimización** medida antes/después (GDD §14, fila 27). No hay mecánicas nuevas ni cambios de datos, de balance ni de aspecto: el juego se ve y se juega igual, con menos trabajo por fotograma.

- **HUD:** la etiqueta de oleada y los FPS ya no reescriben el DOM en cada fotograma si el texto no cambia. En Chrome, en partidas reales de 10-15 s, las mutaciones de DOM bajan de ~85 por segundo a ~6 (Supervivencia) y de ~86 a ~14 (Arcade); el texto solo se escribe cuando cambia.
- **Dibujo:** el suelo, las líneas guía, los muros y las columnas de la arena se pintan una vez en un canvas fuera de pantalla (uno por arena y tema) y cada fotograma se copian con un solo `drawImage`; sin DOM (pruebas) se pinta como antes. Los sprites animados ya estaban en canvas cacheados. En Chrome, las llamadas de dibujo por fotograma bajan de ~237 a ~40 y `fillRect` de ~213 a ~14; el `render` medio baja ~15-25 %.
- **Bucle y memoria:** se reutilizan las listas y objetos que se creaban cada fotograma en la partida (`RunScene`: impactos entrantes, adds del jefe, objetivos, opciones de enemigo; `Enemy`: impactos pendientes). En Node, las recolecciones de basura jóvenes bajan ~10 % con el mismo número de pasos y el tiempo de actualización no empeora.
- **Paquete:** el zip se comprime al máximo (`compresslevel=9`): ~0,7 KB menos que con la compresión por defecto para el mismo contenido; sigue teniendo 50 archivos y ~201 KB (crece ~1,3 KB por el código nuevo). Se midió la idea de minificar el código (~15 % de `src/` son comentarios de línea completa) y **se descartó**: rompería la prueba de que el zip coincide byte a byte con el repositorio y la lectura del código al depurar con `file://`.
- **Probado y revertido:** reutilizar mapas y objetos dentro del coordinador de enemigos (`Coordinator.update`) bajó más la basura, pero hizo la actualización ~15 % más lenta (mapas en modo diccionario); se revirtió.
- **Pruebas:** `tests/perf.test.js` (7 pruebas: caché de textos del HUD, fondo estático cacheado, listas reutilizadas, presupuesto de tiempo por paso y de llamadas de dibujo, presupuesto de tamaño del zip y del código, y documento de rendimiento) fijan las mejoras. **383 pruebas en total** (376 anteriores + 7 nuevas).
- La partida, los modos, el guardado v2, los récords, los jefes, las cartas, el arte, el audio y el balance siguen igual.

**Novedades de la v1.14.0 (día 26):** **QA de regresión** de todos los sistemas (GDD §14, fila 26). No hay mecánicas nuevas: se repasó todo el juego, se anotaron los bugs con severidad y se corrigieron los dos fallos funcionales (S2) encontrados, cada uno con su prueba.

- **Corregido (S2, audio):** el aviso de sonido de **subida de nivel / carta** no sonaba: la oferta congela la partida antes de llegar al punto donde se lanzaba. Ahora suena una vez por cada oferta de cartas (también en subidas dobles encadenadas).
- **Corregido (S2, interfaz):** en el **Entrenamiento (maniquí)**, el botón **«Reiniciar partida»** de la pausa no hacía nada. Ahora reinicia el entrenamiento (maniquí y vida a tope, sin salir de la pausa).
- **Anotados (S3, no arreglados):** HUD que puede tapar al jugador en la esquina superior derecha; escalado fraccionario en pantallas de menos de 384 px; dibujo provisional de jefes, maniquí, arquetipos nuevos y élites; el combo no multiplica daño; alguna oferta final puede traer menos de 3 cartas; nombre de jefe y aviso en dos líneas en el HUD. Lista completa en `docs/QA.md` (en el repositorio, no dentro del zip).
- **Pruebas nuevas:** `tests/qa.test.js` (8 pruebas): flujo completo menú → partida → cartas → resultado → récord → reintentar → menú y recarga; flujo Arcade con jefe final y «Jugar de nuevo»; migración v0/v1 → v2 en el flujo real; combos y cancelaciones con entrada real; una prueba por cada S2 corregido; y humo del paquete (los 50 archivos del zip cargan y el juego arranca en Node). **376 pruebas en total.**
- La partida, los modos, el guardado v2, los récords, los jefes, las cartas, el arte, el audio y las 368 pruebas anteriores siguen igual.

**Novedades de la v1.13.0 (día 25):** **balance medido y documentado** (GDD §14, fila 25). No hay mecánicas nuevas: el juego es el mismo de la v1.12.0 con **un solo ajuste de datos**, hecho a la vista de 30 partidas simuladas por bots (2 modos × 3 personajes × 5 semillas, antes y después).

- **Cambio aplicado:** la mejora **Sed de sangre** cura **+1 PV por cada demonio derrotado y nivel** (antes +2; máximo 3 niveles → +3 PV por baja). Motivo medido: con +2, la curación por bajas de una partida de Supervivencia (≈595 PV de media) superaba al daño recibido (476-553 PV) y una oleada llena con la mejora al máximo curaba 96 PV (más que la vida entera de Zenitsu, 80 PV); ahora cura 48 PV y el bot pasa de morir en 2/15 a 3/15 partidas de Supervivencia. Arcade (15/15 victorias; 1:44-1:59 por partida) y el resto de curvas, demonios, jefes, oleadas, personajes y cartas **no cambian**: se midieron y estaban en objetivo.
- **Probado y revertido:** subir el enfriamiento de la esquiva de Zenitsu de 360 a 420 ms no tuvo efecto medible (daño recibido 282→303 PV, 0 muertes igual) y se revirtió.
- **Documento:** `docs/BALANCE.md` (en el repositorio, no dentro del zip) con el método, los objetivos, las tablas antes/después y las tablas de curvas; los datos crudos están en `docs/balance/` y las herramientas en `tools/balance/` (no se incluyen en el paquete).
- La partida, los modos, el guardado v2, los récords, los jefes, las cartas, el arte, el audio y las 358 pruebas anteriores siguen igual; las pruebas nuevas están en `tests/balance.test.js` (**368 pruebas en total**).

**Novedades de la v1.10.0 (día 22):** **guardado local versionado** en el almacén del navegador
(clave propia `infinite-nightfall.save`, `src/data/saveConfig.js` → `DS.SAVE_CONFIG`, lógica en
`src/systems/Save.js` → `DS.Save`): el JSON llevaba `version: 1` (hoy `version: 2`, ver la v1.12.0) y guarda **récords por modo**,
**ajustes** (modo, personaje y arena elegidos) y **desbloqueos** (personajes y arenas; hoy no hay
nada bloqueado, así que se guardan todos los existentes, sin sistemas de bloqueo nuevos). Si el
guardado es de una versión anterior sin número de versión (v0), se **migra** a la v1; si está
corrupto, incompleto o es de una versión más nueva, se **recupera** con valores por defecto y un
**aviso discreto** en el menú (`#save-note`), nunca una excepción. Los **récords de Supervivencia y
Arcade sobreviven a cerrar y abrir el navegador** con la misma regla de comparación que la sesión
(un récord viejo o inválido se descarta y no compite con una partida nueva). El menú muestra la
línea **«Récords: …»** (`#menu-records`) y recuerda el modo, el personaje y la arena elegidos. Si
el almacenamiento está lleno o bloqueado, el juego funciona igual **sin guardar** y lo avisa una
vez. `DS.app.save()` fuerza un guardado. Todo lo anterior (partida, modos, reinicio, resultado,
entrenamiento, jefes, cartas, personajes, arenas) sigue igual; las pruebas nuevas están en
`tests/save.test.js` (333 pruebas en total).

**Novedades de la v1.9.0 (día 21):** el menú tiene un **selector de modo** con dos opciones y
datos separados (`src/data/modeConfig.js` → `DS.MODE_CONFIG`, lógica en `src/systems/ModeRecords.js`):
**Supervivencia infinita** (el modo de siempre, sin techo: hito en la oleada 10 y la partida sigue
con oleadas 11, 12… y los jefes del ciclo) y **Arcade** (una noche corta con final: 5 rondas con
la misma semilla y la curva comprimida —las rondas 1-3 traen los mismos demonios que las oleadas
1-3 de la supervivencia— y el **Demonio de la mano** como **jefe final** en la ronda 5; al superar
la ronda 5 sale «¡NOCHE SUPERADA!» y el resultado; si caes antes, el resultado de derrota). El HUD
muestra «Ronda n/5» en Arcade y «Oleada n/10» / «Oleada n · sin techo» en Supervivencia. El
**resultado** añade la línea **«Modo: … · Récord de la sesión: …»** (con «¡NUEVO RÉCORD!» si la
partida supera la marca) y mantiene tiempo, golpes, daño, parrys, combo, demonios, nivel, XP,
mejoras, sinergias, personaje, arena y jefe. **Récords de la sesión** (en memoria; se pierden al
recargar la página, porque la persistencia es del día 22): en Supervivencia manda la oleada más
alta alcanzada (empate: más XP y luego menos tiempo); en Arcade manda ganar, luego la ronda
alcanzada, luego menos tiempo y luego más XP. **Reinicio inmediato sin recargar la página**: botón
«Reiniciar partida» en la **pausa** y «Jugar de nuevo»/«Reintentar» en el **resultado** (partida
nueva con el mismo modo, personaje y arena; el récord se conserva). Todo lo anterior (personajes,
habilidades, arenas, eventos, arquetipos nuevos, élites, jefes del ciclo, cartas y entrenamiento)
sigue igual; las pruebas nuevas están en `tests/modes.test.js` (320 pruebas en total).

Incluye menú,
**introducción breve**, **partida sin techo** (la oleada 10 es un hito, no el final) con enemigos reales (acechadores, brutos y
**hostigadores**, que se quedan a media distancia y disparan dardos telegrafiados) que
**ven, oyen, recuerdan y reaccionan** (día 11): solo te perciben si no hay un obstáculo entre
los dos, si te pierden de vista van a tu última posición conocida, la buscan un rato y, si no
estás, vuelven a su zona; un «?» amarillo sobre su cabeza avisa de que te han perdido. Y ahora
**se coordinan** (día 12): **solo un demonio te avisa o te ataca a la vez** (también los
hostigadores, que tienen su turno alternándose con los cuerpo a cuerpo), entre ataque y ataque
hay un hueco, cada 2 ataques seguidos llega un **respiro** de 1,5 s sin avisos, y solo 2 cuerpo
a cuerpo al inicio (3 desde la oleada 3 y 4 desde la 6) pueden presionar a la vez: los demás
**esperan su turno** en ronda a tu alrededor o se apartan, marcados con «…». Y las oleadas las
**dirige un director con semilla** (día 13): 10 oleadas por partida, siempre las mismas con la
misma semilla (misma composición, mismo orden y mismos tiempos), con más demonios, más brutos y
hostigadores y menos descanso según avanzas; al despejar una oleada recuperas 20-30 PV según la
oleada. **Y ahora la partida no tiene techo (día 14):** al despejar la **oleada 10** sale el
cartel **«¡HITO! LA NOCHE SIGUE»** y la partida continúa con la oleada 11, 12, 13… que el director
sigue generando (misma semilla → mismas oleadas también más allá de la 10). Los enemigos se
**escalan por el nivel de la partida** (el número de oleada): del nivel 1 al 30 suben vida
(hasta ×4,55), daño (hasta ×2,2), velocidad (hasta ×1,17) y XP (hasta ×3,58); del nivel 31 en
adelante todo se queda en los valores del nivel 30, sin desbordes. El HUD muestra «Oleada 11 ·
sin techo» a partir de la 11. **Y ahora hay jefe (día 15):** la oleada 10 es el encuentro del **DEMONIO DE LA MANO**, un jefe de **dos fases** (la fase 2 llega al
50 % de su vida: se vuelve rojo, ataca más rápido y más lejos, y llama a acechadores menores).
Tiene dos ataques avisados de 640-820 ms: el **barrido** amplio (se esquiva o se bloquea; el parry
lo rechaza) y el **agarre** (¡no se puede bloquear! se esquiva con la esquiva o saliendo del
carril, y el parry lo rechaza y aturde al jefe). El HUD muestra su nombre, **FASE 1/2** y el aviso
en curso («BARRIDO» o «¡AGARRE! ESQUIVA O PARRY»). El resultado añade una línea con el jefe: si se
superó, fase alcanzada, daño hecho y tiempo de combate. La tropa normal de esa oleada no sale: el
encuentro es el jefe y sus adds. **Y ahora tres personajes jugables (día 16):** elige en el menú
entre **Tanjiro Kamado** (equilibrado, alcance medio, cadena de 3 golpes, buen parry: los valores
de siempre), **Zenitsu Agatsuma** (velocidad explosiva: 150 px/s, cadena de 4 golpes muy rápida,
80 PV y daño ×0,9 por golpe; ventana de parry corta de 130 ms pero aturde 1050 ms; esquiva más
larga y con menos enfriamiento) e **Inosuke Hashibira** (agresivo: 120 PV, daño ×1,15, cadena de
5 golpes con más alcance y ancho, pesado de 32; algo más lento: 108 px/s, esquiva más corta y
enfriamiento mayor). Cada uno tiene su dibujo, su cadena, su pesado, su esquiva, su guardia/parry
y sus habilidades H1/H2/ULT, que ya **funcionan (día 17)**: **Tanjiro** tiene Corte de Agua (H1:
avanza 44 px en arco, un golpe de 18), Danza del Dios del Fuego (H2: ráfaga de 2 golpes de 12)
y Sol de mediodía (ULT: ráfaga de radio 96, 3 golpes de 30); **Zenitsu** tiene Primera Forma (H1:
desplazamiento relámpago de 84 px, un golpe de 20 × 0,9), Contraataque instantáneo (H2: 26 × 0,9,
solo tras esquivar o hacer parry dentro de su ventana de 420 ms; si no, no se lanza ni gasta
enfriamiento) y Trueno y furia (ULT: 5 embestidas de 22 × 0,9 con avance de 70 px); **Inosuke**
tiene Carga bestial (H1: embestida de 70 px, 24 × 1,15 y retroceso 220), Desgarro doble (H2:
área de radio 58, 2 golpes de 16 × 1,15 y retroceso 240) y Frenesí de colmillos (ULT: giro de
radio 72, 6 golpes de 18 × 1,15). Cada habilidad gasta el enfriamiento de su dato (4-6 s en H1/H2,
25 s en la ULT), muestra su nombre al lanzarla (texto sobre el personaje y en el HUD) y su
enfriamiento en el HUD (`H1 · 4s`, `H2 · listo`, `ULT · 25s`), y dibuja su efecto con Canvas
(arcos, anillos, estela; agua, rayo o verde bestial según el personaje). El personaje elegido se
recuerda en memoria, se usa también en el entrenamiento y se ve en el resultado («Personaje: …»). **Y ahora dos arenas y eventos (día 18):** en el menú se elige entre el **Patio de la Casa
Mariposa** (la arena de siempre, abierta, sin columnas ni cambios de balance) y el **Templo de
la Niebla** (cuatro columnas de piedra que **cortan el paso y la visión**; el jugador, los
demonios y el viento no las atraviesan, y el dibujo usa un tema oscuro verdemar propio). La
colisión, la cámara, la percepción, las marcas de aparición y la espera respetan la arena activa;
el entrenamiento conserva el patio y el resultado anota la arena («Arena: …»). Cada 2 oleadas
(desde la 2; nunca en las de jefe) hay un **evento temporal** avisado en el HUD (`EVENTO: … ·
EN CAMINO`, parpadeante) durante 1200 ms y después activo hasta el fin de la oleada, con su
modificador en datos: **Niebla densa** (la vista de los demonios ×0,7), **Frenesí demoníaco**
(velocidad ×1,15; los avisos siguen igual) o **Viento del este** (empuja 28 px/s hacia la
derecha). La rotación evita encadenar incompatibles, ningún modificador anula evasión, guardia o
parry, no teletransporta enemigos ni cambia el número de demonios o la coordinación, y la IA
sigue sin leer las entradas. **Y ahora enemigos nuevos y élites (día 19):** tres **arquetipos nuevos** por datos, todos con dibujo Canvas propio. El **Emboscador** (40 PV, vel. 60, 9 de daño, aviso de 450 ms, reacción de 90 ms) acecha a ×1,45 hacia tu última posición conocida mientras no te ve y, al verte, avisa en 450 ms y golpea en su dirección fijada (no lee tus entradas). El **Controlador** (44 PV, aviso de 700 ms, orbe a 170 px/s) dispara una **onda violeta** que, si te da de lleno, te **ralentiza** (×0,7 al moverte y en guardia durante 2,2 s): es un efecto temporal legible con **contrajuego** claro: **esquivar** (i-frames), **bloquear** con la guardia o el **parry** (que además lo aturde) evitan el daño y la ralentización; solo se aplica en un golpe limpio o no bloqueable, y el HUD muestra el chip **«RALENTIZADO · Ns»** con un anillo violeta alrededor del personaje. El **Apoyo** (38 PV, no hace daño) elige al aliado más herido a su alcance (≤ 170 px; nunca al jefe ni a otro apoyo), canaliza una **cura avisada de 700 ms** con un haz verde y «+», y cura 14 PV (escala con el nivel); si no hay heridos no pide turno y, si otro demonio está avisando, espera como todos. Los tres entran **solo desde la oleada 11** (emboscador en la 11, controlador en la 12, apoyo en la 13; las oleadas 1-10 no cambian), siempre al menos uno de cada en la parte sin techo y sin pasar de 16 demonios. **Variantes élite:** cada 5 oleadas desde la 5 (nunca en las de jefe; dos por oleada desde la 25) uno de los demonios es **élite**: +40 % de vida, +15 % de daño y ×2 XP, **aura dorada** propia y el sufijo **«· ÉLITE»** en su nombre y en el objetivo del HUD; no cambia la velocidad, no altera avisos ni coordinación y se cuentan las élites derrotadas en el resultado (`stats.eliteKills`). Con ellos son **seis arquetipos con roles distintos** (tres cuerpo a cuerpo, dos a distancia y uno de apoyo) y el reparto del turno entre los de a distancia rota por turno cuando hay un controlador o un apoyo, para que el controlador también ataque. **Y ahora jefes adicionales (día 20):** las oleadas-hito reparten tres jefes en ciclo: **10 Demonio de la mano, 20 Demonio de las patas, 30 Demonio de la tormenta, 40 mano, 50 patas, 60 tormenta…** (ciclo en datos: `bossCycle` en `sessionConfig.js` y `WaveDirector.js`; las oleadas que no son de jefe conservan su composición, su vida y su amenaza, y las oleadas 1-9 y la 10 no cambian). Cada jefe tiene identidad y dibujo Canvas propios (forma, paleta, vida, velocidad y XP propias), dos fases al 50 % de su vida (aviso «¡FASE 2!» en pantalla, HUD «… · FASE 2» y ataque en curso cancelado) y avisos de 250-900 ms. El **DEMONIO DE LAS PATAS** (340 PV base, vel. 38, XP 170; nivel 20: 969 PV, 425 XP) es cuerpo a cuerpo y rápido: **pinza cruzada** (dos cajas perpendiculares: se esquiva en diagonal, se bloquea o se hace parry; 20 de daño base, aviso de 720 ms) y **embestida** (no se puede bloquear: el HUD avisa con «¡EMBESTIDA! ESQUIVA O PARRY», el jefe avanza por un carril de 130 px a 470 px/s durante 260 ms; se esquiva con la esquiva, saliendo del carril o con parry, que lo aturde; 28 de daño base, aviso de 780 ms); en la fase 2 acorta avisos, alarga la embestida y pide emboscadores (hasta 2 vivos y 3 en total). El **DEMONIO DE LA TORMENTA** (250 PV base, vel. 24, XP 175; nivel 30: 1138 PV, 627 XP) es a distancia: **orbe de tormenta** (apunta al empezar el aviso y no re-apunta; se esquiva saliendo del carril, se bloquea o se para con parry, que lo aturde; 16 de daño base, aviso de 640 ms) y **onda de choque** (cuadrado centrado en el jefe: se esquiva con la esquiva, saliendo del radio, o se bloquea; 20 de daño base, aviso de 760 ms); en la fase 2 dispara un abanico de 3 orbes y la onda es mayor. Ningún jefe lee entradas ni ocupa plaza de presión, y mantiene la prioridad de turno; el HUD y el resultado sirven para cualquier jefe («Jefe: nombre · derrotado · fase N · daño · tiempo»). **experiencia y nivel**: cada demonio derrotado da XP (en el nivel
1: acechador 14, bruto 26, hostigador 10; después sube con el nivel), el HUD muestra el
nivel y la barra de XP, y al subir de nivel la acción se pausa y se elige **una de tres cartas de
mejora válidas y distintas** (con 1, 2 o 3, con el ratón o tocando la carta). Hay **20 mejoras**
(daño, velocidad de ataque, alcance, área, vida, curación por oleada y al matar, defensa,
guardia, parry, esquiva, movimiento, XP, suerte de cartas, daño a aturdidos, contragolpe y una de
riesgo) y **6 sinergias**: si se tienen dos mejoras concretas, se suma un bonus extra y la carta
que la activa lo anuncia («Sinergia: …»). La pantalla de resultado muestra nivel alcanzado, XP,
mejoras elegidas y **sinergias activas**, además de tiempo, golpes, daño recibido, parrys, combo
máximo y demonios; la pantalla de derrota mantiene el reintento inmediato. Se conserva el **modo
entrenamiento** con el maniquí de siempre (que no puede matar), el jugador con movimiento,
colisión, cámara, pausa, FPS y controles táctiles; **ataque ligero encadenado de 3 golpes**,
**ataque pesado**, **esquiva con invulnerabilidad**, **guardia con resistencia**, **parry**
(aturde al enemigo) y **contador de combo**. Efectos provisionales: estela de la katana, onda de
agua en el tercer golpe ligero, estallido de fuego en el pesado, partículas y pausa breve al
derrotar a un demonio. El **menú** permite elegir modo (Supervivencia infinita o Arcade), personaje (Tanjiro, Zenitsu o Inosuke) con una
vista previa de su dibujo, su descripción y sus cifras, y arena (Patio de la Casa Mariposa o Templo de la Niebla). Las habilidades se lanzan con **U** (H1), **I** (H2) y **O** (ULT) o con los botones táctiles H1, H2
  y ULT; cada una tiene su enfriamiento visible en el HUD.

## Cómo se juega

- **En GitHub Pages:** abre la URL del sitio publicado (el `index.html` está en la raíz).
- **En una computadora, sin internet:** descomprime el zip y abre `index.html` con doble clic.
- **En Android:** entra con la URL publicada (Chrome). Funciona en horizontal o vertical; se
  recomienda horizontal. No hace falta instalar nada.

### Flujo de la partida

1. **Menú → elige personaje → Iniciar partida** → pantalla de inicio con la premisa (o **Entrenamiento (maniquí)**
   para practicar sin riesgo: ahí el maniquí nunca te mata).
2. **Comenzar** → arena con **oleadas sin techo** generadas por el director con la semilla por
   defecto (`infinite-nightfall`): la oleada 1 es fija (3 acechadores y 1 hostigador), de la 2 a
   la 10 crecen en demonios y en brutos/hostigadores (97 demonios en esos primeros 10 niveles) y
   a partir de la 11 el director sigue sacando oleadas de 16 demonios con más brutos hasta
   saturar en 15 brutos + 1 hostigador. Cada demonio se anuncia con una marca en el suelo, lejos
   de ti; solo uno avisa o golpea a la vez. Al despejar una oleada recuperas entre 20 y 30 PV
   según la oleada (hasta el máximo) y el descanso baja de 1,1 s a 0,9 s. **La oleada 10 es un
   hito:** al despejarla sale «¡HITO! LA NOCHE SIGUE» y la partida sigue con la oleada 11. El HUD
   muestra «Oleada n/10» hasta la 10 y «Oleada 11 · sin techo» (o la que toque) después.
3. Cada demonio derrotado da **XP** (escalada por nivel: en el nivel 1, acechador 14, bruto 26, hostigador 10). Al **subir de nivel** la partida se
   pausa y aparecen **tres cartas**: elige una con **1, 2 o 3**, con el ratón o tocándola. La
   mejora se aplica al instante y la partida sigue. Con los 97 demonios de las 10 oleadas se llega
   al **nivel 11** y se eligen **10 cartas** (con 20 mejoras y 6 sinergias hay opciones de sobra;
   con «Ojo experto» el nivel sigue siendo 11, con más margen). El nivel y la barra de XP se ven
   arriba a la izquierda. Las 20 mejoras y las
   6 sinergias están en `src/data/progressionConfig.js`; la carta que activa una sinergia muestra
   «Sinergia: …» debajo de la descripción.
4. La partida solo termina si te quedan a cero las vidas: **HAS CAÍDO** → **Reintentar** al
   instante o **Volver al menú**. El resultado muestra nivel alcanzado, XP, mejoras elegidas,
   sinergias activas, tiempo, golpes, daño recibido, parrys, combo máximo y demonios derrotados.
   Si caíste más allá de la oleada 10, el texto dice «Los demonios te superaron en la oleada N.
   Superaste el hito de 10 oleadas.».

### Demonios

- **Acechador:** rápido y frágil, persigue y golpea de cerca (12 de daño, aviso de 620 ms).
- **Bruto:** lento y duro, golpe amplio y más daño (18, aviso de 850 ms).
- **Jefe Demonio de la mano (oleada 10; después 40, 70…):** barrido amplio (22 de daño base; se
  esquiva o se bloquea) y agarre (30 de daño base; **no se puede bloquear**, se esquiva o se hace
  parry). Su vida, daño, velocidad y XP escalan con el nivel igual que los demonios (nivel 10:
  495 PV, barrido 28, agarre 38, 227 XP). En la fase 2 pide acechadores menores (hasta 2 vivos y
  4 en total) que respetan el turno y el respiro como cualquier demonio.
- **Jefe Demonio de las patas (oleada 20; después 50, 80…):** rápido y cuerpo a cuerpo
  (340 PV base, vel. 38, XP 170; nivel 20: 969 PV, 42,2 de velocidad, 425 XP). **Pinza cruzada**
  (20 de daño base, aviso de 720 ms): dos cajas perpendiculares, una delante y otra cruzada; se
  esquiva en diagonal (el hueco entre brazos), se bloquea o se hace parry. **Embestida** (28 de
  daño base, aviso de 780 ms): **no se puede bloquear**; el HUD lo indica («¡EMBESTIDA! ESQUIVA O
  PARRY»), el jefe avanza por un carril de 130 px a 470 px/s durante 260 ms y el carril se dibuja
  en naranja; se esquiva con la esquiva, saliendo del carril o con parry (lo aturde). En la fase 2:
  pinza de 96 px con 560 ms de aviso, embestida de 180 px a 560 px/s con 600 ms, enfriamiento de
  860 ms y emboscadores (hasta 2 vivos y 3 en total, con el nivel de la oleada).
- **Jefe Demonio de la tormenta (oleada 30; después 60, 90…):** a distancia (250 PV base, vel.
  24, XP 175; nivel 30: 1138 PV, 28,1 de velocidad, 627 XP). **Orbe de tormenta** (16 de daño
  base, aviso de 640 ms): fija la puntería hacia donde estás al empezar el aviso (no cambia
  aunque te muevas), el aviso dibuja una línea punteada y luego sale un orbe a 180 px/s que dura
  320 px; se esquiva saliendo del carril, se bloquea o se para con parry (lo aturde y deshace los
  orbes en vuelo). **Onda de choque** (20 de daño base, aviso de 760 ms, radio 56 px): cuadrado
  centrado en el jefe; se esquiva con la esquiva, saliendo del radio, o se bloquea; empuja. En la
  fase 2: abanico de 3 orbes (±20°) a 210 px/s con 520 ms de aviso, onda de 68 px de radio con
  600 ms y enfriamiento de 900 ms. No pide adds.
- **Emboscador (día 19):** rápido y frágil (40 PV, vel. 60, 9 de daño, XP 16). Mientras no te ve
  acecha a ×1,45 (unos 87 px/s) hacia tu última posición conocida; al verte reacciona en 90 ms y
  avisa en **450 ms** con un arco en la dirección fijada al empezar el aviso (no cambia aunque te
  muevas). Se esquiva, se bloquea o se para con parry como cualquier golpe cuerpo a cuerpo.
- **Controlador (día 19):** a distancia (44 PV, aviso de **700 ms**, orbe a 170 px/s que sigue una
  de las cuatro direcciones cardinales, XP 18). Su orbe aplica **ralentización** ×0,7 durante 2,2 s
  solo si entra limpio: la esquiva (i-frames), la guardia y el parry lo evitan (el parry lo aturde).
  Durante la ralentización se mueve y se guarda más despacio, pero se ataca, se esquiva y se usan
  habilidades igual; el HUD muestra «RALENTIZADO · Ns». Contrajuego: salir del carril cardinal,
  bloquear o hacer parry.
- **Apoyo (día 19):** no ataca (38 PV, daño 0, XP 12). Elige al aliado más herido a ≤ 170 px (nunca
  al jefe ni a otro apoyo), canaliza **700 ms** con un haz verde y «+» y le cura 14 PV (más con el
  nivel). Si no hay heridos no pide turno; cuando canaliza ocupa el turno como un aviso y se puede
  castigar (es frágil). Matarlo primero o al herido que cura es la respuesta.
- **Variantes élite (día 19):** cualquier arquetipo puede salir como élite en las oleadas 5, 15,
  25, 35… (dos por oleada desde la 25; nunca en las oleadas de jefe). +40 % vida, +15 % daño, ×2 XP
  (redondeado), misma velocidad y avisos, aura dorada y nombre con «· ÉLITE». El objetivo del HUD
  lo muestra («DEMONIO … · ÉLITE»).
- **Hostigador:** se queda a media distancia, retrocede si te acercas y hostiga con **dardos
  rápidos** (9 de daño, aviso de 380 ms). El aviso dibuja una **línea de tiro** cardinal que se
  llena hacia el punto de mira; el dardo sigue recto cuando sale. Se puede **esquivar** (salir del
  carril), **bloquear** con la guardia o **parar con parry**, que además lo aturde. Si lo acorralas
  contra la pared, sigue disparando; es frágil (36 de vida): cerrar distancia y castigarlo es la
  respuesta. No lee tus entradas: solo apunta hacia donde estás al empezar el aviso.

**Percepción (día 11):** los demonios solo te ven dentro de su rango de vista
(acechador 190 px, bruto 170 px, hostigador 205 px; emboscador 150 px, controlador 200 px y apoyo
195 px; el controlador y el apoyo no te necesitan ver para actuar: el controlador dispara en cuanto
te detecta y el apoyo cura a un aliado) y con la línea libre; los muros de la arena
(y futuras columnas) la cortan. A quemarropa te oyen aunque no te vean (oído 36/32/36 px).
Tras verte tardan en reaccionar (acechador 130 ms, hostigador 180 ms, bruto 240 ms) y hasta
entonces no avisan ni atacan. Si te pierden de vista, van a la **última posición donde te
vieron**, la buscan alrededor (2,4-2,6 s) y, si no estás, vuelven a su zona (el centro de la
arena) y se quedan allí: no saben siempre dónde estás. Nunca leen tus teclas, clics ni hacia
dónde vas a moverte. Los avisos siguen entre 250 y 900 ms.

**Coordinación (día 12):** los demonios se turnan. Solo **uno** puede estar avisando o
golpeando a la vez (el aviso se dibuja con su arco y «!»); los demás, si ya te ven, esperan su
turno con «…»: los cuerpo a cuerpo con plaza se apartan a unos 52 px (no se te pegan), y los que
no tienen plaza (máximo **2** en las oleadas 1 y 2, **3** en las oleadas 3 a 5 y **4** de la 6 a
la 10) esperan en ronda a unos
96 px a tu alrededor. Entre ataque y ataque hay un hueco de 0,38 s y cada 2 ataques seguidos
llega un **respiro de 1,5 s** sin avisos ni ataques: es tu momento para respirar, moverte y
leer la pantalla. Los hostigadores respetan el mismo turno y se alternan con los cuerpo a cuerpo. Desde el día 19,
cuando entre los listos hay un controlador o un apoyo, los enemigos a distancia rotan por turno
(el que lleva más tiempo sin actuar); en las oleadas 1-10 (sin arquetipos nuevos) se mantiene la
regla de siempre (el más cercano). El apoyo no retiene el turno y nunca canaliza a la vez que otro.

**Escalado por nivel y partida sin techo (día 14):** la vida, el daño, la velocidad y la XP de
cada demonio salen de `src/data/scalingConfig.js` y `src/systems/LevelScaling.js` según el nivel
de la partida (el número de oleada; del 1 al 30, luego se queda en el 30). En el nivel 1 no se
nota (valores base); en el 10 la vida es ×1,65, el daño ×1,27, la velocidad ×1,05 y la XP ×1,62;
en el 30, vida ×4,55, daño ×2,2, velocidad ×1,17 y XP ×3,58. La escala es suave en los primeros
niveles y aprieta más al final, y el daño y la velocidad están acotados para que los avisos sigan
siendo justos y legibles. El director sigue generando oleadas más allá de la 10 con presupuesto
de amenaza topado en 48 y 16 demonios como máximo; la oleada 10 da descanso, curación y cartel de
hito, y la partida continúa. La partida solo termina en derrota. **Director de oleadas (día 13):** las 10 oleadas salen de `src/systems/WaveDirector.js` con la
semilla y la curva de `sessionConfig.js` (presupuesto de amenaza creciente, coste por tipo, pesos
que pasan de los acechadores a hostigadores y brutos, tope de 16 demonios por oleada). Misma
semilla → mismas oleadas, mismo orden y mismos tiempos. Curva con la semilla por defecto
(demonios / vida total / plazas): 4/186/2, 4/226/2, 6/312/3, 9/476/3, 9/502/3, 10/524/4,
11/628/4, 14/764/4, 14/804/4, 16/862/4. XP base de los primeros 10 niveles: 1494 → nivel 11 y
10 cartas. Con el escalado (día 14), la XP de esas 10 oleadas sube a 2080 y se llega al nivel 12
(11 cartas); más allá de la 10 el director sigue: oleadas 11 a 20 con 16 demonios, amenaza
38 → 62 y vida escalada 1728 → 3958.

**Arenas y eventos (día 18):** datos en `src/data/arenaConfig.js` (`DS.ARENA_CONFIG`) y lógica en
`src/systems/Arena.js` (`DS.Arena`). El **Patio de la Casa Mariposa** es la arena por defecto
(768×432, muro de 12, sin columnas) y el **Templo de la Niebla** añade 4 columnas de 40×40 en
(192,120), (536,120), (192,272) y (536,272) con 12 puntos de aparición libres. Eventos: oleadas
2, 4, 6, 8, 12… (se saltan la 10, 20, 30…); aviso de 1200 ms y efecto hasta despejar la oleada;
plan determinista (`DS.Arena.planEvents`). El evento en curso se ve en el HUD; el resultado
incluye «Arena: …» y la lista de eventos vistos.

En la partida **puedes morir**; en el entrenamiento no.

## Controles

| Acción | Teclado | Táctil (móvil) |
|---|---|---|
| Mover | WASD / flechas | Joystick virtual izquierdo (aparece donde pones el dedo) |
| Ataque ligero | J / clic izquierdo | Botón A |
| Ataque pesado | K | Botón PES |
| Habilidad 1 / 2 | U / I | Botones H1 / H2 |
| Esquiva | Espacio | Botón ESQ |
| Guardia / parry | L / Shift | Botón GRD |
| Ultimate | O | Botón ULT |
| Interactuar | E | (pendiente) |
| Pausa | Esc / P | Botón II de arriba a la derecha |
| Elegir carta de mejora | 1 / 2 / 3 (o Numpad 1/2/3) | Tocar una carta |
| Hitboxes de depuración | H / F1 | — |

Hoy funcionan **mover**, **atacar** (J, clic izquierdo o botón A; pulsa otra vez dentro de la
ventana para encadenar el segundo y el tercer golpe), **ataque pesado** (K o botón PES),
**esquiva** (Espacio o botón ESQ; invulnerable durante la mayor parte del desplazamiento),
**guardia** (mantén L, Shift o el botón GRD; reduce el daño y gasta una resistencia que se
recupera; si se agota, la guardia se rompe y quedas aturdido un momento) y **parry** (pulsa la
guardia justo antes de que te golpee un demonio: anula el daño y lo aturde). Un parry fallido
(soltar la guardia demasiado pronto) deja una recuperación más larga. Los demonios avisan con un
arco rojo/naranja que se llena antes de golpear (620 ms el acechador, 850 ms el bruto); el
hostigador avisa con una línea de tiro azul que se llena (380 ms) y luego dispara un dardo.
Esquiva, bloquea o haz parry (con el hostigador, el parry al dardo lo aturde a distancia). El
**contador de combo** sube con cada golpe que impacta y vuelve a 0 tras
1,8 s sin impactar. El tercer golpe ligero dibuja una **onda de agua** y el pesado un
**estallido de fuego**; al derrotar a un demonio hay partículas, un destello y una pausa breve.
También funcionan **pausar** (Esc, P o botón II) y el **modo debug** de hitboxes (H o F1).
**Habilidades (día 17):** H1 con U o botón H1, H2 con I o botón H2 y ULT con O o botón ULT. Al
lanzarlas aparece su nombre sobre el personaje y en el HUD, y el chip de la habilidad muestra su
enfriamiento en segundos hasta volver a «listo». Mientras dura una habilidad no puedes atacar,
esquivar ni guardar; el Contraataque instantáneo de Zenitsu solo se lanza justo después de una
esquiva o de un parry. Los controles táctiles solo aparecen en pantallas táctiles, y solo durante
la partida o el entrenamiento.

## Créditos y licencia

- Idea y dirección: Nose Xd. Código, arte y audio: equipo del proyecto (agente Buffy).
- Inspirado en Demon Slayer / Kimetsu no Yaiba. **Fan game no comercial**, sin afiliación con los
  titulares de la obra, sin anuncios ni compras.
- Todo el arte es original y se dibuja en el momento con Canvas y todo el audio es original y se
  sintetiza con Web Audio; no hay ningún recurso del anime, del manga ni de juegos oficiales.

## Estructura

```
index.html              Página del juego
styles/main.css         Estilos
src/                    Código del juego (scripts clásicos, sin módulos ES)
assets/                 Carpeta reservada (vacía: arte y audio son procedurales)
```
