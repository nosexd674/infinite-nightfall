/* Progresión del jugador (día 8): XP, nivel, oferta de 3 cartas de mejora y modificadores.
   Sin DOM y sin dependencias de la escena: RunScene lo usa, main.js solo pinta las cartas.
   - La curva de XP y las mejoras salen de DS.PROGRESSION_CONFIG.
   - Todos los efectos de las mejoras se aplican en UN solo lugar: applyTo(). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function cfg() {
    return DS.PROGRESSION_CONFIG || { xp: { base: 30, growth: 1.32 }, enemyXp: {}, upgrades: [], cardsShown: 3 };
  }

  function Progression(options) {
    options = options || {};
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.reset();
  }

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
    var want = Math.min(cfg().cardsShown || 3, pool.length);
    var offer = [];
    for (var k = 0; k < want; k++) offer.push(pool[k]);
    this.offer = offer;
    this.offerIndex++;
    this.offersOpened++;
    return offer;
  };

  /** Datos de la oferta actual para la interfaz: [{ index, id, name, desc, level, maxLevel }]. */
  Progression.prototype.getOfferInfo = function () {
    if (!this.offer) return null;
    var out = [];
    for (var i = 0; i < this.offer.length; i++) {
      var u = this.offer[i];
      out.push({
        index: i,
        id: u.id,
        name: u.name,
        desc: u.desc,
        level: this.getStack(u.id) + 1,
        maxLevel: u.maxLevel
      });
    }
    return out;
  };

  /**
   * Elige la carta `index` de la oferta actual. Apunta la mejora, descuenta la subida pendiente
   * y cierra la oferta. Devuelve la mejora elegida (o null si no había oferta o el índice no vale).
   * Si quedan más subidas pendientes, el llamador debe volver a llamar a beginOffer().
   */
  Progression.prototype.choose = function (index) {
    if (!this.offer) return null;
    if (!(index >= 0) || index >= this.offer.length || Math.floor(index) !== index) return null;
    var u = this.offer[index];
    this.stacks[u.id] = this.getStack(u.id) + 1;
    this.picked.push({ id: u.id, name: u.name, level: this.stacks[u.id] });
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

  /**
   * Calcula todos los modificadores de la partida a partir de las mejoras elegidas.
   * Valores base (sin mejoras): daño ×1, alcance del pesado ×1, velocidad de ataque ×1,
   * aturdimiento de parry +0, vida máxima y resistencia de los datos de combate, velocidad de
   * movimiento de los datos del jugador y curación por oleada de la sesión.
   */
  Progression.prototype.getModifiers = function () {
    var cc = DS.COMBAT_CONFIG || { defense: { maxHp: 100, stamina: { max: 60 } } };
    var def = cc.defense || {};
    var sc = DS.SESSION_CONFIG || {};
    var pl = (DS.CONFIG && DS.CONFIG.player) || {};
    var out = {
      damageMul: 1,
      attackSpeed: 1,
      heavyReachMul: 1,
      parryStunAdd: 0,
      maxHp: def.maxHp || 100,
      maxStamina: (def.stamina && def.stamina.max) || 60,
      moveSpeed: pl.maxSpeed || 120,
      waveHeal: sc.waveClearHeal || 0
    };
    var list = cfg().upgrades || [];
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      var stack = this.getStack(u.id);
      if (!stack || !u.effect) continue;
      var st = u.effect.stat;
      if (!Object.prototype.hasOwnProperty.call(out, st)) continue;
      if (u.effect.mul !== undefined) out[st] = out[st] * Math.pow(u.effect.mul, stack);
      else if (u.effect.add !== undefined) out[st] = out[st] + u.effect.add * stack;
    }
    this.modifiers = out;
    return out;
  };

  /**
   * ÚNICO lugar donde se aplican los efectos de las mejoras:
   * - damageMul: daño de todos los golpes del jugador.
   * - attackSpeed: velocidad con la que avanzan las fases de sus ataques.
   * - heavyReachMul: alcance del ataque pesado.
   * - parryStunAdd: ms extra de aturdimiento cuando un parry acierta.
   * - maxHp / maxStamina: máximos del jugador (y cura el incremento al subir).
   * - moveSpeed: velocidad máxima de movimiento.
   * - waveHeal: vida que recupera al despejar una oleada (lo lee RunScene en modifiers).
   */
  Progression.prototype.applyTo = function (combat, player) {
    var m = this.getModifiers();
    if (combat) {
      combat.damageMul = m.damageMul;
      combat.attackSpeedMul = m.attackSpeed;
      combat.heavyReachMul = m.heavyReachMul;
      combat.parryStunAdd = m.parryStunAdd;
      if (typeof combat.setMaxHp === 'function') combat.setMaxHp(m.maxHp);
      if (typeof combat.setMaxStamina === 'function') combat.setMaxStamina(m.maxStamina);
    }
    if (player && m.moveSpeed > 0) player.maxSpeed = m.moveSpeed;
    return m;
  };

  /** Resumen de mejoras elegidas para la pantalla de resultado: [{ id, name, level }]. */
  Progression.prototype.getPickedSummary = function () {
    return this.picked.map(function (p) { return { id: p.id, name: p.name, level: p.level }; });
  };

  DS.Progression = Progression;
})(typeof window !== 'undefined' ? window : globalThis);
