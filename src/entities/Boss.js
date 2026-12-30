/* Jefes (día 15 «Demonio de la mano»; día 20 «Demonio de las patas» y «Demonio de la
   tormenta»): entidad con la misma interfaz que un enemigo
   ({ id, alive, x, y, getHurtbox(), takeDamage(dmg, info), stun(ms), update(dt, arena, target,
   opts), draw(ctx, origin), pendingHits, hitSeq, deaths, cfg, type, level, xp }) más lo propio
   de un jefe: fases, patrones y adds.

   Datos en DS.BOSS_CONFIG; vida, daño, velocidad y XP escalados por el nivel de la partida con
   DS.LevelScaling (las mismas curvas que los demonios). Sin DOM, sin azar global, sin reloj y
   sin leer entradas: los avisos fijan la dirección al empezar y todo sale de posiciones,
   estados y tiempos.

   Estados: 'mark' (marca antes de aparecer) -> 'idle' (persigue lento) -> 'telegraph' (aviso
   de 640-820 ms, dirección fija) -> 'active' (un golpe por ataque) -> 'recovery' -> 'idle';
   'stunned' (parry); 'dying' -> 'dead'.
   Patrones (día 15): 'sweep' (barrido amplio: se esquiva o se bloquea; el parry lo rechaza) y
   'grab' (agarre: unblockable, se esquiva o el parry lo rechaza y aturde al jefe). La secuencia
   de patrones es fija por fase (sin azar). En la fase 2 pide adds menores (`pendingAdds`) que
   RunScene coloca respetando los topes.

   Día 20: el mismo módulo sirve para varios jefes (el id elige la configuración en
   DS.BOSS_CONFIG). Cada ataque declara `kind` (ver bossConfig.js): sin kind / 'rect' (barrido
   y agarre de la mano), 'cross' (pinza en cruz de las patas), 'line' (embestida no bloqueable
   por un carril: el jefe avanza por él durante `activeMs` a `dashSpeed`), 'orb' (orbes a
   distancia en abanico, guardados en `shots` y resueltos como golpes pendientes; se bloquean y
   el parry aturde al jefe) y 'nova' (onda de choque cuadrada alrededor del jefe). `getAttackHitboxes()`
   devuelve todas las cajas del ataque en curso (vacío en los orbes). Sin azar ni entradas: la
   puntería de los orbes se fija al empezar el aviso. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function configFor(id) {
    var all = DS.BOSS_CONFIG || {};
    if (all && all[id]) return all[id];
    if (all && all.id) return all;
    return {};
  }

  /** Estadísticas del jefe en un nivel (1..30): vida, daño, velocidad y XP escalados. */
  function statsFor(level, id) {
    var cfg = configFor(id || (DS.BOSS_CONFIG && DS.BOSS_CONFIG.id) || 'mano');
    var LS = DS.LevelScaling;
    var L = LS ? LS.clampLevel(level) : 1;
    var mul = function (kind) {
      if (!LS || typeof LS.mulFor !== 'function') return 1;
      var v = LS.mulFor(kind, L);
      return (isFinite(v) && v >= 1) ? v : 1;
    };
    var intScaled = function (base, m) {
      var v = Math.round((base > 0 ? base : 0) * m);
      return (isFinite(v) && v >= 1) ? v : 1;
    };
    var speedBase = cfg.speed > 0 ? cfg.speed : 1;
    var speed = Math.round(speedBase * mul('speed') * 10) / 10;
    if (!isFinite(speed) || speed < 1) speed = 1;
    return {
      level: L,
      hpMul: mul('hp'),
      damageMul: mul('damage'),
      speedMul: mul('speed'),
      xpMul: mul('xp'),
      maxHp: intScaled(cfg.maxHp, mul('hp')),
      speed: speed,
      xp: intScaled(cfg.xp, mul('xp'))
    };
  }

  function Boss(options) {
    options = options || {};
    var id = options.boss || (DS.BOSS_CONFIG && DS.BOSS_CONFIG.id) || 'mano';
    var cfg = configFor(id);
    this.isBoss = true;
    this.type = cfg.id || id;
    this.cfg = cfg;
    this.name = cfg.name || 'Demonio de la mano';
    this.halfW = cfg.halfW || 18;
    this.halfH = cfg.halfH || 20;
    // Escalado por nivel (día 14): misma curva que los demonios, nivel = oleada.
    var st = statsFor(options.level !== undefined ? options.level : 1, this.type);
    this.level = st.level;
    this.damageMul = st.damageMul;
    this.speed = st.speed;
    this.maxHp = st.maxHp;
    this.xp = st.xp;
    var shared = (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.shared) || {};
    this.spawnMarkMs = shared.spawnMarkMs || 0;
    this.deathMs = cfg.deathMs || shared.deathMs || 0;
    this.id = options.id || ('boss-' + this.type);
    this.x = options.x !== undefined ? options.x : 0;
    this.y = options.y !== undefined ? options.y : 0;
    this.reset();
  }

  Boss.prototype.reset = function () {
    this.hp = this.maxHp;
    this.alive = false;          // aún no ha aparecido (estado 'mark')
    this.state = 'mark';
    this.markMsLeft = this.spawnMarkMs;
    this.deathMsLeft = 0;
    this.blinkMsLeft = 0;
    // Día 31: estado de animación del sprite (dirección, si se movió y tiempo de animación).
    this.faceDir = 'down';
    this.moveDir = 'down';
    this.moved = false;
    this.animMs = 0;
    this.phase = 1;
    this.phasesReached = 1;
    this.phaseEventPending = false; // RunScene lo consume para el cartel «¡FASE 2!»
    this.attackState = 'idle';
    this.pattern = null;         // 'sweep' | 'grab' (patrón en curso)
    this.attackCfg = null;       // datos del ataque en curso (base + sobrescritura de fase)
    this.patternIndex = 0;       // siguiente patrón de la secuencia de la fase
    this.attackT = 0;
    this.attackDir = { x: 0, y: 1 };
    this.attackHitDone = false;
    this.attackCooldownLeft = 0;
    this.stunMsLeft = 0;
    this.stunCount = 0;
    this.deaths = 0;
    this.pendingHits = [];
    this.pendingAdds = [];       // tipos de add que pide este frame (los coloca RunScene)
    this.shots = [];             // día 20: orbes en vuelo ({ id, x, y, dirX, dirY, speed, left, damage… })
    this.aimDirs = [];           // día 20: direcciones fijadas al empezar el aviso de orbes
    this.aimAngle = 0;
    this.addsTimer = 0;
    this.addsSpawned = 0;
    this.hitSeq = 0;
    this.damageTakenTotal = 0;   // daño recibido del jugador (registro del día 15)
    this.reacted = false;        // el jefe siempre está alertado en cuanto aparece
    this.sees = false;
    this.intent = 'idle';
    this.waiting = false;
    this.role = 'engage';
    this.trackMs = 0;
    this.seesPlayerFlag = false;
  };

  Boss.prototype.getHurtbox = function () {
    return { x: this.x - this.halfW, y: this.y - this.halfH, w: this.halfW * 2, h: this.halfH * 2 };
  };

  Boss.prototype.isStunned = function () { return this.alive && this.state === 'stunned'; };
  Boss.prototype.isDying = function () { return this.state === 'dying'; };
  Boss.prototype.isDead = function () { return this.state === 'dead'; };
  Boss.prototype.isGone = function () { return this.state === 'dead'; };
  Boss.prototype.getState = function () { return this.state; };
  Boss.prototype.getAttackState = function () { return this.state === 'stunned' ? 'idle' : this.state; };
  Boss.prototype.getIntent = function () { return this.intent; };
  Boss.prototype.getPhase = function () { return this.phase; };

  /** Datos de la fase actual (cooldown, secuencia y sobrescrituras de cada patrón). */
  Boss.prototype._phaseData = function () {
    var ph = (this.cfg.phases && this.cfg.phases.data) || {};
    return ph[this.phase] || ph[1] || { cooldownMs: 1200, sequence: ['sweep', 'grab'] };
  };

  /** Ataque en curso: base de `attacks` + sobrescritura de la fase (alcance, anchura, aviso). */
  Boss.prototype._attackFor = function (pattern) {
    var base = (this.cfg.attacks && this.cfg.attacks[pattern]) || {};
    var over = (this._phaseData()[pattern]) || {};
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over) if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = over[k];
    out.pattern = pattern;
    out.damage = Math.max(1, Math.round((base.damage || 1) * (this.damageMul > 0 ? this.damageMul : 1)));
    return out;
  };

  Boss.prototype.getTelegraphProgress = function () {
    if (this.state !== 'telegraph' || !this.attackCfg) return 0;
    var ms = this.attackCfg.telegraphMs || 0;
    if (!(ms > 0)) return 0;
    return Math.max(0, Math.min(1, this.attackT / ms));
  };

  /** Etiqueta de aviso para el HUD durante el telegraph (null si no está avisando).
      Día 20: `hudWarning` del ataque si está en datos; el agarre de la mano conserva su texto;
      si no, el nombre del ataque en mayúsculas (BARRIDO, PINZA CRUZADA, ORBE DE TORMENTA…). */
  Boss.prototype.getTelegraphLabel = function () {
    if (this.state !== 'telegraph' || !this.attackCfg) return null;
    if (this.attackCfg.hudWarning) return this.attackCfg.hudWarning;
    if (this.pattern === 'grab') return '¡AGARRE! ESQUIVA O PARRY';
    if (this.attackCfg.name) return String(this.attackCfg.name).toUpperCase();
    return 'BARRIDO';
  };

  /** Cajas del golpe en curso (aviso o fase activa) según el `kind` del ataque.
      - sin kind / 'rect': un rectángulo cardinal delante del jefe (barrido, agarre).
      - 'cross': el rectángulo de delante más otro perpendicular centrado en el jefe (pinza).
      - 'line': el carril de la embestida (se recalcula con la posición del jefe que avanza).
      - 'nova': cuadrado centrado en el jefe (onda de choque).
      - 'orb': ninguna caja cuerpo a cuerpo (los orbes van en `shots`). */
  Boss.prototype.getAttackHitboxes = function () {
    if (this.state !== 'telegraph' && this.state !== 'active') return [];
    if (!this.attackCfg || !DS.CombatSystem) return [];
    var a = this.attackCfg;
    var kind = a.kind || 'rect';
    var dir = this.attackDir;
    if (kind === 'orb') return [];
    if (kind === 'nova') {
      var r = a.reach || 0;
      return [{ x: this.x - r, y: this.y - r, w: r * 2, h: r * 2 }];
    }
    var forward = DS.CombatSystem.computeHitbox(this.x, this.y, dir, { reach: a.reach, width: a.width });
    if (kind === 'cross') {
      var arm = (a.reach || 0) * 0.5;
      var perp;
      if (dir.x !== 0) perp = { x: this.x - (a.width || 0) / 2, y: this.y - arm, w: a.width || 0, h: arm * 2 };
      else perp = { x: this.x - arm, y: this.y - (a.width || 0) / 2, w: arm * 2, h: a.width || 0 };
      return [forward, perp];
    }
    return [forward];
  };

  /** Primera caja del golpe en curso (compatibilidad con el barrido/agarre del día 15). */
  Boss.prototype.getAttackHitbox = function () {
    var boxes = this.getAttackHitboxes();
    return boxes.length ? boxes[0] : null;
  };

  /** Puntería de los orbes (día 20): se fija al empezar el aviso hacia donde está el jugador
      en ese momento (no cambia durante el aviso y no lee entradas). `orbs` orbes en abanico
      separados `spreadDeg` grados alrededor de esa dirección. */
  Boss.prototype._aimAt = function (target) {
    var a = this.attackCfg || {};
    var base = Math.atan2(target.y - this.y, target.x - this.x);
    this.aimAngle = base;
    var count = Math.max(1, Math.round(a.orbs || 1));
    var spread = ((a.spreadDeg || 0) * Math.PI / 180);
    this.aimDirs = [];
    for (var i = 0; i < count; i++) {
      var ang = base + (i - (count - 1) / 2) * spread;
      this.aimDirs.push({ x: Math.cos(ang), y: Math.sin(ang) });
    }
  };

  /** Lanza los orbes al terminar el aviso (un golpe pendiente por orbe que toque al jugador). */
  Boss.prototype._fireOrbs = function () {
    var a = this.attackCfg || {};
    var dirs = (this.aimDirs && this.aimDirs.length) ? this.aimDirs : [{ x: this.attackDir.x, y: this.attackDir.y }];
    for (var i = 0; i < dirs.length; i++) {
      this.shots.push({
        id: (a.id || 'bossOrb') + 'Shot',
        x: this.x,
        y: this.y,
        dirX: dirs[i].x,
        dirY: dirs[i].y,
        speed: a.shotSpeed || 180,
        left: a.shotRange || a.reach || 200,
        radius: a.shotRadius || 4,
        damage: a.damage,
        knockback: a.knockback || 0,
        hitstop: a.hitstop || 0,
        color: (a.colors && a.colors.line) || null
      });
    }
    this.aimDirs = [];
  };

  /** Avanza los orbes (día 20): rectos, sin leer entradas; al tocar la caja del jugador dejan
      un golpe pendiente (bloqueable; el parry lo rechaza y aturde al jefe por `source`). */
  Boss.prototype._updateShots = function (dtMs, target, arena) {
    if (!this.shots || !this.shots.length) return;
    var targetAlive = !!target && target.alive !== false;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var sh = this.shots[i];
      var step = sh.speed * dtMs / 1000;
      sh.x += sh.dirX * step;
      sh.y += sh.dirY * step;
      sh.left -= step;
      var touches = false;
      var rad = sh.radius || 4;
      if (targetAlive && typeof target.getHitbox === 'function') {
        var box = target.getHitbox();
        if (sh.x + rad >= box.x && sh.x - rad <= box.x + box.w && sh.y + rad >= box.y && sh.y - rad <= box.y + box.h) touches = true;
      }
      if (touches) {
        this.pendingHits.push({
          id: sh.id,
          damage: sh.damage,
          dirX: sh.dirX,
          dirY: sh.dirY,
          knockback: sh.knockback || 0,
          hitstop: sh.hitstop || 0,
          unblockable: false,
          attackKind: 'orb',
          source: this
        });
        this.shots.splice(i, 1);
        continue;
      }
      if (sh.left <= 0 || sh.x < 0 || sh.y < 0 || (arena && (sh.x > arena.width || sh.y > arena.height))) this.shots.splice(i, 1);
    }
  };

  /**
   * Recibe daño. info: { attackId, dirX, dirY, knockback, hitstop }. El jefe no se empuja.
   * Al cruzar el umbral de la fase 2 cambia de fase, cancela el ataque en curso (sin daño
   * fantasma) y marca `phaseEventPending` para que la escena anuncie «¡FASE 2!».
   */
  Boss.prototype.takeDamage = function (amount, info) {
    if (!this.alive) return 0;
    amount = amount > 0 ? amount : 0;
    var before = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    var dealt = before - this.hp;
    this.damageTakenTotal += dealt;
    this.blinkMsLeft = this.cfg.hitFlashMs || 110;
    this.hitSeq++;
    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dying';
      this.deathMsLeft = this.deathMs;
      this.attackState = 'idle';
      this.pattern = null;
      this.attackCfg = null;
      this.attackT = 0;
      this.attackHitDone = false;
      this.stunMsLeft = 0;
      this.pendingHits = [];
      this.pendingAdds = [];
      this.shots = [];
      this.aimDirs = [];
      this.deaths++;
      return dealt;
    }
    var pct = (this.cfg.phases && this.cfg.phases.secondAtHpPct) || 0.5;
    if (this.phase === 1 && this.hp <= this.maxHp * pct) {
      this.phase = 2;
      this.phasesReached = 2;
      this.phaseEventPending = true;
      // Transición justa: se corta el aviso o golpe en curso y hay una pausa sin atacar.
      this.state = 'idle';
      this.attackState = 'idle';
      this.pattern = null;
      this.attackCfg = null;
      this.attackT = 0;
      this.attackHitDone = false;
      this.pendingHits = [];
      this.shots = [];
      this.aimDirs = [];
      this.patternIndex = 0;
      this.attackCooldownLeft = Math.max(this.attackCooldownLeft, this.cfg.transitionMs || 0);
      var adds = this.cfg.adds;
      if (adds && this.phase >= (adds.fromPhase || 2)) {
        this.addsTimer = adds.firstDelayMs || 0;
        this.addsSpawned = 0;
      }
    }
    return dealt;
  };

  /** Aturde al jefe (lo provoca un parry en ventana). Cancela aviso o golpe en curso. */
  Boss.prototype.stun = function (ms) {
    if (!this.alive || this.state === 'dying' || this.state === 'dead') return false;
    ms = ms > 0 ? ms : 0;
    var cap = this.cfg.stunCapMs || ms;
    if (cap > 0 && ms > cap) ms = cap;
    this.stunMsLeft = Math.max(this.stunMsLeft, ms);
    this.stunCount++;
    this.state = 'stunned';
    this.attackState = 'idle';
    this.pattern = null;
    this.attackCfg = null;
    this.attackT = 0;
    this.attackHitDone = false;
    this.pendingHits = [];
    this.pendingAdds = [];
    this.shots = [];
    this.aimDirs = [];
    return true;
  };

  Boss.prototype._clampToArena = function (arena) {
    if (!arena) return;
    var wall = arena.wall || 0;
    this.x = Math.max(wall + this.halfW, Math.min(arena.width - wall - this.halfW, this.x));
    this.y = Math.max(wall + this.halfH, Math.min(arena.height - wall - this.halfH, this.y));
  };

  /**
   * Avanza el jefe dt segundos. opts: { canAttack, addsAlive, addsBlocked }.
   * - canAttack lo da el coordinador (turno de ataque): mientras el jefe avisa o golpea, los
   *   demás esperan; el jefe tiene prioridad cuando está listo.
   * - addsAlive: cuántos adds viven ahora (tope maxAlive); addsBlocked: tope de la oleada.
   */
  /** Paso fijo: lógica de siempre (`_updateCore`) y después el estado de animación del sprite (día 31). */
  Boss.prototype.update = function (dt, arena, target, opts) {
    var px0 = this.x, py0 = this.y;
    this._updateCore(dt, arena, target, opts);
    var mdx = this.x - px0, mdy = this.y - py0;
    this.moved = (mdx * mdx + mdy * mdy) > 0.01;
    if (DS.Sprites) {
      if (this.moved) {
        this.moveDir = DS.Sprites.dirFromVector(mdx, mdy, this.moveDir || 'down');
        this.faceDir = this.moveDir;
      }
      if ((this.state === 'telegraph' || this.state === 'active') && this.attackDir) {
        this.faceDir = DS.Sprites.dirFromVector(this.attackDir.x, this.attackDir.y, this.faceDir || 'down');
      }
    }
    this.animMs += dt > 0 ? dt * 1000 : 0;
  };

  Boss.prototype._updateCore = function (dt, arena, target, opts) {
    opts = opts || {};
    var dtMs = dt * 1000;
    this.pendingHits = [];
    this.pendingAdds = [];

    if (this.blinkMsLeft > 0) this.blinkMsLeft = Math.max(0, this.blinkMsLeft - dtMs);

    // Marca en el suelo antes de aparecer.
    if (this.state === 'mark') {
      this.markMsLeft -= dtMs;
      if (this.markMsLeft <= 0) {
        this.markMsLeft = 0;
        this.state = 'idle';
        this.alive = true;
        this.hp = this.maxHp;
        this.attackState = 'idle';
        this.attackCooldownLeft = this.cfg.firstDelayMs || 0;
        this.reacted = true;
        this.intent = 'idle';
      }
      return;
    }

    if (this.state === 'dying') {
      this.deathMsLeft -= dtMs;
      if (this.deathMsLeft <= 0) {
        this.deathMsLeft = 0;
        this.state = 'dead';
      }
      return;
    }
    if (this.state === 'dead') return;

    // Día 20: los orbes en vuelo siguen su carril mientras el jefe hace otra cosa.
    this._updateShots(dtMs, target, arena);

    if (this.attackCooldownLeft > 0) this.attackCooldownLeft = Math.max(0, this.attackCooldownLeft - dtMs);

    if (this.state === 'stunned') {
      this.intent = 'stunned';
      this.stunMsLeft -= dtMs;
      if (this.stunMsLeft <= 0) {
        this.stunMsLeft = 0;
        this.state = 'idle';
        this.attackState = 'idle';
        this.attackT = 0;
        this.attackCooldownLeft = Math.max(this.attackCooldownLeft, this.cfg.stunRecoverMs || 0);
      }
      return;
    }

    // Adds menores de la fase 2: se piden aquí y RunScene los coloca (con marca) si caben.
    var adds = this.cfg.adds;
    if (adds && this.phase >= (adds.fromPhase || 2) && this.state !== 'dying' && this.state !== 'dead') {
      this.addsTimer -= dtMs;
      if (this.addsTimer <= 0 && this.addsSpawned < (adds.maxTotal || 0)) {
        if ((opts.addsAlive || 0) < (adds.maxAlive || 0) && !opts.addsBlocked) {
          this.pendingAdds.push(adds.type || 'stalker');
          this.addsSpawned++;
          this.addsTimer = adds.everyMs || 0;
        } else {
          this.addsTimer = 400; // reintenta pronto si los vivos están al tope
        }
      }
    }

    var targetAlive = !!target && target.alive !== false;
    var speed = this.speed || 0;

    if (this.state === 'idle') {
      if (!targetAlive) { this.intent = 'idle'; return; }
      var dx = target.x - this.x;
      var dy = target.y - this.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (this.attackCooldownLeft <= 0 && opts.canAttack !== false && dist <= (this.cfg.attackRange || 0)) {
        // Empieza el aviso: el patrón sale de la secuencia fija de la fase y la dirección
        // cardinal se fija hacia el jugador (no cambia durante el aviso; no lee entradas).
        var pd = this._phaseData();
        var seq = pd.sequence && pd.sequence.length ? pd.sequence : ['sweep'];
        var pattern = seq[this.patternIndex % seq.length];
        this.patternIndex++;
        this.pattern = pattern;
        this.attackCfg = this._attackFor(pattern);
        if (Math.abs(dx) >= Math.abs(dy)) this.attackDir = { x: dx >= 0 ? 1 : -1, y: 0 };
        else this.attackDir = { x: 0, y: dy >= 0 ? 1 : -1 };
        this.state = 'telegraph';
        this.attackState = 'telegraph';
        this.attackT = 0;
        this.attackHitDone = false;
        // Día 20: los orbes fijan su puntería (abanico) al empezar el aviso.
        if (this.attackCfg.kind === 'orb') this._aimAt(target);
        this.waiting = false;
        this.intent = 'attack';
        return;
      }
      this.waiting = opts.canAttack === false || this.attackCooldownLeft > 0;
      this.intent = this.waiting ? 'wait' : 'engage';
      if (dist > (this.cfg.attackRange || 0) * 0.8 && dist > 0.001) {
        var step = speed * dtMs / 1000;
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
      return;
    }

    if (this.state === 'telegraph') {
      this.attackState = 'telegraph';
      this.intent = 'attack';
      this.attackT += dtMs;
      if (this.attackT >= this.attackCfg.telegraphMs) {
        this.state = 'active';
        this.attackState = 'active';
        this.attackT = Math.max(0, this.attackT - this.attackCfg.telegraphMs);
        this.attackHitDone = false;
        // Día 20: al acabar el aviso salen los orbes (o nada, si el ataque es cuerpo a cuerpo).
        if (this.attackCfg.kind === 'orb') this._fireOrbs();
      }
      return;
    }

    if (this.state === 'active') {
      this.attackState = 'active';
      this.intent = 'attack';
      this.attackT += dtMs;
      // Día 20: embestida (kind 'line'): el jefe avanza por su carril durante la fase activa.
      if (this.attackCfg.kind === 'line') {
        var dash = (this.attackCfg.dashSpeed || 0) * dtMs / 1000;
        this.x += this.attackDir.x * dash;
        this.y += this.attackDir.y * dash;
        this._clampToArena(arena);
      }
      if (!this.attackHitDone && targetAlive && typeof target.getHitbox === 'function') {
        var boxes = this.getAttackHitboxes();
        var tbox = target.getHitbox();
        var hitNow = false;
        for (var bi = 0; bi < boxes.length; bi++) {
          if (boxes[bi] && DS.CombatSystem && DS.CombatSystem.rectsOverlap(boxes[bi], tbox)) { hitNow = true; break; }
        }
        if (hitNow) {
          this.attackHitDone = true;
          this.pendingHits.push({
            id: this.attackCfg.id + 'Hit',
            damage: this.attackCfg.damage,
            dirX: this.attackDir.x,
            dirY: this.attackDir.y,
            knockback: this.attackCfg.knockback || 0,
            hitstop: this.attackCfg.hitstop || 0,
            unblockable: !!this.attackCfg.unblockable,
            attackKind: this.pattern,
            source: this
          });
        }
      }
      if (this.attackT >= this.attackCfg.activeMs) {
        this.state = 'recovery';
        this.attackState = 'recovery';
        this.attackT = 0;
      }
      return;
    }

    if (this.state === 'recovery') {
      this.attackState = 'recovery';
      this.intent = 'recover';
      this.attackT += dtMs;
      if (this.attackT >= this.attackCfg.recoveryMs) {
        this.state = 'idle';
        this.attackState = 'idle';
        this.attackT = 0;
        this.pattern = null;
        this.attackCfg = null;
        this.attackCooldownLeft = this._phaseData().cooldownMs || 0;
      }
    }

    this._clampToArena(arena);
  };

  /** Id del sprite del jefe: mano, patas o tormenta; `2` en la fase 2 (día 31). */
  Boss.prototype.spriteId = function () {
    var base = this.cfg.shape || 'mano';
    return this.phase >= 2 ? base + '2' : base;
  };

  /** Animación, dirección y fotograma del sprite según el estado (día 31). */
  Boss.prototype.getSpriteState = function () {
    var anim = 'idle';
    var dir = this.faceDir || 'down';
    var frame = 0;
    var S = DS.Sprites;
    var ad = this.attackDir;
    var attackDir = (ad && S) ? S.dirFromVector(ad.x, ad.y, this.faceDir || 'down') : (this.faceDir || 'down');
    switch (this.state) {
      case 'telegraph':
        anim = 'windup'; dir = attackDir;
        frame = this.attackT ? (Math.floor(this.attackT / 90) % 2) : 0;
        break;
      case 'active':
        anim = 'strike'; dir = attackDir;
        frame = this.attackT ? (Math.floor(this.attackT / 80) % 2) : 0;
        break;
      case 'stunned':
        anim = 'stunned'; frame = 0;
        break;
      case 'dying':
      case 'dead':
        anim = 'dying'; frame = 0;
        break;
      default:
        anim = this.moved ? 'run' : 'idle';
        frame = S ? S.frameIndex('boss', anim, this.animMs) : 0;
    }
    return { anim: anim, dir: dir, frame: frame };
  };

  Boss.prototype._dirAngle = function () {
    var d = this.attackDir;
    if (d.x > 0) return 0;
    if (d.x < 0) return Math.PI;
    if (d.y > 0) return Math.PI / 2;
    return -Math.PI / 2;
  };

  /** Dibujo provisional (sin arte definitivo): mano gigante; aviso de barrido o de agarre. */
  Boss.prototype.draw = function (ctx, origin) {
    var col = this.cfg.colors || {};
    var sx = Math.round(this.x) - origin.x;
    var sy = Math.round(this.y) - origin.y;
    var hw = this.halfW;
    var hh = this.halfH;
    var phase2 = this.phase >= 2;

    // Marca de aparición: anillo rojo grande que se cierra.
    if (this.state === 'mark') {
      var total = this.spawnMarkMs || 1;
      var k = 1 - Math.max(0, Math.min(1, this.markMsLeft / total));
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(k * Math.PI * 4);
      ctx.strokeStyle = col.mark || '#d1344a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, 26 - 16 * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (this.state === 'dying') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - (1 - Math.max(0, this.deathMsLeft / (this.deathMs || 1))));
    }

    // Aviso/golpe: cajas del ataque en curso (barrido, agarre, pinza, embestida, onda) o líneas
    // de puntería de los orbes. Día 20: cada ataque trae sus colores en `colors`; el barrido y
    // el agarre de la mano usan los de siempre.
    var tele = this.state === 'telegraph';
    var active = this.state === 'active';
    var acol = (this.attackCfg && this.attackCfg.colors) || {};
    var isGrab = this.pattern === 'grab';
    var lineCol = acol.line || (isGrab ? (col.grab || '#ffb454') : (col.sweep || '#ff5a6e'));
    var fillCol = acol.fill || (isGrab ? (col.grabFill || 'rgba(255, 180, 84, 0.22)') : (col.sweepFill || 'rgba(255, 90, 110, 0.20)'));
    if ((tele || active) && this.attackCfg) {
      var prog = tele ? this.getTelegraphProgress() : 1;
      var boxes = this.getAttackHitboxes();
      for (var bxi = 0; bxi < boxes.length; bxi++) {
        var box = boxes[bxi];
        if (!box) continue;
        var bx = Math.round(box.x) - origin.x;
        var by = Math.round(box.y) - origin.y;
        ctx.save();
        if (active) {
          ctx.fillStyle = fillCol.replace(/0\.\d+\)/, '0.45)');
          ctx.fillRect(bx, by, box.w, box.h);
        } else {
          // Carril tenue y carga que avanza desde el jefe hacia el final del alcance.
          ctx.fillStyle = fillCol;
          ctx.fillRect(bx, by, box.w, box.h);
          ctx.fillStyle = lineCol;
          if (box.w >= box.h) {
            var gw = box.w * prog;
            ctx.fillRect((bx + box.w / 2) >= sx ? bx : bx + box.w - gw, by, gw, box.h);
          } else {
            var gh = box.h * prog;
            ctx.fillRect(bx, (by + box.h / 2) >= sy ? by : by + box.h - gh, box.w, gh);
          }
          ctx.strokeStyle = lineCol;
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 0.5, by + 0.5, box.w - 1, box.h - 1);
        }
        ctx.restore();
      }
      // Orbes: líneas de puntería punteadas durante el aviso (avanzan con la carga).
      if (this.attackCfg.kind === 'orb' && tele) {
        var dirs = this.aimDirs && this.aimDirs.length ? this.aimDirs : [];
        var range = this.attackCfg.shotRange || this.attackCfg.reach || 200;
        ctx.fillStyle = lineCol;
        for (var di = 0; di < dirs.length; di++) {
          var dd = dirs[di];
          for (var t = 10; t <= range * prog; t += 10) {
            ctx.fillRect(Math.round(sx + dd.x * t) - 1, Math.round(sy + dd.y * t) - 1, 3, 3);
          }
        }
      }
      if (tele && Math.floor(this.attackT / 90) % 2 === 0) {
        // Aviso parpadeante sobre la cabeza: «!» grande.
        ctx.fillStyle = (isGrab || acol.line) ? (acol.line || '#ffd75a') : '#ff5a6e';
        ctx.fillRect(sx - 1, sy - hh - 16, 3, 8);
        ctx.fillRect(sx - 1, sy - hh - 6, 3, 3);
      }
    }
    // Orbes en vuelo (día 20): halo del color del ataque y núcleo claro.
    if (this.shots && this.shots.length) {
      for (var si = 0; si < this.shots.length; si++) {
        var sh = this.shots[si];
        var orx = Math.round(sh.x) - origin.x;
        var ory = Math.round(sh.y) - origin.y;
        ctx.fillStyle = fillCol;
        ctx.fillRect(orx - 5, ory - 5, 10, 10);
        ctx.fillStyle = sh.color || lineCol;
        ctx.fillRect(orx - 3, ory - 3, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(orx - 1, ory - 1, 2, 2);
      }
    }

    // Sombra (día 35: el perfil de calidad media no la dibuja).
    if (!DS.Quality || DS.Quality.get().shadows !== false) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(sx - hw, sy + hh - 3, hw * 2, 3);
    }

    // Aura de la fase 2: marco rojo palpitante alrededor del cuerpo.
    if (phase2 && !this.state.stunned) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 90, 60, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - hw - 3.5, sy - hh - 2.5, hw * 2 + 7, hh * 2 + 5);
      ctx.restore();
    }

    var flash = this.blinkMsLeft > 0;
    var body = flash ? '#ffffff' : (phase2 ? (col.phase2Body || '#5a1622') : (col.body || '#3b1b3f'));
    var body2 = flash ? '#ffffff' : (phase2 ? (col.phase2Body2 || '#a83232') : (col.body2 || '#6d2f5e'));
    var horn = flash ? '#ffffff' : (phase2 ? (col.phase2Horn || '#2a0a10') : (col.horn || '#1a0c1e'));
    var eye = flash ? '#ffffff' : (phase2 ? (col.phase2Eye || '#ff5a3c') : (col.eye || '#ffd75a'));

    // Día 20: dibujo propio por jefe (`shape` en datos); sin shape, la mano de siempre.
    // Día 31: si el jefe tiene sprite animado (DS.Sprites, fase 1 y fase 2), se usa la hoja.
    var shape = this.cfg.shape || 'mano';
    var sid = this.spriteId();
    if (DS.Sprites && DS.Sprites.has('boss', sid)) {
      var sst = this.getSpriteState();
      DS.Sprites.draw(ctx, 'boss', sid, sst.anim, sst.dir, sst.frame, sx, sy + hh, { flash: flash });
    } else if (shape === 'patas') {
      this._drawPatas(ctx, sx, sy, hw, hh, body, body2, horn, eye, phase2);
    } else if (shape === 'tormenta') {
      this._drawTormenta(ctx, sx, sy, hw, hh, body, body2, horn, eye, phase2);
    } else {

    // Cuerpo: palma grande y muñeca.
    ctx.fillStyle = body2;
    ctx.fillRect(sx - hw + 3, sy - hh + 2, hw * 2 - 6, 5);
    ctx.fillStyle = body;
    ctx.fillRect(sx - hw, sy - hh + 6, hw * 2, hh * 2 - 10);
    ctx.fillStyle = body2;
    ctx.fillRect(sx - hw + 10, sy + hh - 8, hw * 2 - 20, 5);
    // Dedos (garra): cuatro rectángulos en la parte superior.
    ctx.fillStyle = body;
    for (var f = 0; f < 4; f++) {
      var fx = sx - hw + 2 + f * 9;
      ctx.fillRect(fx, sy - hh - 6, 5, 12);
      ctx.fillStyle = horn;
      ctx.fillRect(fx + 1, sy - hh - 10, 3, 5);
      ctx.fillStyle = body;
    }
    // Cuernos laterales
    ctx.fillStyle = horn;
    ctx.fillRect(sx - hw - 4, sy - hh + 4, 5, 7);
    ctx.fillRect(sx + hw - 1, sy - hh + 4, 5, 7);
    // Ojo(s): uno grande en fase 1; dos rasgados en fase 2.
    ctx.fillStyle = eye;
    if (phase2) {
      ctx.fillRect(sx - 11, sy + 1, 8, 4);
      ctx.fillRect(sx + 3, sy + 1, 8, 4);
    } else {
      ctx.fillRect(sx - 6, sy, 12, 6);
      ctx.fillStyle = horn;
      ctx.fillRect(sx - 1, sy + 1, 3, 4);
    }
    // Marca de la frente (roja en fase 2)
    ctx.fillStyle = phase2 ? '#ff5a3c' : horn;
    ctx.fillRect(sx - 1, sy - 8, 2, 5);

    } // fin del cuerpo de la mano

    // Estrellas de aturdimiento
    if (this.state === 'stunned') {
      ctx.fillStyle = '#ffe36e';
      for (var s = 0; s < 3; s++) {
        var ang = (this.stunMsLeft / 120) + s * 2.1;
        ctx.fillRect(sx + Math.round(Math.cos(ang) * 16) - 1, sy - hh - 14 + Math.round(Math.sin(ang) * 4), 3, 3);
      }
    }

    // Barra de vida breve sobre la cabeza (además del panel del HUD).
    if (this.hp < this.maxHp) {
      var bw = 36;
      var pct = Math.max(0, Math.min(1, this.hp / this.maxHp));
      ctx.fillStyle = 'rgba(11, 10, 18, 0.75)';
      ctx.fillRect(sx - bw / 2, sy - hh - 20, bw, 3);
      ctx.fillStyle = phase2 ? '#ff5a3c' : '#d1344a';
      ctx.fillRect(sx - bw / 2, sy - hh - 20, Math.round(bw * pct), 3);
    }

    if (this.state === 'dying') ctx.restore();
  };

  /** Dibujo del Demonio de las patas (día 20): arácnido bajo con pinzas y placas dorsales. */
  Boss.prototype._drawPatas = function (ctx, sx, sy, hw, hh, body, body2, horn, eye, phase2) {
    // Patas: tres a cada lado; en la fase 2 se abren más.
    ctx.fillStyle = horn;
    for (var l = 0; l < 3; l++) {
      var ly = sy - hh + 5 + l * 8;
      var lx = phase2 ? 8 : 6;
      ctx.fillRect(sx - hw - lx, ly, lx + 2, 3);
      ctx.fillRect(sx + hw - 2, ly, lx + 2, 3);
      ctx.fillRect(sx - hw - lx - 2, ly + (l === 1 ? 4 : 0), 3, 5);
      ctx.fillRect(sx + hw + lx - 1, ly + (l === 1 ? 4 : 0), 3, 5);
    }
    // Caparazón: placas dorsales.
    ctx.fillStyle = body;
    ctx.fillRect(sx - hw, sy - hh + 6, hw * 2, hh * 2 - 10);
    ctx.fillStyle = body2;
    ctx.fillRect(sx - hw + 2, sy - hh + 4, hw * 2 - 4, 5);
    ctx.fillRect(sx - hw + 5, sy - 2, hw * 2 - 10, 4);
    ctx.fillStyle = body;
    ctx.fillRect(sx - hw + 3, sy - hh + 2, hw * 2 - 6, 2);
    // Pinzas (mandíbulas delante, arriba).
    ctx.fillStyle = horn;
    ctx.fillRect(sx - hw + 3, sy - hh - 4, 5, 8);
    ctx.fillRect(sx + hw - 8, sy - hh - 4, 5, 8);
    ctx.fillRect(sx - hw + 1, sy - hh - 7, 4, 4);
    ctx.fillRect(sx + hw - 5, sy - hh - 7, 4, 4);
    // Ojos: dos (fase 1) o cuatro (fase 2).
    ctx.fillStyle = eye;
    ctx.fillRect(sx - 8, sy - 1, 5, 4);
    ctx.fillRect(sx + 3, sy - 1, 5, 4);
    if (phase2) {
      ctx.fillRect(sx - 14, sy - 4, 4, 3);
      ctx.fillRect(sx + 10, sy - 4, 4, 3);
    }
    // Marca dorsal.
    ctx.fillStyle = phase2 ? '#ff8a3c' : horn;
    ctx.fillRect(sx - 1, sy + hh - 13, 2, 5);
  };

  /** Dibujo del Demonio de la tormenta (día 20): manto flotante con núcleo y chispas. */
  Boss.prototype._drawTormenta = function (ctx, sx, sy, hw, hh, body, body2, horn, eye, phase2) {
    // Capucha y manto.
    ctx.fillStyle = horn;
    ctx.fillRect(sx - hw - 2, sy - hh + 2, hw * 2 + 4, 6);
    ctx.fillStyle = body;
    ctx.fillRect(sx - hw, sy - hh + 6, hw * 2, hh * 2 - 8);
    ctx.fillStyle = body2;
    ctx.fillRect(sx - hw + 2, sy - hh + 8, hw * 2 - 4, 5);
    ctx.fillStyle = body;
    ctx.fillRect(sx - hw + 3, sy - hh, hw * 2 - 6, 5);
    // Jirones del manto (más largos en fase 2).
    ctx.fillStyle = horn;
    for (var t = 0; t < 3; t++) {
      ctx.fillRect(sx - hw + 2 + t * 10, sy + hh - 6, 6, 6 + (phase2 ? 4 : 0));
    }
    // Ojos brillantes.
    ctx.fillStyle = eye;
    ctx.fillRect(sx - 8, sy - 2, 5, 4);
    ctx.fillRect(sx + 3, sy - 2, 5, 4);
    // Núcleo de tormenta.
    ctx.fillStyle = body2;
    ctx.fillRect(sx - 4, sy + 4, 8, 8);
    ctx.fillStyle = eye;
    ctx.fillRect(sx - 2, sy + 6, 4, 4);
    // Chispas alrededor (más en fase 2).
    ctx.fillStyle = eye;
    ctx.fillRect(sx - hw - 6, sy - 4, 3, 3);
    ctx.fillRect(sx + hw + 3, sy + 2, 3, 3);
    if (phase2) {
      ctx.fillRect(sx - hw - 3, sy + 8, 3, 3);
      ctx.fillRect(sx + hw, sy - 10, 3, 3);
    }
    // Marca de la frente.
    ctx.fillStyle = phase2 ? '#ff7ad9' : horn;
    ctx.fillRect(sx - 1, sy - hh - 4, 2, 4);
  };

  DS.Boss = Boss;
  DS.Boss.statsFor = statsFor;
})(typeof window !== 'undefined' ? window : globalThis);
