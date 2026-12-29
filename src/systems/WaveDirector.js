/* Director de oleadas (día 13): módulo de datos y lógica, sin estado de juego.
   Genera las oleadas de una sesión de forma dirigida, creciente y determinista a partir de una
   semilla: misma semilla y misma configuración -> mismas oleadas, mismo orden de aparición y
   mismos tiempos. No dibuja, no lee entradas y no toca el DOM; solo lee los datos que recibe
   (costes, pesos y curva en `DS.SESSION_CONFIG.waveDirector`) y, para la vida total, el máximo
   de vida de cada tipo en `DS.ENEMY_CONFIG.types`.

   Reglas de la curva:
   - La oleada 1 es fija (`intro`): la de aprendizaje de siempre.
   - Jefes (días 15 y 20): las oleadas 10, 20, 30... llevan jefe; el id sale de `bossCycle`
     (10 mano, 20 patas, 30 tormenta, 40 mano...).
   - Cada oleada n >= 2 recibe un presupuesto de amenaza que crece con n y se gasta en demonios
     según su coste; los pesos de sorteo pasan de los acechadores a hostigadores y brutos.
   - Se garantiza un mínimo por tipo (hostigador siempre; bruto desde `bruteFromWave`) y que
     haya al menos tantos cuerpo a cuerpo como plazas de presión (`maxMelee`).
   - El orden de aparición se baraja con la semilla; los tiempos (intervalo entre marcas,
     descanso y curación al despejar) se interpolan a lo largo de la sesión. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var DEFAULTS = {
    seed: 'infinite-nightfall',
    waves: 10,
    intro: ['stalker', 'stalker', 'stalker', 'harrier'],
    budget: { base: 6, step: 2.1, accel: 0.12 },
    cost: { stalker: 1, harrier: 2, brute: 4, ambusher: 2, controller: 3, support: 3 },
    // Día 19: arquetipos nuevos por oleada (solo en la parte sin techo; las 10 primeras no
    // cambian). fromWave = oleada en la que entra; weight = peso de sorteo desde entonces.
    newTypes: {
      ambusher: { fromWave: 11, weight: 3 },
      controller: { fromWave: 12, weight: 2 },
      support: { fromWave: 13, weight: 2 }
    },
    bruteFromWave: 2,
    weights: {
      start: { stalker: 6, harrier: 2, brute: 0 },
      end: { stalker: 3, harrier: 4, brute: 4 }
    },
    maxEnemies: 16,
    // Tope de presupuesto (día 14): la fórmula cuadrática sigue creciendo, pero a partir de
    // cierto punto se queda en `budgetCap` para que la partida sin techo no desborde. Con el
    // tope de 16 demonios y el presupuesto acotado, la amenaza de una oleada nunca pasa de
    // maxEnemies * coste máximo.
    budgetCap: 48,
    // Jefes (día 15): la oleada n lleva jefe si n >= bossFromWave y (n - bossFromWave) es
    // múltiplo de bossEvery. Con 10 y 10: oleadas 10, 20, 30... La escena sustituye la tropa
    // de esa oleada por el encuentro del jefe (ver RunScene / bossConfig.js).
    // Día 20: `bossCycle` reparte los jefes por orden entre las oleadas con jefe: con
    // ['mano', 'patas', 'tormenta'] -> 10 mano, 20 patas, 30 tormenta, 40 mano, 50 patas, 60
    // tormenta... (si falta o está vacío se usa `bossId` en todas, como antes).
    bossId: 'mano',
    bossCycle: ['mano', 'patas', 'tormenta'],
    bossFromWave: 10,
    bossEvery: 10,
    // Día 34 (BUG-10): parte tardía con variedad real. Desde `fromWave` las oleadas sin jefe
    // dejan de saturarse (12 brutos + 4 roles) y rotan entre formaciones con arquetipos
    // mezclados, una segunda acometida (`pulse`) y un modificador de arena propio (`event`).
    // La dificultad efectiva es `power = amenaza + presión + rampa`, con tope `powerCap` (64).
    // Las oleadas 1-19 no cambian: la formación solo se aplica desde la 20.
    late: {
      fromWave: 20,
      powerBase: 60,
      powerCap: 64,
      rampWaves: 4,
      rotation: ['asedio', 'guardia', 'estela'],
      formations: {
        asedio: {
          name: 'Asedio',
          enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'harrier', 'controller', 'controller', 'support', 'support'],
          pressure: 12,
          gapMul: 0.8,
          event: 'vendaval'
        },
        guardia: {
          name: 'Guardia',
          enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'controller', 'controller', 'controller', 'support', 'support', 'support', 'ambusher', 'harrier', 'stalker'],
          pressure: 9,
          gapMul: 0.95,
          event: 'ceniza'
        },
        estela: {
          name: 'Estela',
          enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'controller', 'controller', 'stalker', 'stalker', 'support'],
          pressure: 17,
          gapMul: 0.75,
          event: 'marea'
        }
      }
    },
    spawnGapMs: { first: 450, last: 280 },
    breakMs: { first: 1100, last: 900 },
    clearHeal: { first: 20, last: 30 },
    maxMelee: { base: 2, from: 3, every: 3, cap: 4 }
  };

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over) {
      if (!Object.prototype.hasOwnProperty.call(over, k)) continue;
      var b = out[k], o = over[k];
      out[k] = (b && typeof b === 'object' && !Array.isArray(b) && o && typeof o === 'object' && !Array.isArray(o)) ? merge(b, o) : o;
    }
    return out;
  }

  /** Semilla (texto o número) -> entero de 32 bits (FNV-1a). */
  function hashSeed(seed) {
    var s = String(seed === undefined || seed === null ? '' : seed);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /** Generador pseudoaleatorio determinista mulberry32: misma semilla -> misma secuencia. */
  function makeRng(seed) {
    var a = hashSeed(seed);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(pair, t) {
    return pair.first + (pair.last - pair.first) * t;
  }

  function WaveDirector(config) {
    this.cfg = merge(DEFAULTS, config || {});
  }

  WaveDirector.prototype.getConfig = function () { return this.cfg; };

  /** Plaza de presión cuerpo a cuerpo de la oleada `n` (1..waves): 2 al inicio, +1 cada `every`
      oleadas desde `from`, con tope `cap`. */
  WaveDirector.prototype.maxMeleeFor = function (n) {
    var m = this.cfg.maxMelee;
    var extra = n >= m.from ? 1 + Math.floor((n - m.from) / m.every) : 0;
    return Math.min(m.cap, m.base + extra);
  };

  /** Avance de la curva de tiempos (0 en la oleada 1, 1 desde la última oleada de la sesión).
      Más allá de la oleada 10 se queda en 1: los tiempos no siguen creciendo sin techo. */
  WaveDirector.prototype._progress = function (n) {
    var total = this.cfg.waves;
    var t = total > 1 ? (n - 1) / (total - 1) : 0;
    if (!(t > 0)) t = 0;
    if (t > 1) t = 1;
    return t;
  };

  /** Presupuesto de amenaza de la oleada `n` (puntos que se reparten en demonios).
      Fórmula acotada: base + step*(n-1) + accel*(n-1)^2, con tope `budgetCap` (48). */
  WaveDirector.prototype.budgetFor = function (n) {
    var cfg = this.cfg;
    var b = cfg.budget;
    var k = Math.max(0, n - 1);
    var v = Math.round(b.base + b.step * k + b.accel * k * k);
    if (!isFinite(v) || v < 0) v = 0;
    if (cfg.budgetCap > 0 && v > cfg.budgetCap) v = cfg.budgetCap;
    return v;
  };

  /** Jefe de la oleada `n` (día 15/20) o null. Se calcula antes de la tropa para que la
      formación tardía (día 34) sepa si la oleada es de jefe y no se aplique en ella. */
  WaveDirector.prototype._bossFor = function (n) {
    var cfg = this.cfg;
    if (!(cfg.bossEvery > 0) || n < cfg.bossFromWave || ((n - cfg.bossFromWave) % cfg.bossEvery) !== 0) return null;
    var order = (cfg.bossCycle && cfg.bossCycle.length) ? cfg.bossCycle : [cfg.bossId || 'mano'];
    var k = Math.round((n - cfg.bossFromWave) / cfg.bossEvery);
    return order[((k % order.length) + order.length) % order.length] || cfg.bossId || 'mano';
  };

  /** Formación tardía de la oleada `n` (día 34) o null. Rota por oleada desde `late.fromWave`;
      las oleadas de jefe no llevan formación (sale el jefe y sus adds). */
  WaveDirector.prototype.formationFor = function (n) {
    var late = this.cfg.late;
    if (!late || !(late.fromWave > 0) || n < late.fromWave) return null;
    if (this._bossFor(n)) return null;
    var rot = late.rotation || [];
    if (!rot.length) return null;
    var id = rot[((n - late.fromWave) % rot.length + rot.length) % rot.length];
    var f = (late.formations || {})[id];
    if (!f || !Array.isArray(f.enemies) || !f.enemies.length) return null;
    return { id: id, name: f.name || id, enemies: f.enemies, pressure: f.pressure || 0, gapMul: f.gapMul || 1, event: f.event || null };
  };

  /** Rampa de presión tardía (0 en la oleada `fromWave`, sube 1 por oleada hasta `rampWaves`). */
  WaveDirector.prototype._lateRamp = function (n) {
    var late = this.cfg.late || {};
    if (!(late.fromWave > 0) || n < late.fromWave) return 0;
    return Math.min(late.rampWaves || 0, n - late.fromWave);
  };

  /** Pesos de sorteo de cada tipo en la oleada `n` (interpolados por el avance de la sesión).
      Día 19: los arquetipos nuevos (newTypes) no pesan nada hasta su oleada de entrada; desde
      ella pesan `weight` en toda la parte sin techo. Las oleadas 1 a 10 no cambian. */
  WaveDirector.prototype.weightsFor = function (n) {
    var t = this._progress(n);
    var out = {};
    var w = this.cfg.weights;
    for (var type in w.start) {
      if (!Object.prototype.hasOwnProperty.call(w.start, type)) continue;
      var a = w.start[type] || 0;
      var b = (w.end && w.end[type] !== undefined) ? w.end[type] : a;
      out[type] = a + (b - a) * t;
    }
    var nt = this.cfg.newTypes || {};
    for (var k in nt) {
      if (!Object.prototype.hasOwnProperty.call(nt, k)) continue;
      var def = nt[k];
      if (!def || !(def.weight > 0)) continue;
      out[k] = (n >= (def.fromWave || 0)) ? def.weight : 0;
    }
    return out;
  };

  WaveDirector.prototype._pickType = function (rng, weights, cost, remaining, allowBrute) {
    var types = [];
    var sum = 0;
    for (var type in weights) {
      if (!Object.prototype.hasOwnProperty.call(weights, type)) continue;
      if (type === 'brute' && !allowBrute) continue;
      if (!(weights[type] > 0)) continue;
      if ((cost[type] || 0) > remaining) continue;
      types.push(type);
      sum += weights[type];
    }
    if (!types.length) return null;
    var r = rng() * sum;
    for (var i = 0; i < types.length; i++) {
      r -= weights[types[i]];
      if (r < 0) return types[i];
    }
    return types[types.length - 1];
  };

  /** Baraja una copia de la lista con la semilla (Fisher-Yates). */
  WaveDirector.prototype._shuffle = function (list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  };

  WaveDirector.prototype._buildWave = function (n, rng, usedSeed) {
    var cfg = this.cfg;
    var t = this._progress(n);
    var maxMelee = this.maxMeleeFor(n);
    var boss = this._bossFor(n);
    var formation = this.formationFor(n);
    var list;
    var budget;
    if (n === 1 && Array.isArray(cfg.intro) && cfg.intro.length) {
      list = cfg.intro.slice();
      budget = list.reduce(function (s, type) { return s + (cfg.cost[type] || 0); }, 0);
    } else if (formation) {
      // Día 34: la oleada tardía usa la plantilla de la formación, barajada con su propio
      // generador (semilla + ':late:' + oleada) para no alterar la secuencia de las oleadas
      // anteriores ni la de las de jefe (misma semilla -> misma tropa, con o sin jefes).
      var lateRng = makeRng(String(usedSeed) + ':late:' + n);
      list = this._shuffle(formation.enemies, lateRng).slice(0, cfg.maxEnemies);
      budget = this.budgetFor(n);
    } else {
      budget = this.budgetFor(n);
      var remaining = budget;
      var allowBrute = n >= cfg.bruteFromWave;
      var weights = this.weightsFor(n);
      var cost = cfg.cost;
      list = [];
      // Mínimos por tipo: un hostigador (apoyo a distancia), un bruto cuando ya entran, y
      // suficientes cuerpo a cuerpo para llenar las plazas de presión de la oleada.
      list.push('harrier');
      remaining -= cost.harrier || 0;
      var brutes = 0;
      if (allowBrute) {
        list.push('brute');
        remaining -= cost.brute || 0;
        brutes = 1;
      }
      // Día 19: mínimo de un ejemplar de cada arquetipo nuevo ya desbloqueado (si el presupuesto
      // lo permite y cabe en el tope). Son roles distintos: acecho, control y apoyo.
      var nt = cfg.newTypes || {};
      for (var nk in nt) {
        if (!Object.prototype.hasOwnProperty.call(nt, nk)) continue;
        var nd = nt[nk];
        if (!nd || n < (nd.fromWave || 0)) continue;
        if ((cost[nk] || 0) > remaining || list.length >= cfg.maxEnemies) continue;
        list.push(nk);
        remaining -= cost[nk] || 0;
      }
      var stalkers = Math.max(1, maxMelee - brutes);
      for (var s = 0; s < stalkers; s++) {
        list.push('stalker');
        remaining -= cost.stalker || 0;
      }
      // Resto del presupuesto: sorteo ponderado que se inclina a hostigadores y brutos.
      // El presupuesto se gasta entero salvo que falte 1 punto o se llene `maxEnemies`.
      var guard = 0;
      while (remaining > 0 && list.length < cfg.maxEnemies && guard++ < 100) {
        var type = this._pickType(rng, weights, cost, remaining, allowBrute);
        if (!type) break;
        list.push(type);
        remaining -= cost[type] || 0;
      }
      list = this._shuffle(list, rng);
    }
    // Vida total (con los datos de enemigos del momento en que se genera; solo informativa).
    var types = (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.types) || {};
    var totalHp = 0;
    var threat = 0;
    var melee = 0;
    for (var i = 0; i < list.length; i++) {
      var ty = list[i];
      totalHp += (types[ty] && types[ty].maxHp) || 0;
      threat += cfg.cost[ty] || 0;
      if (!(types[ty] && types[ty].ranged)) melee++;
    }
    // Día 34: campos de la parte tardía. `power` es la dificultad efectiva: amenaza (coste de
    // la tropa) + presión de la formación + rampa por oleada, con tope `late.powerCap`. En las
    // oleadas 1-19 `power` = amenaza, así que la curva temprana no cambia.
    var late = cfg.late || null;
    var pressure = 0;
    var power = threat;
    var pulse = null;
    var eventId = null;
    var formationId = null;
    var formationName = null;
    if (late && late.fromWave > 0 && n >= late.fromWave) {
      var cap = late.powerCap > 0 ? late.powerCap : 64;
      if (formation) {
        pressure = formation.pressure + this._lateRamp(n);
        power = Math.min(cap, threat + pressure);
        pulse = { at: Math.max(1, Math.ceil(list.length / 2)), gapMul: formation.gapMul };
        eventId = formation.event;
        formationId = formation.id;
        formationName = formation.name;
      } else {
        pressure = this._lateRamp(n);
        power = Math.min(cap, (late.powerBase || 60) + Math.min(late.rampWaves || 0, n - late.fromWave));
      }
    }
    return {
      id: 'wave' + n,
      number: n,
      index: n - 1,
      title: 'Oleada ' + n,
      boss: boss,
      enemies: list,
      spawnGapMs: Math.round(lerp(cfg.spawnGapMs, t)),
      breakMs: Math.round(lerp(cfg.breakMs, t)),
      clearHeal: Math.round(lerp(cfg.clearHeal, t)),
      // Plazas de presión (día 12): nunca más plazas que cuerpo a cuerpo hay en la oleada.
      maxMelee: Math.min(maxMelee, melee),
      budget: budget,
      threat: threat,
      totalHp: totalHp,
      // Día 34: variedad tardía (null/0 en las oleadas 1-19 y en las de jefe sin formación).
      power: power,
      pressure: pressure,
      formation: formationId,
      formationName: formationName,
      event: eventId,
      pulse: pulse
    };
  };

  /** Recalcula la vida total y la amenaza de una oleada tras añadir un demonio. */
  WaveDirector.prototype._recount = function (w) {
    var cfg = this.cfg;
    var types = (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.types) || {};
    var hp = 0, threat = 0, melee = 0;
    for (var i = 0; i < w.enemies.length; i++) {
      var ty = w.enemies[i];
      hp += (types[ty] && types[ty].maxHp) || 0;
      threat += cfg.cost[ty] || 0;
      if (!(types[ty] && types[ty].ranged)) melee++;
    }
    w.totalHp = hp;
    w.threat = threat;
    w.maxMelee = Math.min(this.maxMeleeFor(w.number), melee);
  };

  /** Garantiza que la curva sea legible: respecto a la oleada anterior, la amenaza sube
      (estricta) y ni la cantidad de demonios ni la vida total bajan. Si hace falta, añade
      acechadores (el demonio más barato) hasta `maxEnemies`; con las plazas llenas (oleadas
      altas sin techo) mejora demonios (acechador -> bruto; si no, hostigador -> bruto, nunca
      el último hostigador) hasta lograrlo o hasta que todos sean brutos. Así la amenaza sube
      de forma acotada (tope: 15 brutos + 1 hostigador = 62) y luego se queda estable. */
  WaveDirector.prototype._ensureGrowth = function (w, prev) {
    if (!prev) return;
    var guard = 0;
    function needs() {
      return w.threat <= prev.threat || w.enemies.length < prev.enemies.length || w.totalHp < prev.totalHp;
    }
    while (guard++ < 100 && needs()) {
      if (w.enemies.length < this.cfg.maxEnemies) {
        w.enemies.push('stalker');
        this._recount(w);
        continue;
      }
      var changed = false;
      var i;
      for (i = 0; i < w.enemies.length && !changed; i++) {
        if (w.enemies[i] === 'stalker') { w.enemies[i] = 'brute'; changed = true; }
      }
      // Día 19: tras los acechadores se mejoran los arquetipos nuevos a bruto (el emboscador
      // primero, luego el controlador y el apoyo, dejando siempre al menos uno de cada uno para
      // que los roles sigan presentes en la parte sin techo).
      if (!changed) {
        var order = ['ambusher', 'controller', 'support'];
        for (var oi = 0; oi < order.length && !changed; oi++) {
          var kind = order[oi];
          var count = 0;
          for (i = 0; i < w.enemies.length; i++) if (w.enemies[i] === kind) count++;
          if (count <= 1) continue;
          for (i = 0; i < w.enemies.length && !changed; i++) {
            if (w.enemies[i] === kind) { w.enemies[i] = 'brute'; changed = true; }
          }
        }
      }
      if (!changed) {
        // Solo se mejora un hostigador si queda otro (siempre hay al menos uno a distancia).
        var harriers = 0;
        for (i = 0; i < w.enemies.length; i++) if (w.enemies[i] === 'harrier') harriers++;
        if (harriers > 1) {
          for (i = 0; i < w.enemies.length && !changed; i++) {
            if (w.enemies[i] === 'harrier') { w.enemies[i] = 'brute'; changed = true; }
          }
        }
      }
      if (!changed) break; // tope: todos brutos salvo un hostigador; crecimiento estable
      this._recount(w);
    }
  };

  /** Índices de los demonios élite de una oleada (día 19). Determinista y con su propio
      generador (semilla + ':elites:' + oleada), así no altera la secuencia de las oleadas:
      la composición de `enemies` y su orden son exactamente los de siempre. Reglas (datos en
      DS.ENEMY_CONFIG.elites): desde `fromWave`, cada `everyWaves` oleadas (5, 15, 25...),
      `perWave` élites (o `perWaveLate` desde `lateFromWave`), nunca en oleadas de jefe, nunca
      el índice 0 (la primera marca de la oleada es normal), y máximo `enemies.length - 1`. */
  WaveDirector.prototype._pickElites = function (n, usedSeed, wave, list) {
    var ec = (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.elites) || null;
    if (!ec || ec.enabled === false || !(ec.fromWave > 0)) return [];
    if (n < ec.fromWave) return [];
    var every = ec.everyWaves > 0 ? ec.everyWaves : 1;
    if ((n - ec.fromWave) % every !== 0) return [];
    if (wave && wave.boss) return [];
    var want = ec.perWave > 0 ? ec.perWave : 1;
    if (ec.lateFromWave > 0 && n >= ec.lateFromWave && ec.perWaveLate > 0) want = ec.perWaveLate;
    var rng = makeRng(String(usedSeed) + ':elites:' + n);
    var cands = [];
    for (var i = 1; i < list.length; i++) cands.push(i);
    var out = [];
    while (out.length < want && cands.length > 0) {
      var k = Math.floor(rng() * cands.length);
      if (k >= cands.length) k = cands.length - 1;
      out.push(cands.splice(k, 1)[0]);
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  };

  /** Devuelve las `count` primeras oleadas (por defecto `waves`, la sesión de 10), en orden.
      Misma semilla -> mismo resultado. Sin techo (día 14): con `count` mayor que 10 el
      director sigue generando (oleada 11, 12, ...) con la misma secuencia pseudoaleatoria y
      la curva acotada; las 10 primeras son idénticas sea cual sea `count`. Día 19: cada
      oleada lleva `elites` (índices de `enemies` que son variantes élite). */
  WaveDirector.prototype.generate = function (seed, count) {
    var cfg = this.cfg;
    var usedSeed = (seed === undefined) ? cfg.seed : seed;
    var rng = makeRng(usedSeed);
    var out = [];
    var req = (count === undefined) ? cfg.waves : count;
    var total = Math.floor(Number(req));
    if (!isFinite(total) || total < 0) total = 0;
    for (var n = 1; n <= total; n++) {
      var w = this._buildWave(n, rng, usedSeed);
      // Día 34: las oleadas con formación tardía ya traen su presión calculada; no se saturan
      // a bruto como antes (eso borraría la variedad). El resto sigue con la regla de siempre.
      if (!w.formation) {
        this._ensureGrowth(w, out[out.length - 1]);
        // Antes de la parte tardía la dificultad efectiva es la amenaza de la tropa final
        // (tras el crecimiento); en las oleadas de jefe tardías manda la rampa de `late`.
        var late = this.cfg.late;
        if (!(late && late.fromWave > 0 && w.number >= late.fromWave)) w.power = w.threat;
      }
      w.elites = this._pickElites(w.number, usedSeed, w, w.enemies);
      out.push(w);
    }
    return out;
  };

  /** Resumen para pruebas, documentos y depuración (sin efectos). */
  WaveDirector.prototype.describe = function (seed, count) {
    var waves = this.generate(seed, count);
    return waves.map(function (w) {
      return {
        n: w.number,
        boss: w.boss || null,
        enemies: w.enemies.length,
        stalkers: w.enemies.filter(function (t) { return t === 'stalker'; }).length,
        brutes: w.enemies.filter(function (t) { return t === 'brute'; }).length,
        harriers: w.enemies.filter(function (t) { return t === 'harrier'; }).length,
        ambushers: w.enemies.filter(function (t) { return t === 'ambusher'; }).length,
        controllers: w.enemies.filter(function (t) { return t === 'controller'; }).length,
        supporters: w.enemies.filter(function (t) { return t === 'support'; }).length,
        elites: (w.elites || []).length,
        threat: w.threat,
        totalHp: w.totalHp,
        power: w.power,
        formation: w.formation || null,
        event: w.event || null,
        maxMelee: w.maxMelee,
        spawnGapMs: w.spawnGapMs,
        breakMs: w.breakMs,
        clearHeal: w.clearHeal
      };
    });
  };

  DS.WaveDirector = WaveDirector;
  DS.waveDirectorInternals = { hashSeed: hashSeed, makeRng: makeRng };
})(typeof window !== 'undefined' ? window : globalThis);
