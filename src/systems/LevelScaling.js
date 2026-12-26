/* Escalado por nivel (día 14): módulo de datos y lógica, sin estado de juego.
   Lee la curva de `DS.SCALING_CONFIG`, los valores base de `DS.ENEMY_CONFIG.types` y la XP
   base de `DS.PROGRESSION_CONFIG.enemyXp`. No dibuja, no lee entradas y no usa azar global, reloj ni red:
   la misma entrada da siempre el mismo resultado.

   API:
   - clampLevel(level): entero entre minLevel y maxLevel (1..30); entrada inválida -> minLevel.
   - mulFor(kind, level): multiplicador ('hp' | 'damage' | 'speed' | 'xp') en tramos de step.
   - enemyStats(type, level): { level, maxHp, damage, speed, retreatSpeed, shotSpeed, xp,
     hpMul, damageMul, speedMul, xpMul } ya redondeado y con mínimos (nunca 0, NaN ni infinito).
   - xpFor(type, level): XP base que da ese demonio en ese nivel.
   - applyToCfg(type, level): copia de la configuración del tipo con los campos escalados
     (maxHp, damage, speed, retreatSpeed, shotSpeed). El resto de campos (alcance, aviso,
     tiempo de reacción, tejado de daño...) no se escala: la legibilidad no se toca. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var KINDS = ['hp', 'damage', 'speed', 'xp'];

  function config() { return DS.SCALING_CONFIG || {}; }

  function enemyTypes() {
    return (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.types) || {};
  }

  function xpTable() {
    return (DS.PROGRESSION_CONFIG && DS.PROGRESSION_CONFIG.enemyXp) || {};
  }

  /** Nivel de escalado válido: entero entre minLevel y maxLevel (1..30). */
  function clampLevel(level) {
    var c = config();
    var min = c.minLevel || 1;
    var max = c.maxLevel || 30;
    var n = Math.floor(Number(level));
    if (!isFinite(n)) n = min;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  /** Multiplicador de la magnitud `kind` en el nivel `level` (en tramos de `step`). */
  function mulFor(kind, level) {
    var c = config();
    var curve = (c.curve && c.curve[kind]) || null;
    if (!curve) return 1;
    var k = clampLevel(level) - 1;
    var v = 1 + (curve.lin || 0) * k + (curve.quad || 0) * k * k;
    var step = c.step || 0.01;
    v = Math.round(v / step) * step;
    v = Math.round(v * 1000) / 1000;
    if (!isFinite(v) || v < 1) v = 1;
    if (curve.max && v > curve.max) v = curve.max;
    return v;
  }

  function minOf(kind) {
    var min = config().min || {};
    var v = min[kind];
    return (v > 0) ? v : 1;
  }

  /** Entero escalado con mínimo: nunca 0, NaN, negativo ni infinito. */
  function scaledInt(base, mul, kind) {
    var v = Math.round((base > 0 ? base : 0) * mul);
    var m = minOf(kind);
    if (!isFinite(v) || v < m) v = m;
    return v;
  }

  /** Velocidad en px/s con un decimal y mínimo (nunca 0 ni negativa). */
  function scaledSpeed(base, mul) {
    var v = Math.round((base > 0 ? base : 0) * mul * 10) / 10;
    var m = minOf('speed');
    if (!isFinite(v) || v < m) v = m;
    return v;
  }

  /** Datos de la variante élite (día 19): DS.ENEMY_CONFIG.elites o null si no está activa. */
  function eliteCfg() {
    var e = DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.elites;
    return (e && e.enabled !== false) ? e : null;
  }

  /** Multiplicadores de la variante élite (todos 1 si no es élite o no hay datos). */
  function eliteMuls(elite) {
    var e = elite ? eliteCfg() : null;
    if (!e) return { hp: 1, damage: 1, speed: 1, xp: 1 };
    return {
      hp: e.hpMul > 0 ? e.hpMul : 1,
      damage: e.damageMul > 0 ? e.damageMul : 1,
      speed: e.speedMul > 0 ? e.speedMul : 1,
      xp: e.xpMul > 0 ? e.xpMul : 1
    };
  }

  /** XP base de un tipo de demonio en un nivel (recompensa escalada). `elite` opcional
      (día 19): multiplica la XP por `elites.xpMul`. */
  function xpFor(type, level, elite) {
    var base = xpTable()[type];
    if (!(base > 0)) return 0;
    var em = eliteMuls(elite);
    return scaledInt(base, mulFor('xp', level) * em.xp, 'xp');
  }

  /** Estadísticas escaladas de un tipo de demonio en un nivel (objeto nuevo, sin efectos).
      `elite` opcional (día 19): aplica los multiplicadores de élite encima del escalado
      (vida, daño, velocidad, XP y `healAmount` del apoyo). */
  function enemyStats(type, level, elite) {
    var types = enemyTypes();
    if (!types[type]) type = 'stalker'; // tipo desconocido -> acechador (base segura)
    var base = types[type] || {};
    var L = clampLevel(level);
    var hpMul = mulFor('hp', L);
    var damageMul = mulFor('damage', L);
    var speedMul = mulFor('speed', L);
    var xpMul = mulFor('xp', L);
    var em = eliteMuls(elite);
    var out = {
      type: type,
      elite: !!elite,
      level: L,
      hpMul: hpMul,
      damageMul: damageMul,
      speedMul: speedMul,
      xpMul: xpMul,
      maxHp: scaledInt(base.maxHp, hpMul * em.hp, 'hp'),
      damage: base.damage > 0 ? scaledInt(base.damage, damageMul * em.damage, 'damage') : 0,
      speed: scaledSpeed(base.speed, speedMul * em.speed),
      xp: xpFor(type, L, elite)
    };
    if (base.retreatSpeed !== undefined) out.retreatSpeed = scaledSpeed(base.retreatSpeed, speedMul * em.speed);
    if (base.shotSpeed !== undefined) out.shotSpeed = scaledSpeed(base.shotSpeed, speedMul * em.speed);
    if (base.healAmount > 0) out.healAmount = scaledInt(base.healAmount, hpMul * em.hp, 'hp');
    return out;
  }

  /** Copia de la configuración del tipo con la vida, el daño, las velocidades y la curación
      (apoyo) escaladas; `elite` opcional (día 19) aplica encima los multiplicadores de élite. */
  function applyToCfg(type, level, elite) {
    var types = enemyTypes();
    var base = types[type] || types.stalker || {};
    var st = enemyStats(type, level, elite);
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    out.maxHp = st.maxHp;
    out.damage = st.damage;
    out.speed = st.speed;
    if (base.retreatSpeed !== undefined) out.retreatSpeed = st.retreatSpeed;
    if (base.shotSpeed !== undefined) out.shotSpeed = st.shotSpeed;
    if (base.healAmount !== undefined) out.healAmount = st.healAmount;
    return out;
  }

  DS.LevelScaling = {
    KINDS: KINDS,
    clampLevel: clampLevel,
    mulFor: mulFor,
    xpFor: xpFor,
    enemyStats: enemyStats,
    applyToCfg: applyToCfg
  };
})(typeof window !== 'undefined' ? window : globalThis);
