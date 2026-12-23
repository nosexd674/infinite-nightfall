# Demon Slayer: Infinite Nightfall — paquete para GitHub Pages

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

Versión: **v0.4.0 (día 6 — defensa y combo)**. Incluye menú, arena de prueba, jugador con
movimiento y colisión, cámara, pausa, contador de FPS, controles táctiles, **ataque ligero
encadenado de 3 golpes**, **ataque pesado**, **esquiva con invulnerabilidad**, **guardia con
resistencia**, **parry** (aturde al maniquí), **contador de combo** y un **maniquí de entrenamiento**
con barra de vida que avisa antes de golpear y renace al morir. Los botones H1, H2 y ULT aún
registran la pulsación sin efecto (llegan en el día 17).

## Cómo se juega

- **En GitHub Pages:** abre la URL del sitio publicado (el `index.html` está en la raíz).
- **En una computadora, sin internet:** descomprime el zip y abre `index.html` con doble clic.
- **En Android:** entra con la URL publicada (Chrome). Funciona en horizontal o vertical; se
  recomienda horizontal. No hace falta instalar nada.

## Controles

| Acción | Teclado | Táctil (móvil) |
|---|---|---|
| Mover | WASD / flechas | Joystick virtual izquierdo (aparece donde pones el dedo) |
| Ataque ligero | J | Botón A |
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
guardia justo antes de que te golpee el maniquí: anula el daño y lo aturde). Un parry fallido
(soltar la guardia demasiado pronto) deja una recuperación más larga. El maniquí avisa con un
arco antes de golpear y no puede matarte (te deja siempre a 1 de vida como mínimo). El
**contador de combo** sube con cada golpe que impacta y vuelve a 0 tras 1,8 s sin impactar.
También funcionan **pausar** (Esc, P o botón II) y el **modo debug** de hitboxes (H o F1). Los
botones H1, H2 y ULT se ven y registran la pulsación, pero su efecto llega más adelante. Los
controles táctiles solo aparecen en pantallas táctiles, y solo dentro de la arena.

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
