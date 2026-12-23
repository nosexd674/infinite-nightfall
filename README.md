# Demon Slayer: Infinite Nightfall — paquete para GitHub Pages

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

Versión: **v0.5.0 (día 7 — vertical slice jugable)**. Incluye menú, **partida completa de tres
oleadas** con enemigos reales (acechadores y brutos), introducción breve, pantalla de resultado
(tiempo, golpes, daño recibido, parrys, combo máximo y demonios derrotados), pantalla de derrota
con reintento inmediato, **modo entrenamiento** con el maniquí de siempre (que no puede matar),
jugador con movimiento, colisión, cámara, pausa, FPS y controles táctiles; **ataque ligero
encadenado de 3 golpes**, **ataque pesado**, **esquiva con invulnerabilidad**, **guardia con
resistencia**, **parry** (aturde al enemigo) y **contador de combo**. Efectos provisionales:
estela de la katana, onda de agua en el tercer golpe ligero, estallido de fuego en el pesado,
partículas y pausa breve al derrotar a un demonio. Los botones H1, H2 y ULT aún registran la
pulsación sin efecto (llegan en el día 17).

## Cómo se juega

- **En GitHub Pages:** abre la URL del sitio publicado (el `index.html` está en la raíz).
- **En una computadora, sin internet:** descomprime el zip y abre `index.html` con doble clic.
- **En Android:** entra con la URL publicada (Chrome). Funciona en horizontal o vertical; se
  recomienda horizontal. No hace falta instalar nada.

### Flujo de la partida

1. **Menú → Iniciar partida** → pantalla de inicio con la premisa (o **Entrenamiento (maniquí)**
   para practicar sin riesgo: ahí el maniquí nunca te mata).
2. **Comenzar** → arena con **3 oleadas**: 4 acechadores; 2 acechadores, 1 bruto y 2 acechadores;
   acechador, bruto, acechador y 2 brutos. Cada demonio se anuncia con una marca en el suelo, lejos
   de ti; solo uno avisa o golpea a la vez. Al despejar una oleada recuperas 20 PV (hasta el máximo).
3. Al caer el último demonio: **resultado** con tiempo, golpes, daño recibido, parrys, combo máximo
   y demonios derrotados → **Jugar de nuevo** o **Volver al menú**.
4. Si te quedas sin vida: **HAS CAÍDO** → **Reintentar** al instante o **Volver al menú**.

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
| Hitboxes de depuración | H / F1 | — |

Hoy funcionan **mover**, **atacar** (J, clic izquierdo o botón A; pulsa otra vez dentro de la
ventana para encadenar el segundo y el tercer golpe), **ataque pesado** (K o botón PES),
**esquiva** (Espacio o botón ESQ; invulnerable durante la mayor parte del desplazamiento),
**guardia** (mantén L, Shift o el botón GRD; reduce el daño y gasta una resistencia que se
recupera; si se agota, la guardia se rompe y quedas aturdido un momento) y **parry** (pulsa la
guardia justo antes de que te golpee un demonio: anula el daño y lo aturde). Un parry fallido
(soltar la guardia demasiado pronto) deja una recuperación más larga. Los demonios avisan con un
arco rojo/naranja que se llena antes de golpear (620 ms el acechador, 850 ms el bruto): esquiva,
bloquea o haz parry. El **contador de combo** sube con cada golpe que impacta y vuelve a 0 tras
1,8 s sin impactar. El tercer golpe ligero dibuja una **onda de agua** y el pesado un
**estallido de fuego**; al derrotar a un demonio hay partículas, un destello y una pausa breve.
También funcionan **pausar** (Esc, P o botón II) y el **modo debug** de hitboxes (H o F1). Los
botones H1, H2 y ULT se ven y registran la pulsación, pero su efecto llega más adelante. Los
controles táctiles solo aparecen en pantallas táctiles, y solo durante la partida o el
entrenamiento.

## Créditos y licencia

- Idea y dirección: Nose Xd. Código y arte provisional: equipo del proyecto (agente Buffy).
- Inspirado en Demon Slayer / Kimetsu no Yaiba. **Fan game no comercial**, sin afiliación con los
  titulares de la obra, sin anuncios ni compras.
- Todo el arte es original y se dibuja en el momento con Canvas; no hay ningún recurso del anime,
  del manga ni de juegos oficiales.

## Estructura

```
index.html              Página del juego
styles/main.css         Estilos
src/                    Código del juego (scripts clásicos, sin módulos ES)
assets/                 Carpeta reservada para arte y audio futuros (ahora vacía)
```
