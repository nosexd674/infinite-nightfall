/* Arenas y eventos temporales (día 18): consulta de datos, colisión con obstáculos y plan de
   eventos. Sin estado de juego: lo usan RunScene, la interfaz y las pruebas.
   - `DS.Arena.get/list/defaultId/resolve`: las arenas de `DS.ARENA_CONFIG`.
   - `collides(arena, x, y, halfW, halfH)`: ¿la caja (x±halfW, y±halfH) pisa una columna?
   - `resolveMove(entity, oldX, oldY, arena)`: resuelve el movimiento del frame contra los muros
     y las columnas, eje por eje (desliza a lo largo de la columna; si no, se queda como estaba).
   - `planEvents(cfg, upToWave, isBossWave)`: plan determinista de eventos por oleada. Usa la
     rotación de los datos, salta las oleadas de jefe y nunca encadena dos modificadores
     incompatibles. Misma entrada -> mismo plan. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function config() {
    return DS.ARENA_CONFIG || { defaultId: 'patio', order: [], arenas: {}, events: null };
  }

  function defaultId() {
    return config().defaultId || 'patio';
  }

  function has(id) {
    var c = config();
    return !!(id && c.arenas && c.arenas[id]);
  }

  function get(id) {
    var c = config();
    if (id && c.arenas && c.arenas[id]) return c.arenas[id];
    return (c.arenas && c.arenas[defaultId()]) || null;
  }

  function resolve(id) {
    var c = config();
    if (id && c.arenas && c.arenas[id]) return c.arenas[id];
    return (c.arenas && c.arenas[defaultId()]) || (DS.CONFIG && DS.CONFIG.arena) || null;
  }

  function list() {
    var c = config();
    var out = [];
    var order = c.order && c.order.length ? c.order : Object.keys(c.arenas || {});
    for (var i = 0; i < order.length; i++) {
      if (c.arenas && c.arenas[order[i]]) out.push(c.arenas[order[i]]);
    }
    return out;
  }

  function obstaclesOf(arena) {
    return (arena && arena.obstacles) || [];
  }

  /** ¿La caja (x±halfW, y±halfH) se solapa con alguna columna de la arena? */
  function collides(arena, x, y, halfW, halfH) {
    var obs = obstaclesOf(arena);
    var hw = halfW || 0;
    var hh = halfH || 0;
    for (var i = 0; i < obs.length; i++) {
      var r = obs[i];
      if (!r || !(r.w > 0) || !(r.h > 0)) continue;
      if (x + hw > r.x && x - hw < r.x + r.w && y + hh > r.y && y - hh < r.y + r.h) return true;
    }
    return false;
  }

  /** ¿El punto (x, y) está dentro de los muros de la arena? */
  function insideWalls(arena, x, y) {
    if (!arena) return false;
    var wall = arena.wall || 0;
    return x > wall && x < arena.width - wall && y > wall && y < arena.height - wall;
  }

  /**
   * Resuelve el movimiento de una entidad (x, y, halfW, halfH) desde (oldX, oldY) hasta su
   * posición actual contra muros y columnas. Primero el eje X (si choca, vuelve a oldX y el eje
   * Y sigue deslizando), después el eje Y. Si aun así sigue dentro de una columna, vuelve al
   * punto anterior. Devuelve true si hubo choque.
   */
  function resolveMove(entity, oldX, oldY, arena) {
    if (!entity || !arena) return false;
    var hw = entity.halfW || 0;
    var hh = entity.halfH || 0;
    var wall = arena.wall || 0;
    var hit = false;
    var obs = obstaclesOf(arena);
    if (!obs.length) return false;
    var x = Math.max(wall + hw, Math.min(arena.width - wall - hw, entity.x));
    var y = Math.max(wall + hh, Math.min(arena.height - wall - hh, entity.y));
    if (collides(arena, x, oldY, hw, hh)) {
      x = oldX;
      hit = true;
    }
    if (collides(arena, x, y, hw, hh)) {
      y = oldY;
      hit = true;
    }
    if (collides(arena, x, y, hw, hh)) {
      x = oldX;
      y = oldY;
      hit = true;
    }
    entity.x = x;
    entity.y = y;
    return hit;
  }

  /**
   * Plan de eventos por oleada (determinista). Devuelve un objeto { [oleada]: idModificador }.
   * - Solo las oleadas n >= firstWave con (n - firstWave) % everyWaves === 0.
   * - Las oleadas de jefe se saltan (si skipBossWaves).
   * - Se recorre `rotation` en orden; si el candidato es incompatible con el último evento
   *   colocado, se prueba el siguiente de la vuelta (hasta dar una vuelta completa).
   */
  function planEvents(cfg, upToWave, isBossWave) {
    var out = {};
    if (!cfg || !cfg.rotation || !cfg.rotation.length || !(cfg.everyWaves > 0)) return out;
    var mods = cfg.modifiers || {};
    var maxWave = upToWave > 0 ? upToWave : 0;
    var inc = cfg.incompatible || [];
    function incompatibleWith(a, b) {
      if (!a || !b) return false;
      for (var i = 0; i < inc.length; i++) {
        var pair = inc[i];
        if ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)) return true;
      }
      return false;
    }
    var first = cfg.firstWave > 0 ? cfg.firstWave : 1;
    var idx = 0;
    var prev = null;
    for (var n = first; n <= maxWave; n++) {
      if ((n - first) % cfg.everyWaves !== 0) continue;
      if (cfg.skipBossWaves && typeof isBossWave === 'function' && isBossWave(n)) continue;
      var picked = null;
      for (var t = 0; t < cfg.rotation.length; t++) {
        var cand = cfg.rotation[(idx + t) % cfg.rotation.length];
        if (!mods[cand]) continue;
        if (incompatibleWith(prev, cand)) continue;
        picked = cand;
        idx = (idx + t + 1) % cfg.rotation.length;
        break;
      }
      if (picked) {
        out[n] = picked;
        prev = picked;
      }
    }
    return out;
  }

  DS.Arena = {
    defaultId: defaultId,
    has: has,
    get: get,
    resolve: resolve,
    list: list,
    obstaclesOf: obstaclesOf,
    collides: collides,
    insideWalls: insideWalls,
    resolveMove: resolveMove,
    planEvents: planEvents
  };
})(typeof window !== 'undefined' ? window : globalThis);
