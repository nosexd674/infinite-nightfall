# Demon Slayer: Infinite Nightfall — paquete para GitHub Pages

Fan game **no comercial** de acción 2D top-down (pixel art), hecho con Canvas 2D y JavaScript
clásico. Sin framework, sin dependencias, sin red y sin recursos externos.

Versión: **v0.2.0 (día 4 — esqueleto jugable)**. Incluye menú, arena de prueba, jugador con
movimiento y colisión, cámara, pausa, contador de FPS y controles táctiles. **Todavía no hay
combate**: los botones de ataque y habilidades registran la pulsación, pero aún no golpean.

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

Hoy funcionan **mover** y **pausa**. El resto de botones se ven y registran la pulsación, pero su
efecto en el juego llega en los próximos días. Los controles táctiles solo aparecen en pantallas
táctiles, y solo dentro de la arena.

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
