/* Percepción (día 11): línea de visión y geometría de la arena.
   Un enemigo solo ve al jugador si la línea recta entre los dos no cruza:
   - un muro de la arena (las cuatro bandas del borde, con sus esquinas), ni
   - un obstáculo de datos (bloques o columnas en `arena.obstacles`, ver `config.js`).
   Hoy la arena no tiene columnas (`obstacles: []`), pero el sistema ya las admite: basta
   añadir rectángulos { x, y, w, h } en píxeles de mundo a `DS.CONFIG.arena.obstacles`.
   No lee entradas: solo posiciones. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  /** ¿Corta el segmento (x1,y1)-(x2,y2) al rectángulo r = {x,y,w,h}? (Liang-Barsky, tocando cuenta) */
  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    if (!r || !(r.w > 0) || !(r.h > 0)) return false;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var p = [-dx, dx, -dy, dy];
    var q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];
    var t0 = 0;
    var t1 = 1;
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return false; // paralelo y fuera de la banda
      } else {
        var t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  }

  /** Las cuatro bandas de muro de la arena (incluyen las esquinas). */
  function wallRects(arena) {
    if (!arena) return [];
    var w = arena.width || 0;
    var h = arena.height || 0;
    var t = arena.wall || 0;
    if (!(t > 0)) return [];
    return [
      { x: 0, y: 0, w: w, h: t },             // muro superior (y esquinas de arriba)
      { x: 0, y: h - t, w: w, h: t },         // muro inferior
      { x: 0, y: 0, w: t, h: h },             // muro izquierdo
      { x: w - t, y: 0, w: t, h: h }          // muro derecho
    ];
  }

  /** Obstáculos de datos de la arena (bloques o columnas futuras). */
  function obstaclesOf(arena) {
    return (arena && arena.obstacles) || [];
  }

  /** Primer rectángulo que corta la línea de visión entre dos puntos (o null si está libre). */
  function firstOccluder(fromX, fromY, toX, toY, arena) {
    var walls = wallRects(arena);
    var i;
    for (i = 0; i < walls.length; i++) {
      if (segmentIntersectsRect(fromX, fromY, toX, toY, walls[i])) return walls[i];
    }
    var obs = obstaclesOf(arena);
    for (i = 0; i < obs.length; i++) {
      if (segmentIntersectsRect(fromX, fromY, toX, toY, obs[i])) return obs[i];
    }
    return null;
  }

  /** ¿Hay línea de visión libre entre dos puntos de la arena? */
  function hasLineOfSight(fromX, fromY, toX, toY, arena) {
    return firstOccluder(fromX, fromY, toX, toY, arena) === null;
  }

  /** Distancia entre dos puntos. */
  function distance(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  DS.Perception = {
    segmentIntersectsRect: segmentIntersectsRect,
    wallRects: wallRects,
    obstaclesOf: obstaclesOf,
    firstOccluder: firstOccluder,
    hasLineOfSight: hasLineOfSight,
    distance: distance
  };
})(typeof window !== 'undefined' ? window : globalThis);
