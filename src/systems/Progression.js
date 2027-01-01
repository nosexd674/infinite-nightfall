/* Progresión del jugador (días 8-9): XP, nivel, oferta de 3 cartas de mejora, modificadores y
   sinergias entre mejoras. Sin DOM y sin dependencias de la escena: RunScene lo usa, main.js solo
   pinta las cartas.
   - La curva de XP, las 20 mejoras y las sinergias salen de DS.PROGRESSION_CONFIG.
   - Todos los efectos (mejoras y sinergias) se calculan en getModifiers() y se aplican en UN
     solo lugar: applyTo(). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function cfg() {
    return DS.PROGRESSION_CONFIG || { xp: { base: 30, growth: 1.32 }, enemyXp: {}, upgrades: [], synergies: [], cardsShown: 3 };
  }

  function Progression(options) {
    options = options || {};
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.styleId = typeof options.styleId === 'string' ? options.styleId : '';
    this.reset();
  }

  /** Estilo alternativo equipado ('' = base). Las sinergias con `style` solo valen con ese id. */
  Progression.prototype.setStyle = function (styleId) {
    this.styleId = typeof styleId === 'string' ? styleId : '';
    return this.styleId;
  };

  Progression.prototype.reset = function () {
    this.level = 1;
    this.xp = 0;            // XP acumulada dentro del nivel actual
    this.totalXp = 0;       // XP total conseguida en la partida
    this.pendingChoices = 0; // subidas de nivel pendientes de elegir carta
    this.stacks = {};       // id de mejora -> niveles elegidos
    this.picked = [];       // una entrada { id, name, level } por carta elegida (en orden)
    this.offer = null;      // array de mejoras ofrecidas mientras se elige (o null)
    this.modifiers = null;  // último resultado de getModifiers()
    this.offersOpened = 0;
    this.offerIndex = 0;
    this.doubles = 0;       // veces que la suerte de cartas ha dado un nivel extra
  };

  /** XP que cuesta pasar del nivel `level` al siguiente. Crece sin tope. */
  Progression.prototype.xpToNext = function (level) {
    var c = cfg().xp || {};
    var base = c.base || 30;
    var growth = c.growth || 1.32;
    var l = level > 1 ? Math.floor(level) : 1;
    return Math.max(1, Math.round(base * Math.pow(growth, l - 1)));
  };

  Progression.prototype.getXpToNext = function () { return this.xpToNext(this.level); };

  Progression.prototype.xpForEnemy = function (type) {
    var table = cfg().enemyXp || {};
    var v = table[type];
    return v > 0 ? v : 0;
  };

  /**
   * Suma XP y sube de nivel tantas veces como haga falta (el sobrante pasa al nivel siguiente).
   * Devuelve cuántos niveles se han ganado.
   */
  Progression.prototype.addXp = function (amount) {
    if (!(amount > 0)) return 0;
    this.totalXp += amount;
    this.xp += amount;
    var gained = 0;
    var guard = 0;
    var need = this.getXpToNext();
    while (this.xp >= need && guard++ < 1000) {
      this.xp -= need;
      this.level++;
      this.pendingChoices++;
      gained++;
      need = this.getXpToNext();
    }
    return gained;
  };

  Progression.prototype.hasPending = function () { return this.pendingChoices > 0; };
  Progression.prototype.isOffering = function () { return !!this.offer; };
  Progression.prototype.getStack = function (id) { return this.stacks[id] || 0; };

  /** Mejoras que aún no están al máximo (candidatas válidas para una carta). */
  Progression.prototype.getAvailableUpgrades = function () {
    var list = cfg().upgrades || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var max = u.maxLevel > 0 ? u.maxLevel : 1;
      if (this.getStack(u.id) < max) out.push(u);
    }
    return out;
  };

  /**
   * Abre una oferta de cartas si hay una subida pendiente y no hay oferta activa.
   * La oferta tiene hasta `cardsShown` (3) mejoras válidas, sin ids repetidos y sin mejoras al máximo.
   */
  Progression.prototype.beginOffer = function () {
    if (this.offer) return this.offer;
    if (this.pendingChoices <= 0) return null;
    var pool = this.getAvailableUpgrades();
    if (pool.length === 0) return null; // todas las mejoras están al máximo: no hay cartas válidas
    // Mezcla determinista con el rng (Fisher-Yates).
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(this.rng() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    var want = cfg().cardsShown || 3;
    var offer = [];
    for (var k = 0; k < want && k < pool.length; k++) offer.push(pool[k]);
    // Día 32 (QA BUG-07): si quedan 1 o 2 mejoras válidas, se completa la oferta con las
    // cartas de relleno (repetibles) hasta tener siempre 3 cartas distintas.
    if (offer.length < want) {
      var fills = cfg().fillers || [];
      for (var f = 0; f < fills.length && offer.length < want; f++) {
        var fl = fills[f];
        var dup = false;
        for (var q = 0; q < offer.length; q++) if (offer[q].id === fl.id) dup = true;
        if (!dup) offer.push(fl);
      }
    }
    this.offer = offer;
    this.offerIndex++;
    this.offersOpened++;
    return offer;
  };

  /** Sinergias activas para un mapa de pilas concreto (objetos de la configuración). */
  Progression.prototype._activeSynergiesFor = function (stacks) {
    var syn = cfg().synergies || [];
    var out = [];
    var styleId = this.styleId || '';
    for (var i = 0; i < syn.length; i++) {
      var s = syn[i];
      var req = s.requires || [];
      var ok = !s.style || s.style === styleId;
      for (var j = 0; ok && j < req.length; j++) {
        var need = req[j].level > 0 ? req[j].level : 1;
        if ((stacks[req[j].id] || 0) < need) { ok = false; break; }
      }
      if (ok) out.push(s);
    }
    return out;
  };

  /** Sinergias activas ahora mismo: [{ id, name, desc, requires, effects }]. */
  Progression.prototype.getActiveSynergies = function () {
    return this._activeSynergiesFor(this.stacks);
  };

  /** Sinergias que se activarían al elegir la mejora `id` (teniendo en cuenta sus pilas actuales). */
  Progression.prototype.getSynergiesForPick = function (id) {
    var now = this.getActiveSynergies();
    var nowIds = {};
    for (var i = 0; i < now.length; i++) nowIds[now[i].id] = true;
    var sim = {};
    var key;
    for (key in this.stacks) if (Object.prototype.hasOwnProperty.call(this.stacks, key)) sim[key] = this.stacks[key];
    sim[id] = (sim[id] || 0) + 1;
    var after = this._activeSynergiesFor(sim);
    var out = [];
    for (var j = 0; j < after.length; j++) if (!nowIds[after[j].id]) out.push(after[j]);
    return out;
  };

  /** Datos de la oferta actual para la interfaz: [{ index, id, name, desc, level, maxLevel, synergy, synergies, notice, inactive }]. */
  Progression.prototype.getOfferInfo = function () {
    if (!this.offer) return null;
    var out = [];
    for (var i = 0; i < this.offer.length; i++) {
      var u = this.offer[i];
      var newSyn = this.getSynergiesForPick(u.id);
      var names = [];
      var ids = [];
      for (var k = 0; k < newSyn.length; k++) { names.push(newSyn[k].name); ids.push(newSyn[k].id); }
      // Mejora condicional de estilo base (día 47): la carta avisa si está o no activa.
      var off = !!(u.baseStyle && this.styleId);
      out.push({
        index: i,
        id: u.id,
        name: u.name,
        desc: u.desc,
        level: u.repeatable ? 1 : this.getStack(u.id) + 1,
        maxLevel: u.maxLevel,
        synergy: names.length ? names.join(' · ') : null,
        synergies: ids,
        notice: u.baseStyle ? (off ? 'No activa: requiere estilo base.' : 'Activa: solo con estilo base.') : null,
        inactive: off
      });
    }
    return out;
  };

  /**
   * Elige la carta `index` de la oferta actual. Apunta la mejora, descuenta la subida pendiente
   * y cierra la oferta. Devuelve la mejora elegida (o null si no había oferta o el índice no vale).
   * La suerte de cartas ("Dado cargado") puede dar 1 nivel extra a la mejora elegida (hasta su máximo);
   * la probabilidad se calcula con las pilas de antes de elegir (la propia carta no se aumenta a sí misma).
   * Si quedan más subidas pendientes, el llamador debe volver a llamar a beginOffer().
   */
  Progression.prototype.choose = function (index) {
    if (!this.offer) return null;
    if (!(index >= 0) || index >= this.offer.length || Math.floor(index) !== index) return null;
    var u = this.offer[index];
    var max = u.maxLevel > 0 ? u.maxLevel : 1;
    var luck = this.getModifiers().luckChance || 0;
    // Las cartas de relleno (día 32, BUG-07) son repetibles: no se acumulan ni tienen suerte.
    var repeatable = !!u.repeatable;
    var before = repeatable ? 0 : this.getStack(u.id);
    var stack = before + 1;
    var bonus = 0;
    if (!repeatable && luck > 0 && stack < max && this.rng() < luck) bonus = 1;
    stack = Math.min(max, stack + bonus);
    if (bonus > 0) this.doubles++;
    if (!repeatable) this.stacks[u.id] = stack;
    this.picked.push({ id: u.id, name: u.name, level: stack });
    this.offer = null;
    this.pendingChoices = Math.max(0, this.pendingChoices - 1);
    this.modifiers = this.getModifiers();
    return u;
  };

  /** Cierra la oferta sin elegir (p. ej. si el jugador muere mientras tanto). */
  Progression.prototype.cancelOffer = function () {
    var had = !!this.offer;
    this.offer = null;
    return had;
  };

  /** Aplica un efecto { stat, mul|add } a los modificadores `times` veces. */
  Progression.prototype._applyOne = function (out, eff, times) {
    if (!eff || !(times > 0)) return;
    var st = eff.stat;
    if (!Object.prototype.hasOwnProperty.call(out, st)) return;
    if (eff.mul !== undefined) out[st] = out[st] * Math.pow(eff.mul, times);
    else if (eff.add !== undefined) out[st] = out[st] + eff.add * times;
  };

  /**
   * Calcula todos los modificadores de la partida a partir de las mejoras elegidas y, después,
   * las sinergias activas (en el orden de la configuración). Valores base (sin mejoras):
   * daño ×1, velocidades ×1, alcances ×1, aturdimiento de parry +0, ventana de parry +0,
   * contragolpe ×1, coste de bloqueo ×1, daño a aturdidos ×1, daño recibido ×1, vida máxima y
   * resistencia de los datos de combate, velocidad de movimiento de los datos del jugador,
   * curación por oleada de la sesión, curación por muerte 0, XP ×1 y suerte de cartas 0.
   */
  Progression.prototype.getModifiers = function (base) {
    base = base || {};
    var cc = DS.COMBAT_CONFIG || { defense: { maxHp: 100, stamina: { max: 60 } } };
    var def = cc.defense || {};
    var sc = DS.SESSION_CONFIG || {};
    var pl = (DS.CONFIG && DS.CONFIG.player) || {};
    var out = {
      damageMul: base.damageMul > 0 ? base.damageMul : 1,
      attackSpeed: 1,
      heavyReachMul: 1,
      lightReachMul: 1,
      areaMul: 1,
      parryStunAdd: 0,
      parryWindowAdd: 0,
      parryCounterMul: 1,
      maxHp: base.maxHp > 0 ? base.maxHp : (def.maxHp || 100),
      maxStamina: base.maxStamina > 0 ? base.maxStamina : ((def.stamina && def.stamina.max) || 60),
      blockCostMul: 1,
      dodgeCooldownMul: 1,
      moveSpeed: base.moveSpeed > 0 ? base.moveSpeed : (pl.maxSpeed || 120),
      waveHeal: sc.waveClearHeal || 0,
      killHeal: 0,
      xpMul: 1,
      luckChance: 0,
      stunnedDamageMul: 1,
      damageTakenMul: 1
    };
    var list = cfg().upgrades || [];
    var i, k;
    for (i = 0; i < list.length; i++) {
      var u = list[i];
      var stack = this.getStack(u.id);
      if (!stack) continue;
      // Día 47: las mejoras con `baseStyle` solo actúan con el estilo base (styleId '').
      if (u.baseStyle && this.styleId) continue;
      if (u.effects && u.effects.length) {
        for (k = 0; k < u.effects.length; k++) this._applyOne(out, u.effects[k], stack);
      } else {
        this._applyOne(out, u.effect, stack);
      }
    }
    // Sinergias: se aplican después de las mejoras, una vez cada una, si se cumplen sus requisitos.
    var syn = this.getActiveSynergies();
    for (i = 0; i < syn.length; i++) {
      var fx = syn[i].effects || [];
      for (k = 0; k < fx.length; k++) this._applyOne(out, fx[k], 1);
    }
    this.modifiers = out;
    return out;
  };

  /**
   * ÚNICO lugar donde se aplican los efectos de las mejoras y sinergias:
   * - damageMul: daño de todos los golpes del jugador.
   * - attackSpeed: velocidad con la que avanzan las fases de sus ataques.
   * - heavyReachMul / lightReachMul: alcance del pesado / de los ligeros.
   * - areaMul: ancho (área) de las hitboxes de todos sus ataques.
   * - parryStunAdd: ms extra de aturdimiento cuando un parry acierta.
   * - parryWindowAdd: ms extra de ventana de parry al pulsar guardia.
   * - parryCounterMul: multiplicador del primer golpe tras un parry.
   * - maxHp / maxStamina: máximos del jugador (y cura/rellena el incremento al subir).
   * - blockCostMul: multiplicador de la resistencia gastada al bloquear.
   * - moveSpeed: velocidad máxima de movimiento.
   * - stunnedDamageMul: multiplicador del daño a demonios aturdidos.
   * - damageTakenMul: multiplicador del daño recibido (Piel de hierro / Furia ciega / Muro de acero).
   * - waveHeal / killHeal / xpMul: los lee RunScene (curación por oleada, curación al matar, XP).
   * - luckChance: lo lee Progression.choose() (probabilidad de nivel extra en la carta).
   */
  Progression.prototype.applyTo = function (combat, player, base) {
    var m = this.getModifiers(base);
    if (combat) {
      combat.damageMul = m.damageMul;
      combat.attackSpeedMul = m.attackSpeed;
      combat.heavyReachMul = m.heavyReachMul;
      combat.lightReachMul = m.lightReachMul;
      combat.areaMul = m.areaMul;
      combat.parryStunAdd = m.parryStunAdd;
      combat.parryWindowAdd = m.parryWindowAdd;
      combat.parryCounterMul = m.parryCounterMul;
      combat.blockCostMul = m.blockCostMul;
      combat.stunnedDamageMul = m.stunnedDamageMul;
      combat.damageTakenMul = m.damageTakenMul;
      combat.dodgeCooldownMul = m.dodgeCooldownMul;
      if (typeof combat.setMaxHp === 'function') combat.setMaxHp(m.maxHp);
      if (typeof combat.setMaxStamina === 'function') combat.setMaxStamina(m.maxStamina);
    }
    if (player && m.moveSpeed > 0) player.maxSpeed = m.moveSpeed;
    return m;
  };

  /** Resumen de mejoras elegidas para la pantalla de resultado: [{ id, name, level }]. */
  Progression.prototype.getPickedSummary = function () {
    var out = [], idx = {};
    for (var i = 0; i < this.picked.length; i++) {
      var p = this.picked[i];
      if (idx[p.id] !== undefined) { out[idx[p.id]].level = p.level; continue; }
      idx[p.id] = out.length;
      out.push({ id: p.id, name: p.name, level: p.level });
    }
    return out;
  };

  DS.Progression = Progression;
})(typeof window !== 'undefined' ? window : globalThis);
