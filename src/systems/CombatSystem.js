/* Sistema de combate (días 5-6): ataques por fases (en ms) con hitbox activa solo en la fase
   activa, un golpe por objetivo y ataque, daño, hitstop, retroceso, números flotantes, contador
   de combo; y defensa del propietario: esquiva con i-frames, guardia con resistencia, parry y
   aturdimiento por guardia rota. La interfaz de objetivo es:
   { id, alive, x, y, getHurtbox(), takeDamage(dmg, info) }. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /** Hitbox del ataque: rectángulo delante del atacante según su orientación cardinal. */
  function computeHitbox(x, y, facingVector, def) {
    var fx = facingVector.x;
    var fy = facingVector.y;
    var reach = def.reach;
    var width = def.width;
    if (Math.abs(fx) >= Math.abs(fy)) {
      if (fx >= 0) return { x: x, y: y - width / 2, w: reach, h: width };
      return { x: x - reach, y: y - width / 2, w: reach, h: width };
    }
    if (fy >= 0) return { x: x - width / 2, y: y, w: width, h: reach };
    return { x: x - width / 2, y: y - reach, w: width, h: reach };
  }

  function CombatSystem(owner, config) {
    this.owner = owner || { x: 0, y: 0, facingVector: { x: 0, y: 1 } };
    this.cfg = config || DS.COMBAT_CONFIG || {};
    this.chain = (this.cfg.lightChain || []).slice();
    var dn = this.cfg.damageNumber || {};
    this.poolSize = dn.poolSize || 24;
    this._numbers = [];
    for (var i = 0; i < this.poolSize; i++) {
      this._numbers.push({ active: false, x: 0, y: 0, value: 0, ageMs: 0, lifeMs: 0 });
    }
    this.reset();
  }

  CombatSystem.rectsOverlap = rectsOverlap;
  CombatSystem.computeHitbox = computeHitbox;

  /**
   * Aplica un personaje (día 16): sustituye la configuración base de combate por la del
   * personaje (cadena ligera, pesado, esquiva, guardia/parry, vida y resistencia máximas).
   * No toca el estado ni los modificadores: lo llama DS.Characters.applyTo. Sin llamar a esto,
   * el sistema usa DS.COMBAT_CONFIG (Tanjiro).
   */
  CombatSystem.prototype.setCharacter = function (char) {
    if (!char) return;
    this.character = char;
    var base = DS.COMBAT_CONFIG || {};
    var baseDef = base.defense || {};
    var baseSt = baseDef.stamina || {};
    var merged = {};
    var k;
    for (k in base) merged[k] = base[k];
    merged.lightChain = char.lightChain || base.lightChain || [];
    merged.heavyAttack = char.heavyAttack || base.heavyAttack;
    merged.dodge = char.dodge || base.dodge;
    var def = {};
    for (k in baseDef) def[k] = baseDef[k];
    def.maxHp = char.maxHp;
    def.stamina = {
      max: char.stamina,
      blockCost: baseSt.blockCost,
      regenDelayMs: baseSt.regenDelayMs,
      regenPerSec: baseSt.regenPerSec
    };
    def.guard = char.guard || baseDef.guard;
    def.parry = char.parry || baseDef.parry;
    merged.defense = def;
    this.cfg = merged;
    this.chain = (merged.lightChain || []).slice();
    this.skillDefs = char.skills || {};
  };

  CombatSystem.prototype.reset = function () {
    var def = this.cfg.defense || {};
    var st = def.stamina || {};
    this.state = 'idle';          // 'idle' | 'attack' | 'skill' | 'dodge' | 'guard' | 'recovery' | 'stun'
    this.stepIndex = -1;          // 0..2 dentro de lightChain (-1 en el pesado o fuera de ataque)
    this.attack = null;           // definición del golpe actual
    this.heavy = false;           // true = el golpe actual es el ataque pesado
    this.t = 0;                   // ms transcurridos del golpe actual
    this.buffered = false;        // pulsación guardada para encadenar (o para cancelar la esquiva)
    this.hitstopMs = 0;           // ms de congelación restantes
    this.hitTargets = new Set();  // objetivos ya golpeados por el ataque actual
    this.facing = { x: 0, y: 1 }; // orientación fijada al empezar el golpe
    this.hits = [];               // impactos del último update
    this.totalHits = 0;
    this.character = null;        // personaje aplicado con setCharacter (null = datos base)
    // Defensa
    this.baseMaxHp = def.maxHp || 100;
    this.maxHp = this.baseMaxHp;
    this.hp = this.maxHp;
    this.lethal = false;          // false = el maniquí no mata (mínimo minHp); true = se puede morir
    this.dead = false;            // true tras morir en modo letal
    this.baseMaxStamina = st.max || 60;
    this.maxStamina = this.baseMaxStamina;
    this.stamina = this.maxStamina;
    // Modificadores de mejoras y sinergias (días 8-9): los escribe Progression.applyTo(); en reposo son neutros.
    this.damageMul = 1;           // multiplica el daño de los golpes del jugador
    this.attackSpeedMul = 1;      // multiplica la velocidad de las fases de ataque
    this.heavyReachMul = 1;       // multiplica el alcance del ataque pesado
    this.lightReachMul = 1;       // multiplica el alcance de los ataques ligeros
    this.areaMul = 1;             // multiplica el ancho (área) de las hitboxes de ataque
    this.parryStunAdd = 0;        // ms extra de aturdimiento al atacar con parry
    this.parryWindowAdd = 0;      // ms extra en la ventana de parry al pulsar guardia
    this.parryCounterMul = 1;     // multiplicador del primer golpe tras un parry
    this.blockCostMul = 1;        // multiplica la resistencia gastada al bloquear
    this.stunnedDamageMul = 1;    // multiplica el daño a objetivos aturdidos
    this.damageTakenMul = 1;      // multiplica el daño recibido por el propietario
    this.dodgeCooldownMul = 1;    // multiplica el enfriamiento de la esquiva
    this.parryEmpowered = false;  // true = el siguiente golpe que acierte lleva el contragolpe
    // Habilidades manuales (día 17): H1, H2 y ULT salen de characterConfig.skills.
    this.skillDefs = (this.character && this.character.skills) || this.skillDefs || {};
    this.skill = null;            // definición de la habilidad en curso (o null)
    this.skillSlot = null;        // 'h1' | 'h2' | 'ult'
    this.skillT = 0;              // ms transcurridos de la habilidad
    this.skillHitIndex = 0;       // tandas de golpe ya aplicadas (multi-golpe)
    this.skillCooldowns = { h1: 0, h2: 0, ult: 0 }; // ms de enfriamiento restantes por botón
    this.sinceDefenseMs = Infinity; // ms desde la última esquiva o parry (para Contraataque instantáneo)
    this.staminaRegenDelayLeft = 0;
    this.dodgeT = 0;
    this.dodgeDir = { x: 0, y: 1 };
    this.dodgeCooldownLeft = 0;
    this.guardHeld = false;
    this.parryWindowLeft = 0;
    this.stunMsLeft = 0;
    this.recoveryMsLeft = 0;
    this.parryCount = 0;
    // Día 19: efecto temporal del controlador (ralentización de movimiento). Se aplica con
    // applySlow() solo cuando un golpe con `slow` entra limpio (esquiva, parry y guardia lo evitan).
    this.slowMsLeft = 0;          // ms que quedan de ralentización (0 = sin efecto)
    this.slowMul = 1;             // factor de velocidad de movimiento mientras dura (0,7 = 30 % menos)
    // Combo
    this.combo = 0;
    this.maxCombo = 0;
    this.comboMsLeft = 0;
    // Aviso flotante del último resultado defensivo
    this.feedback = null;
    for (var i = 0; i < this._numbers.length; i++) this._numbers[i].active = false;
  };

  // --- Consulta de estado ---

  CombatSystem.prototype.getState = function () { return this.state; };
  CombatSystem.prototype.isDead = function () { return this.dead; };
  /** Modo letal (partida real): el jugador puede morir. En entrenamiento se queda en minHp. */
  CombatSystem.prototype.setLethal = function (lethal) { this.lethal = !!lethal; };
  /** Fija la vida máxima (mejoras). Si sube, cura la diferencia; nunca deja la vida por encima del máximo. */
  CombatSystem.prototype.setMaxHp = function (value) {
    value = value > 0 ? value : 1;
    var delta = value - this.maxHp;
    this.maxHp = value;
    if (delta > 0 && !this.dead) this.hp = Math.min(this.maxHp, this.hp + delta);
    else if (this.hp > this.maxHp) this.hp = this.maxHp;
    return this.maxHp;
  };

  /** Fija la resistencia máxima (mejoras). Si sube, rellena la diferencia. */
  CombatSystem.prototype.setMaxStamina = function (value) {
    value = value > 0 ? value : 1;
    var delta = value - this.maxStamina;
    this.maxStamina = value;
    if (delta > 0) this.stamina = Math.min(this.maxStamina, this.stamina + delta);
    else if (this.stamina > this.maxStamina) this.stamina = this.maxStamina;
    return this.maxStamina;
  };

  /** Recupera vida sin pasar del máximo. No revive ni cura a un jugador muerto. */
  CombatSystem.prototype.heal = function (amount) {
    if (this.dead || !(amount > 0)) return 0;
    var before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return this.hp - before;
  };
  CombatSystem.prototype.isAttacking = function () { return this.state === 'attack'; };
  CombatSystem.prototype.isHeavy = function () { return this.state === 'attack' && this.heavy; };
  CombatSystem.prototype.isDodging = function () { return this.state === 'dodge'; };
  CombatSystem.prototype.isGuarding = function () { return this.state === 'guard'; };
  CombatSystem.prototype.isStunned = function () { return this.state === 'stun'; };
  CombatSystem.prototype.isRecovering = function () { return this.state === 'recovery'; };
  /** Invulnerable mientras dura la ventana de i-frames de la esquiva. */
  CombatSystem.prototype.isInvulnerable = function () {
    var d = this.cfg.dodge || {};
    return this.state === 'dodge' && this.dodgeT < (d.iframesMs || 0);
  };
  /** El atacante no gira a mitad del golpe; el que esquiva ya fijó su orientación al salir. */
  CombatSystem.prototype.locksFacing = function () { return this.isAttacking() || this.isDodging() || this.isCastingSkill() || this.state === 'dead'; };

  // --- Habilidades manuales (día 17) ---

  CombatSystem.prototype.isCastingSkill = function () { return this.state === 'skill'; };
  CombatSystem.prototype.getSkill = function () { return this.state === 'skill' ? this.skill : null; };
  CombatSystem.prototype.getSkillSlot = function () { return this.state === 'skill' ? this.skillSlot : null; };
  CombatSystem.prototype.getSkillT = function () { return this.state === 'skill' ? this.skillT : 0; };

  /** Habilidad configurada para un botón ('h1' | 'h2' | 'ult') o null. */
  CombatSystem.prototype.getSkillDef = function (slot) {
    return (this.skillDefs && this.skillDefs[slot]) || null;
  };

  /** Enfriamiento restante (ms) de un botón de habilidad. */
  CombatSystem.prototype.getSkillCooldown = function (slot) {
    var v = this.skillCooldowns ? this.skillCooldowns[slot] : 0;
    return v > 0 ? v : 0;
  };

  /** ¿Está la habilidad lista para lanzarse? (definida y sin enfriamiento) */
  CombatSystem.prototype.isSkillReady = function (slot) {
    var def = this.getSkillDef(slot);
    return !!def && this.getSkillCooldown(slot) <= 0;
  };

  /** Estado de las tres habilidades para el HUD: [{ slot, id, name, cooldownMs, cooldownLeft, ready }]. */
  CombatSystem.prototype.getSkillStatus = function () {
    var out = [];
    var slots = ['h1', 'h2', 'ult'];
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var def = this.getSkillDef(slot);
      if (!def) continue;
      var left = this.getSkillCooldown(slot);
      out.push({
        slot: slot,
        id: def.id,
        name: def.name,
        cooldownMs: def.cooldownMs || 0,
        cooldownLeft: left,
        ready: left <= 0
      });
    }
    return out;
  };

  /** Habilidad en curso para el HUD (nombre al lanzar) o null. */
  CombatSystem.prototype.getSkillCast = function () {
    if (this.state !== 'skill' || !this.skill) return null;
    return { slot: this.skillSlot, id: this.skill.id, name: this.skill.name, t: this.skillT, totalMs: this.getSkillTotalMs() };
  };

  /** Fase de la habilidad en curso: 'startup' | 'active' | 'recovery' | 'idle'. */
  CombatSystem.prototype.getSkillPhase = function () {
    if (this.state !== 'skill' || !this.skill) return 'idle';
    if (this.skillT < this.skill.startupMs) return 'startup';
    if (this.skillT < this.skill.startupMs + this.skill.activeMs) return 'active';
    return 'recovery';
  };

  CombatSystem.prototype.getSkillTotalMs = function () {
    var s = this.skill;
    return s ? s.startupMs + s.activeMs + s.recoveryMs : 0;
  };

  /** Velocidad de avance de la habilidad en curso (px/s) durante anticipación y fase activa. */
  CombatSystem.prototype.getSkillVelocity = function () {
    if (this.state !== 'skill' || !this.skill) return { x: 0, y: 0 };
    var s = this.skill;
    var adv = s.advancePx || 0;
    var ms = (s.startupMs || 0) + (s.activeMs || 0);
    if (!(adv > 0) || !(ms > 0)) return { x: 0, y: 0 };
    if (this.skillT >= ms) return { x: 0, y: 0 };
    var speed = adv / (ms / 1000);
    return { x: this.facing.x * speed, y: this.facing.y * speed };
  };
  CombatSystem.prototype.getAttack = function () { return this.attack; };
  CombatSystem.prototype.getStepIndex = function () { return this.stepIndex; };

  CombatSystem.prototype.getPhase = function () {
    if (this.state !== 'attack' || !this.attack) return 'idle';
    if (this.t < this.attack.startup) return 'startup';
    if (this.t < this.attack.startup + this.attack.active) return 'active';
    return 'recovery';
  };

  CombatSystem.prototype.getTotalMs = function () {
    var a = this.attack;
    return a ? a.startup + a.active + a.recovery : 0;
  };

  /** Momento (ms desde el inicio del golpe) en que se abre la ventana de encadenado. */
  CombatSystem.prototype.getChainOpenMs = function () {
    var a = this.attack;
    return a ? a.startup + a.active : 0;
  };

  /** Factor de velocidad de movimiento del propietario según su estado. */
  CombatSystem.prototype.getMoveFactor = function () {
    var def = this.cfg.defense || {};
    if (this.state === 'dead') return 0;
    if (this.state === 'skill') return 0; // durante una habilidad solo cuenta su avance
    if (this.state === 'attack' && this.attack) {
      if (this.attack.moveFactor !== undefined) return this.attack.moveFactor;
      return this.cfg.moveFactor === undefined ? 1 : this.cfg.moveFactor;
    }
    if (this.state === 'guard') {
      var gmf = (def.guard && def.guard.moveFactor !== undefined) ? def.guard.moveFactor : 1;
      return gmf * this._slowFactor();
    }
    if (this.state === 'dodge' || this.state === 'stun' || this.state === 'recovery') return 0;
    return this._slowFactor();
  };

  /** Factor de ralentización (día 19): 1 sin efecto; `slowMul` mientras dura. Solo afecta al
      movimiento en reposo y en guardia: no cambia la velocidad de ataque, la esquiva, las
      habilidades, la guardia ni el parry. */
  CombatSystem.prototype._slowFactor = function () {
    return (this.slowMsLeft > 0 && this.slowMul > 0 && this.slowMul < 1) ? this.slowMul : 1;
  };

  /** Aplica una ralentización temporal de movimiento (día 19, onda del controlador). */
  CombatSystem.prototype.applySlow = function (mul, ms) {
    if (this.dead) return false;
    if (!(mul > 0) || !(mul < 1) || !(ms > 0)) return false;
    this.slowMul = (this.slowMsLeft > 0) ? Math.min(this.slowMul, mul) : mul;
    this.slowMsLeft = Math.max(this.slowMsLeft, ms);
    return true;
  };

  /** Ralentización activa para el HUD y las pruebas: { mul, msLeft } o null. */
  CombatSystem.prototype.getSlowInfo = function () {
    if (!(this.slowMsLeft > 0)) return null;
    return { mul: this.slowMul, msLeft: Math.round(this.slowMsLeft) };
  };

  /** Fracción de la ventana de combo que queda (1 al impactar, 0 sin combo). */
  CombatSystem.prototype.getComboFraction = function () {
    var w = (this.cfg.combo && this.cfg.combo.windowMs) || 0;
    if (this.combo <= 0 || !(w > 0)) return 0;
    return Math.max(0, Math.min(1, this.comboMsLeft / w));
  };

  CombatSystem.prototype._captureFacing = function () {
    var fv = this.owner.facingVector || { x: 0, y: 1 };
    if (Math.abs(fv.x) >= Math.abs(fv.y)) this.facing = { x: fv.x >= 0 ? 1 : -1, y: 0 };
    else this.facing = { x: 0, y: fv.y >= 0 ? 1 : -1 };
  };

  CombatSystem.prototype._startAttackDef = function (def, stepIndex, isHeavy) {
    this.stepIndex = stepIndex;
    this.attack = def;
    this.heavy = !!isHeavy;
    this.state = 'attack';
    this.t = 0;
    this.buffered = false;
    this.hitTargets = new Set();
    this._captureFacing();
  };

  CombatSystem.prototype._startAttack = function (stepIndex) {
    this._startAttackDef(this.chain[stepIndex], stepIndex, false);
  };

  // --- Peticiones de ataque ---

  /**
   * Pulsación de ataque ligero.
   * - En reposo: empieza el golpe 1.
   * - Durante un ataque ligero: guarda la intención; se encadena al golpe siguiente en cuanto se
   *   abre la ventana (startup + active). Durante el pesado se ignora (no encadena).
   * - Durante una esquiva: se guarda y cancela la esquiva en cuanto se abre cancelMs.
   * - Guardando, en recuperación o aturdido: se ignora.
   */
  CombatSystem.prototype.requestAttack = function () {
    if (this.chain.length === 0) return false;
    if (this.state === 'idle') {
      this._startAttack(0);
      return true;
    }
    if (this.state === 'attack') {
      if (this.heavy) return false;
      if (this.t >= this.getTotalMs()) {
        this._startAttack(0);
        return true;
      }
      this.buffered = true;
      return true;
    }
    if (this.state === 'dodge') {
      this.buffered = true;
      return true;
    }
    return false;
  };

  /** Pulsación de ataque pesado: solo desde reposo. No encadena con la cadena ligera. */
  CombatSystem.prototype.requestHeavy = function () {
    var h = this.cfg.heavyAttack;
    if (!h || this.state !== 'idle') return false;
    this._startAttackDef(h, -1, true);
    return true;
  };

  // --- Esquiva ---

  /**
   * Petición de esquiva. (dirX, dirY) = dirección deseada (se normaliza); si es cero, se usa la
   * orientación del propietario. Permitida en reposo o guardando (cancela la guardia); no se
   * permite atacando, en recuperación, aturdido ni mientras dura el enfriamiento.
   */
  CombatSystem.prototype.requestDodge = function (dirX, dirY) {
    var d = this.cfg.dodge || {};
    if (this.state !== 'idle' && this.state !== 'guard') return false;
    if (this.dodgeCooldownLeft > 0) return false;
    var dx = dirX || 0;
    var dy = dirY || 0;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.01) {
      var fv = (this.owner && this.owner.facingVector) || this.facing;
      dx = fv.x;
      dy = fv.y;
      len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.01) { dx = 0; dy = 1; len = 1; }
    }
    dx /= len;
    dy /= len;
    this.state = 'dodge';
    this.dodgeT = 0;
    this.dodgeDir = { x: dx, y: dy };
    this.attack = null;
    this.stepIndex = -1;
    this.heavy = false;
    this.t = 0;
    this.buffered = false;
    this.hitTargets = new Set();
    this.guardHeld = false;
    this.parryWindowLeft = 0;
    this.parryEmpowered = false;
    this.sinceDefenseMs = 0; // desde aquí cuenta la ventana de Contraataque instantáneo
    this.dodgeCooldownLeft = (d.cooldownMs || 0) * (this.dodgeCooldownMul > 0 ? this.dodgeCooldownMul : 1);
    if (this.owner && typeof this.owner.face === 'function') this.owner.face(dx, dy);
    return true;
  };

  /**
   * Petición de habilidad manual (día 17): slot = 'h1' | 'h2' | 'ult'.
   * - Solo desde reposo (idle), como el pesado; durante ataque, esquiva, guardia, habilidad,
   *   aturdimiento o recuperación se ignora.
   * - Si la habilidad está en enfriamiento o no existe, devuelve false y no gasta nada.
   * - `kind: 'counter'` (Contraataque instantáneo) solo se puede lanzar si la última esquiva o
   *   parry fue hace `windowMs` o menos; si no, devuelve false sin gastar enfriamiento.
   * - Al lanzarla gasta el enfriamiento del dato (`cooldownMs`) y fija la orientación.
   */
  CombatSystem.prototype.requestSkill = function (slot) {
    var def = this.getSkillDef(slot);
    if (!def || this.state !== 'idle') return false;
    if (this.getSkillCooldown(slot) > 0) return false;
    if (def.kind === 'counter') {
      var win = def.windowMs || 0;
      if (!(win > 0) || !(this.sinceDefenseMs <= win)) return false;
    }
    this._startSkill(slot, def);
    return true;
  };

  CombatSystem.prototype._startSkill = function (slot, def) {
    this.state = 'skill';
    this.skill = def;
    this.skillSlot = slot;
    this.skillT = 0;
    this.skillHitIndex = 0;
    // Punto de lanzamiento: la caja de las habilidades que avanzan cubre el corredor recorrido.
    this.skillStartX = this.owner ? this.owner.x : 0;
    this.skillStartY = this.owner ? this.owner.y : 0;
    this.attack = null;
    this.stepIndex = -1;
    this.heavy = false;
    this.buffered = false;
    this.hitTargets = new Set();
    this.guardHeld = false;
    this.parryWindowLeft = 0;
    this._captureFacing();
    if (def.cooldownMs > 0) this.skillCooldowns[slot] = def.cooldownMs;
    this._setFeedback(def.name, 'skill');
  };

  /** Velocidad (px/s) del desplazamiento de esquiva actual; {0,0} si no se está esquivando. */
  CombatSystem.prototype.getDodgeVelocity = function () {
    if (this.state !== 'dodge') return { x: 0, y: 0 };
    var d = this.cfg.dodge || {};
    var speed = d.durationMs > 0 ? (d.distance || 0) / (d.durationMs / 1000) : 0;
    return { x: this.dodgeDir.x * speed, y: this.dodgeDir.y * speed };
  };

  // --- Guardia y parry ---

  /**
   * Estado de la guardia en este frame. pressed = se acaba de pulsar; held = sigue pulsada.
   * - Pulsar en reposo entra en guardia y abre la ventana de parry.
   * - Mantener: guardia normal.
   * - Soltar tras la ventana: recuperación corta (releaseRecoveryMs).
   * - Soltar antes de que acabe la ventana (parry fallido): recuperación larga (failRecoveryMs).
   */
  CombatSystem.prototype.setGuard = function (pressed, held) {
    var def = this.cfg.defense || {};
    var g = def.guard || {};
    var p = def.parry || {};
    if (this.state === 'guard') {
      this.guardHeld = !!held;
      if (!held) {
        var wasParryAttempt = this.parryWindowLeft > 0;
        this.parryWindowLeft = 0;
        this.recoveryMsLeft = wasParryAttempt ? (p.failRecoveryMs || 0) : (g.releaseRecoveryMs || 0);
        if (this.recoveryMsLeft > 0) {
          this.state = 'recovery';
        } else {
          this.state = 'idle';
        }
      }
      return;
    }
    if (!pressed || this.state !== 'idle') return;
    this.state = 'guard';
    this.guardHeld = true;
    this.parryWindowLeft = (p.windowMs || 0) + (this.parryWindowAdd > 0 ? this.parryWindowAdd : 0);
  };

  // --- Daño recibido por el propietario ---

  CombatSystem.prototype._applyPlayerDamage = function (amount) {
    if (!(amount > 0)) return 0;
    // Daño recibido: Piel de hierro (-), Furia ciega (+) y Muro de acero (-) lo multiplican.
    var taken = this.damageTakenMul > 0 ? this.damageTakenMul : 1;
    if (taken !== 1) amount = Math.max(1, Math.round(amount * taken));
    var def = this.cfg.defense || {};
    var minHp = this.lethal ? 0 : (def.minHp !== undefined ? def.minHp : 0);
    var before = this.hp;
    this.hp = Math.max(minHp, this.hp - amount);
    if (this.lethal && this.hp <= 0) {
      // Muerte en partida real: se corta todo y no se puede actuar.
      this.hp = 0;
      this.dead = true;
      this.state = 'dead';
      this.attack = null;
      this.stepIndex = -1;
      this.heavy = false;
      this.t = 0;
      this.buffered = false;
      this.guardHeld = false;
      this.parryWindowLeft = 0;
      this.stunMsLeft = 0;
      this.recoveryMsLeft = 0;
      this.dodgeT = 0;
    }
    return before - this.hp;
  };

  CombatSystem.prototype._setFeedback = function (text, kind) {
    var def = this.cfg.defense || {};
    var ms = def.feedbackMs || 400;
    this.feedback = { text: text, kind: kind, msLeft: ms, lifeMs: ms };
  };

  /**
   * Golpe entrante contra el propietario. incoming: { id, damage, dirX, dirY, knockback, hitstop,
   * source } donde source es el atacante (si tiene stun(ms), se le aturde con un parry).
   * Devuelve { result, damage, hp, stamina }. result:
   *   'dodged'      i-frames de la esquiva: no pasa nada
   *   'parried'     parry en ventana: sin daño y el atacante queda aturdido (también con agarres)
   *   'blocked'     guardia: daño reducido y gasto de resistencia
   *   (incoming.unblockable = true, día 15: el agarre del jefe; la guardia no lo reduce y no
   *   gasta resistencia: daño completo salvo que se esquive o se haga parry)
   *   'guardBroken' guardia rota: daño reducido, resistencia a 0 y aturdimiento
   *   'hit'         daño completo
   */
  CombatSystem.prototype.receiveHit = function (incoming) {
    incoming = incoming || {};
    var def = this.cfg.defense || {};
    var dmg = incoming.damage > 0 ? incoming.damage : 0;
    var source = incoming.source || null;
    var out = { result: 'hit', damage: 0, hp: this.hp, stamina: this.stamina };
    if (this.dead) {
      out.result = 'dead';
      return out;
    }

    // 1) Esquiva con i-frames: cualquier golpe se anula (sin vida, sin resistencia, sin hitstop).
    if (this.isInvulnerable()) {
      out.result = 'dodged';
      this._setFeedback('ESQUIVA', 'dodge');
      return out;
    }

    // 2) Guardia / parry.
    if (this.state === 'guard') {
      var g = def.guard || {};
      var p = def.parry || {};
      if (this.parryWindowLeft > 0) {
        this.parryWindowLeft = 0;
        this.parryCount++;
        this.sinceDefenseMs = 0; // un parry abre la ventana de Contraataque instantáneo
        out.result = 'parried';
        this._setFeedback('¡PARRY!', 'parry');
        if (source && typeof source.stun === 'function') source.stun((p.stunMs || 0) + this.parryStunAdd);
        // Contragolpe: el primer golpe que acierte después de este parry hace más daño.
        if (this.parryCounterMul > 1) this.parryEmpowered = true;
        return out;
      }
      // Golpe que no se puede bloquear (agarre del jefe, día 15): la guardia no lo frena.
      // El parry en ventana ya se comprobó arriba (lo rechaza y aturde al atacante).
      if (incoming.unblockable) {
        out.damage = this._applyPlayerDamage(dmg);
        out.hp = this.hp;
        out.stamina = this.stamina;
        out.result = 'hit';
        this._setFeedback(this.dead ? '¡CAÍDO!' : '¡AGARRE!', this.dead ? 'break' : 'hurt');
        if (incoming.slow && incoming.slow.ms > 0 && !this.dead) this.applySlow(incoming.slow.mul, incoming.slow.ms);
        return out;
      }
      var reduction = g.damageReduction || 0;
      var blocked = dmg > 0 ? Math.max(1, Math.round(dmg * (1 - reduction))) : 0;
      var st = def.stamina || {};
      var costMul = this.blockCostMul > 0 ? this.blockCostMul : 1;
      this.stamina = Math.max(0, this.stamina - (st.blockCost || 0) * costMul);
      this.staminaRegenDelayLeft = st.regenDelayMs || 0;
      out.damage = this._applyPlayerDamage(blocked);
      out.hp = this.hp;
      out.stamina = this.stamina;
      if (this.stamina <= 0) {
        this.state = 'stun';
        this.stunMsLeft = (g.guardBreak && g.guardBreak.stunMs) || 0;
        this.guardHeld = false;
        this.parryWindowLeft = 0;
        out.result = 'guardBroken';
        this._setFeedback('GUARDIA ROTA', 'break');
      } else {
        out.result = 'blocked';
        this._setFeedback('BLOQUEO', 'block');
      }
      return out;
    }

    // 3) Golpe limpio. Día 19: si el golpe trae `slow` (onda del controlador) entra aquí; la
    // esquiva (i-frames), el parry y la guardia ya salieron arriba, así que lo evitan.
    out.damage = this._applyPlayerDamage(dmg);
    out.hp = this.hp;
    out.result = 'hit';
    this._setFeedback(this.dead ? '¡CAÍDO!' : '¡GOLPE!', this.dead ? 'break' : 'hurt');
    if (incoming.slow && incoming.slow.ms > 0 && !this.dead) this.applySlow(incoming.slow.mul, incoming.slow.ms);
    return out;
  };

  /** Corta la acción en seco (pausa, pérdida de foco): no deja golpes ni guardia a medias. */
  CombatSystem.prototype.cancel = function () {
    this.state = this.dead ? 'dead' : 'idle';
    this.stepIndex = -1;
    this.attack = null;
    this.heavy = false;
    this.t = 0;
    this.buffered = false;
    this.hitTargets = new Set();
    this.dodgeT = 0;
    this.guardHeld = false;
    this.parryWindowLeft = 0;
    this.parryEmpowered = false;
    this.stunMsLeft = 0;
    this.recoveryMsLeft = 0;
    this.feedback = null;
    this.skill = null;
    this.skillSlot = null;
    this.skillT = 0;
    this.skillHitIndex = 0;
  };

  /** Al acabar (o cancelar) la esquiva se quita la velocidad del impulso: sin derrape posterior. */
  CombatSystem.prototype._stopDashVelocity = function () {
    if (this.owner) {
      this.owner.vx = 0;
      this.owner.vy = 0;
    }
  };

  /** Alcance efectivo de un golpe: el del ataque, con el multiplicador del pesado o del ligero. */
  CombatSystem.prototype.getEffectiveReach = function (def, heavy) {
    if (!def) return 0;
    var isHeavy = heavy !== undefined ? heavy : this.heavy;
    var mul = isHeavy ? this.heavyReachMul : this.lightReachMul;
    return def.reach * (mul > 0 ? mul : 1);
  };

  /** Ancho (área) efectivo de un golpe: el del ataque multiplicado por areaMul (Tajo amplio). */
  CombatSystem.prototype.getEffectiveWidth = function (def) {
    if (!def) return 0;
    var mul = this.areaMul > 0 ? this.areaMul : 1;
    return def.width * mul;
  };

  /** Hitbox del golpe actual (misma durante todo el ataque; solo hace daño en fase activa). */
  CombatSystem.prototype.getHitbox = function () {
    if (this.owner && this.state === 'skill' && this.skill) {
      return this._skillHitbox(this.skill);
    }
    if (!this.attack || !this.owner) return null;
    return computeHitbox(this.owner.x, this.owner.y, this.facing, { reach: this.getEffectiveReach(this.attack), width: this.getEffectiveWidth(this.attack) });
  };

  /** Caja de una habilidad: círculo (cuadrado que lo envuelve) si tiene `radius`; si no,
      caja cardinal delante del jugador con su alcance y ancho. */
  CombatSystem.prototype._skillHitbox = function (def) {
    if (!def || !this.owner) return null;
    if (def.radius > 0) {
      return { x: this.owner.x - def.radius, y: this.owner.y - def.radius, w: def.radius * 2, h: def.radius * 2 };
    }
    var box = computeHitbox(this.owner.x, this.owner.y, this.facing, { reach: def.reach || 0, width: def.width || 0 });
    // Si la habilidad avanza, durante su fase activa la caja incluye también el tramo ya
    // recorrido desde el punto de lanzamiento (corredor), para no perder objetivos al pasar.
    if (def.advancePx > 0 && this.skillStartX !== undefined) {
      var fx = this.facing.x, fy = this.facing.y;
      if (Math.abs(fx) >= Math.abs(fy)) {
        if (fx >= 0) { var x0 = Math.min(box.x, this.skillStartX); box.w = (box.x + box.w) - x0; box.x = x0; }
        else { var x1 = Math.max(box.x + box.w, this.skillStartX); box.x = Math.min(box.x, x1); box.w = x1 - box.x; }
      } else if (fy >= 0) {
        var y0 = Math.min(box.y, this.skillStartY); box.h = (box.y + box.h) - y0; box.y = y0;
      } else {
        var y1 = Math.max(box.y + box.h, this.skillStartY); box.y = Math.min(box.y, y1); box.h = y1 - box.y;
      }
    }
    return box;
  };

  /** Temporizadores que no dependen del ataque (enfriamiento, parry, resistencia, combo). */
  CombatSystem.prototype._updateTimers = function (dtMs) {
    var def = this.cfg.defense || {};
    var st = def.stamina || {};
    if (this.dodgeCooldownLeft > 0) this.dodgeCooldownLeft = Math.max(0, this.dodgeCooldownLeft - dtMs);
    if (this.slowMsLeft > 0) {
      this.slowMsLeft = Math.max(0, this.slowMsLeft - dtMs);
      if (this.slowMsLeft <= 0) this.slowMul = 1;
    }
    if (this.state === 'guard' && this.parryWindowLeft > 0) {
      this.parryWindowLeft = Math.max(0, this.parryWindowLeft - dtMs);
    }
    if (this.skillCooldowns) {
      if (this.skillCooldowns.h1 > 0) this.skillCooldowns.h1 = Math.max(0, this.skillCooldowns.h1 - dtMs);
      if (this.skillCooldowns.h2 > 0) this.skillCooldowns.h2 = Math.max(0, this.skillCooldowns.h2 - dtMs);
      if (this.skillCooldowns.ult > 0) this.skillCooldowns.ult = Math.max(0, this.skillCooldowns.ult - dtMs);
    }
    if (this.sinceDefenseMs !== Infinity) this.sinceDefenseMs += dtMs;
    if (this.staminaRegenDelayLeft > 0) this.staminaRegenDelayLeft = Math.max(0, this.staminaRegenDelayLeft - dtMs);
    if (this.state !== 'guard' && this.stamina < this.maxStamina && this.staminaRegenDelayLeft <= 0) {
      this.stamina = Math.min(this.maxStamina, this.stamina + (st.regenPerSec || 0) * dtMs / 1000);
    }
    if (this.combo > 0) {
      this.comboMsLeft -= dtMs;
      if (this.comboMsLeft <= 0) {
        this.comboMsLeft = 0;
        this.combo = 0;
      }
    }
    if (this.feedback) {
      this.feedback.msLeft -= dtMs;
      if (this.feedback.msLeft <= 0) this.feedback = null;
    }
  };

  /**
   * Avanza el combate dtMs milisegundos. Devuelve los impactos de este update en `this.hits`.
   * Mientras hay hitstop, el tiempo no avanza (solo corren los números flotantes).
   */
  CombatSystem.prototype.update = function (dtMs, targets) {
    if (!(dtMs > 0)) dtMs = 0;
    this.hits = [];
    this._updateNumbers(dtMs);

    if (this.hitstopMs > 0) {
      this.hitstopMs -= dtMs;
      if (this.hitstopMs < 0) this.hitstopMs = 0;
      return;
    }
    this._updateTimers(dtMs);

    if (this.state === 'dodge') {
      var d = this.cfg.dodge || {};
      this.dodgeT += dtMs;
      var cancelAt = d.cancelMs !== undefined ? d.cancelMs : d.durationMs;
      if (this.buffered && this.dodgeT >= cancelAt && this.chain.length > 0) {
        this._stopDashVelocity();
        this._startAttack(0); // cancelación de la esquiva hacia el ataque ligero
        return;
      }
      if (this.dodgeT >= d.durationMs) {
        this.state = 'idle';
        this.dodgeT = 0;
        this.buffered = false;
        this._stopDashVelocity(); // la esquiva recorre exactamente su distancia, sin deslizarse después
      }
      return;
    }

    if (this.state === 'recovery') {
      this.recoveryMsLeft -= dtMs;
      if (this.recoveryMsLeft <= 0) {
        this.recoveryMsLeft = 0;
        this.state = 'idle';
      }
      return;
    }

    if (this.state === 'stun') {
      this.stunMsLeft -= dtMs;
      if (this.stunMsLeft <= 0) {
        this.stunMsLeft = 0;
        this.state = 'idle';
      }
      return;
    }

    if (this.state === 'skill' && this.skill) {
      this._updateSkill(dtMs, targets || []);
      return;
    }

    if (this.state !== 'attack' || !this.attack) return;

    var def = this.attack;
    var prevT = this.t;
    var activeStart = def.startup;
    var activeEnd = def.startup + def.active;
    var total = this.getTotalMs();
    var speed = this.attackSpeedMul > 0 ? this.attackSpeedMul : 1;
    var nextT = Math.min(prevT + dtMs * speed, total);
    this.t = nextT;

    // La hitbox solo daña si el intervalo recorrido (prevT, nextT] toca la fase activa.
    if (nextT > activeStart && prevT < activeEnd) this._applyHits(def, targets || []);

    // Ventana de encadenado (solo cadena ligera): desde el final de la fase activa hasta el final.
    if (!this.heavy && this.t >= activeEnd && this.buffered) {
      this.buffered = false;
      this._startAttack((this.stepIndex + 1) % this.chain.length);
      return;
    }
    if (this.t >= total) {
      this.state = 'idle';
      this.attack = null;
      this.heavy = false;
      this.stepIndex = -1;
      this.t = 0;
      this.buffered = false;
    }
  };

  /**
   * Avanza la habilidad en curso (día 17). Mismo esquema que un ataque: anticipación, fase
   * activa y recuperación. En la fase activa los golpes se reparten en `hits` tandas (1 por
   * defecto): cada tanda vacía la lista de objetivos ya golpeados (un golpe por objetivo y
   * tanda) y aplica el daño del personaje con knockback, hitstop y números flotantes.
   */
  CombatSystem.prototype._updateSkill = function (dtMs, targets) {
    var def = this.skill;
    var prevT = this.skillT;
    var activeStart = def.startupMs || 0;
    var activeEnd = activeStart + (def.activeMs || 0);
    var total = this.getSkillTotalMs();
    var nextT = Math.min(prevT + dtMs, total);
    this.skillT = nextT;
    var hits = def.hits > 0 ? Math.floor(def.hits) : 1;
    var slice = (def.activeMs || 0) / hits;
    if (nextT > activeStart && prevT < activeEnd && slice > 0) {
      for (var k = this.skillHitIndex; k < hits; k++) {
        var wStart = activeStart + k * slice;
        var wEnd = wStart + slice;
        if (nextT > wStart && prevT < wEnd) {
          this.hitTargets = new Set();
          this._applyHits(def, targets);
          this.skillHitIndex = k + 1;
        } else if (wStart >= nextT) {
          break;
        }
      }
    }
    if (this.skillT >= total) {
      this.state = 'idle';
      this.skill = null;
      this.skillSlot = null;
      this.skillT = 0;
      this.skillHitIndex = 0;
      this.hitTargets = new Set();
    }
  };

  CombatSystem.prototype._applyHits = function (def, targets) {
    var box = (this.state === 'skill' && def === this.skill)
      ? this._skillHitbox(def)
      : computeHitbox(this.owner.x, this.owner.y, this.facing, { reach: this.getEffectiveReach(def), width: this.getEffectiveWidth(def) });
    var dmg = Math.max(1, Math.round(def.damage * (this.damageMul > 0 ? this.damageMul : 1)));
    var comboWindow = (this.cfg.combo && this.cfg.combo.windowMs) || 0;
    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.alive === false) continue;
      var key = target.id !== undefined ? target.id : target;
      if (this.hitTargets.has(key)) continue;
      var hurt = typeof target.getHurtbox === 'function' ? target.getHurtbox() : null;
      if (!hurt || !rectsOverlap(box, hurt)) continue;

      this.hitTargets.add(key);
      var info = {
        attackId: def.id,
        dirX: this.facing.x,
        dirY: this.facing.y,
        knockback: def.knockback || 0,
        hitstop: def.hitstop || 0
      };
      // Daño situacional: Cazador de estrellas (objetivo aturdido), Contragolpe (primer golpe
      // tras un parry) y sinergias. Se redondea y nunca baja de 1.
      var hitDmg = dmg;
      if (target.state === 'stunned' && this.stunnedDamageMul > 1) {
        hitDmg = Math.max(1, Math.round(hitDmg * this.stunnedDamageMul));
      }
      var usedCounter = false;
      if (this.parryEmpowered && this.parryCounterMul > 1) {
        hitDmg = Math.max(1, Math.round(hitDmg * this.parryCounterMul));
        usedCounter = true;
      }
      var dealt = hitDmg;
      if (typeof target.takeDamage === 'function') {
        var res = target.takeDamage(hitDmg, info);
        if (typeof res === 'number') dealt = res;
      }
      if (usedCounter) this.parryEmpowered = false;
      this.totalHits++;
      if (dealt > 0) {
        this.combo++;
        this.comboMsLeft = comboWindow;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      }
      var cx = hurt.x + hurt.w / 2;
      var cy = hurt.y;
      this.hits.push({ target: key, damage: dealt, x: cx, y: cy, attackId: def.id });
      this.spawnDamageNumber(cx, cy - 10, dealt); // por encima de la cabeza del objetivo
      if (def.hitstop > 0) this.hitstopMs = Math.max(this.hitstopMs, def.hitstop);
    }
  };

  // --- Números de daño flotantes (pool) ---

  CombatSystem.prototype.spawnDamageNumber = function (x, y, value) {
    var dn = this.cfg.damageNumber || {};
    var slot = null;
    var i;
    for (i = 0; i < this._numbers.length; i++) {
      if (!this._numbers[i].active) { slot = this._numbers[i]; break; }
    }
    if (!slot) {
      // Pool lleno: se recicla el número más antiguo.
      slot = this._numbers[0];
      for (i = 1; i < this._numbers.length; i++) {
        if (this._numbers[i].ageMs > slot.ageMs) slot = this._numbers[i];
      }
    }
    var jitter = dn.jitterPx || 0;
    slot.active = true;
    slot.x = x + ((this._numberSeq = (this._numberSeq || 0) + 1) % 3 - 1) * jitter;
    slot.y = y;
    slot.value = value;
    slot.ageMs = 0;
    slot.lifeMs = dn.lifeMs || 650;
    return slot;
  };

  CombatSystem.prototype._updateNumbers = function (dtMs) {
    for (var i = 0; i < this._numbers.length; i++) {
      var n = this._numbers[i];
      if (!n.active) continue;
      n.ageMs += dtMs;
      if (n.ageMs >= n.lifeMs) n.active = false;
    }
  };

  /** Números activos con su posición actual (suben y se desvanecen con el tiempo). */
  CombatSystem.prototype.getDamageNumbers = function () {
    var dn = this.cfg.damageNumber || {};
    var rise = dn.risePx || 16;
    var out = [];
    for (var i = 0; i < this._numbers.length; i++) {
      var n = this._numbers[i];
      if (!n.active) continue;
      var k = n.lifeMs > 0 ? n.ageMs / n.lifeMs : 1;
      out.push({
        x: n.x,
        y: n.y - rise * k,
        value: n.value,
        alpha: Math.max(0, 1 - k),
        ageMs: n.ageMs,
        lifeMs: n.lifeMs
      });
    }
    return out;
  };

  DS.CombatSystem = CombatSystem;
})(typeof window !== 'undefined' ? window : globalThis);
