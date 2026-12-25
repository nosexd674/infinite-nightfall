/* Enemigo real (días 7, 10 y 11). Usa la misma interfaz que el maniquí:
   { id, alive, x, y, getHurtbox(), takeDamage(dmg, info) } y además stun(ms).
   Estados: 'mark' (marca visible antes de aparecer) -> 'idle' (percibe, persigue o se coloca a
   distancia) -> 'telegraph' (aviso) -> 'active' (un golpe por swing, o un dardo si es a distancia)
   -> 'recovery' -> 'idle'; 'stunned' (parry); 'dying' -> 'dead'.
   Percepción (día 11): solo ve al jugador si está dentro de su `visionRange` y hay línea de visión
   libre (DS.Perception: muros y obstáculos de datos de la arena); a quemarropa lo oye. Necesita
   `reactionMs` con el jugador a la vista antes de responder (perseguir o atacar). Si lo pierde de
   vista, va a `lastSeen` (última posición conocida), busca alrededor y, si no lo encuentra, vuelve
   a su zona (centro de la arena). Nunca lee entradas del jugador: solo posiciones.
   Los enemigos a distancia (hostigador) guardan sus dardos en `shots`, que vuelan solos.
   Todos los valores salen de DS.ENEMY_CONFIG. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function typeCfg(type) {
    var all = DS.ENEMY_CONFIG || {};
    var types = all.types || {};
    return types[type] || types.stalker || {};
  }

  function sharedCfg() {
    return (DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.shared) || {};
  }

  function Enemy(options) {
    options = options || {};
    this.type = options.type || 'stalker';
    // Escalado por nivel (día 14): la vida, el daño, la velocidad y la XP salen de los datos
    // base y de DS.LevelScaling según el nivel de la partida (options.level = oleada; por
    // defecto 1, que no escala). La escena solo pasa el nivel; los números viven en datos.
    this.level = (options.level !== undefined) ? options.level : 1;
    this.baseCfg = typeCfg(this.type);
    if (DS.LevelScaling) {
      var st = DS.LevelScaling.enemyStats(this.type, this.level);
      this.level = st.level;
      this.cfg = DS.LevelScaling.applyToCfg(this.type, this.level);
      this.xp = st.xp;       // XP base escalada que da al morir (RunScene la aplica con mejoras)
    } else {
      this.cfg = this.baseCfg;
      this.xp = undefined;
    }
    this.shared = sharedCfg();
    this.id = options.id || ('enemy-' + this.type + '-' + (Enemy._seq = (Enemy._seq || 0) + 1));
    this.name = this.cfg.name || this.type;
    this.halfW = this.cfg.halfW;
    this.halfH = this.cfg.halfH;
    this.maxHp = this.cfg.maxHp;
    this.spawnMarkMs = this.shared.spawnMarkMs || 0;
    this.deathMs = this.shared.deathMs || 0;
    this.x = options.x !== undefined ? options.x : 0;
    this.y = options.y !== undefined ? options.y : 0;
    this.reset();
  }

  Enemy.prototype.reset = function () {
    this.hp = this.maxHp;
    this.alive = false;          // aún no ha aparecido (estado 'mark')
    this.state = 'mark';         // 'mark' | 'idle' | 'telegraph' | 'active' | 'recovery' | 'stunned' | 'dying' | 'dead'
    this.markMsLeft = this.spawnMarkMs;
    this.deathMsLeft = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.blinkMsLeft = 0;
    this.attackState = 'idle';
    this.attackT = 0;
    this.attackDir = { x: 0, y: 1 };
    this.attackHitDone = false;
    this.attackCooldownLeft = 0;
    this.stunMsLeft = 0;
    this.stunCount = 0;
    this.deaths = 0;
    this.pendingHits = [];
    this.shots = [];             // dardos en vuelo (solo enemigos a distancia)
    this.hitSeq = 0;             // contador propio de golpes encajados (para tests)
    // Percepción y memoria (día 11).
    this.sees = false;           // ¿ve u oye al jugador ahora mismo?
    this.reacted = false;        // ¿ya reaccionó (tiempo de reacción cumplido con el jugador a la vista)?
    this.speedMul = 1;           // multiplicador de velocidad por evento temporal (día 18, frenesí)
    this.viewMul = 1;            // multiplicador de vista por evento temporal (día 18, niebla)
    // Al colocarse directamente en 'idle' (pruebas) se considera ya alertado; la marca de
    // aparición lo pone a 0 para que todo enemigo que entra en juego tenga su tiempo de reacción.
    this.trackMs = this.cfg.reactionMs || 0;
    this.lastSeen = null;        // { x, y } última posición conocida del jugador (o null sin pistas)
    this.sinceSeenMs = 0;
    this.searchMsLeft = 0;       // ms que le quedan de búsqueda alrededor de la última posición vista
    this.searching = false;      // true = ya llegó a la última posición conocida y está buscando alrededor
    this.intent = 'idle';        // 'idle' | 'react' | 'toLastSeen' | 'search' | 'return' | 'engage' | 'wait' | 'attack' | 'recover'
    this.waiting = false;        // día 12: espera turno (ronda de espera, apartado o respiro)
    this.role = 'engage';        // día 12: 'engage' | 'wait' | 'ranged' | 'none' (lo marca el coordinador)
    var sc = DS.SESSION_CONFIG && DS.SESSION_CONFIG.start;
    this.zoneX = sc ? sc.x : 384; // su zona: el centro de la arena (vuelve ahí si no encuentra)
    this.zoneY = sc ? sc.y : 216;
  };

  Enemy.prototype.getHurtbox = function () {
    return { x: this.x - this.halfW, y: this.y - this.halfH, w: this.halfW * 2, h: this.halfH * 2 };
  };

  /**
   * Recibe daño. info: { attackId, dirX, dirY, knockback (px/s), hitstop }.
   * Devuelve el daño realmente aplicado (0 si no está vivo).
   */
  Enemy.prototype.takeDamage = function (amount, info) {
    if (!this.alive) return 0;
    amount = amount > 0 ? amount : 0;
    info = info || {};
    var before = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    var dealt = before - this.hp;
    this.blinkMsLeft = this.shared.hitFlashMs || 110;
    this.hitSeq++;
    var kb = (info.knockback || 0) * (this.cfg.knockbackScale || 0);
    this.knockVx += (info.dirX || 0) * kb;
    this.knockVy += (info.dirY || 0) * kb;
    if (this.hp <= 0) {
      // Muere: se corta su ataque y empieza la animación de muerte.
      this.alive = false;
      this.state = 'dying';
      this.deathMsLeft = this.deathMs;
      this.attackState = 'idle';
      this.attackT = 0;
      this.attackHitDone = false;
      this.stunMsLeft = 0;
      this.pendingHits = [];
      this.shots = [];
      this.deaths++;
    }
    return dealt;
  };

  /** Aturde al enemigo (lo provoca un parry): cancela aviso/ataque y suma uno al contador. */
  Enemy.prototype.stun = function (ms) {
    if (!this.alive || this.state === 'dying' || this.state === 'dead') return false;
    ms = ms > 0 ? ms : 0;
    this.stunMsLeft = Math.max(this.stunMsLeft, ms);
    this.stunCount++;
    this.state = 'stunned';
    this.attackState = 'idle';
    this.attackT = 0;
    this.attackHitDone = false;
    this.attackCooldownLeft = Math.max(this.attackCooldownLeft, this.cfg.cooldownMs || 0);
    this.pendingHits = [];
    this.shots = [];             // un parry corta también los dardos en vuelo
    return true;
  };

  Enemy.prototype.isStunned = function () { return this.alive && this.state === 'stunned'; };
  Enemy.prototype.isDying = function () { return this.state === 'dying'; };
  Enemy.prototype.isDead = function () { return this.state === 'dead'; };
  Enemy.prototype.isGone = function () { return this.state === 'dead'; };
  Enemy.prototype.getState = function () { return this.state; };
  Enemy.prototype.getAttackState = function () {
    return this.state === 'stunned' ? 'idle' : this.state;
  };

  /** Progreso del aviso de ataque (0..1) para dibujarlo; 0 si no está avisando. */
  Enemy.prototype.getTelegraphProgress = function () {
    var ms = this.cfg.telegraphMs || 0;
    if (this.state !== 'telegraph' || !(ms > 0)) return 0;
    return Math.max(0, Math.min(1, this.attackT / ms));
  };

  Enemy.prototype._clampToArena = function (arena) {
    if (!arena) return;
    var wall = arena.wall || 0;
    this.x = Math.max(wall + this.halfW, Math.min(arena.width - wall - this.halfW, this.x));
    this.y = Math.max(wall + this.halfH, Math.min(arena.height - wall - this.halfH, this.y));
  };

  /**
   * Avanza el enemigo dt segundos. opts: { canAttack: bool (solo uno avisa a la vez),
   * allies: [Enemy] (separación entre enemigos) }.
   */
  Enemy.prototype.update = function (dt, arena, target, opts) {
    opts = opts || {};
    var dtMs = dt * 1000;
    this.pendingHits = [];
    if (this.blinkMsLeft > 0) this.blinkMsLeft = Math.max(0, this.blinkMsLeft - dtMs);

    // Marca en el suelo: aún no existe como objetivo.
    if (this.state === 'mark') {
      this.markMsLeft -= dtMs;
      if (this.markMsLeft <= 0) {
        this.markMsLeft = 0;
        this.state = 'idle';
        this.alive = true;
        this.hp = this.maxHp;
        this.attackState = 'idle';
        this.attackCooldownLeft = this.cfg.firstDelayMs || 0;
        // Recién aparecido: aún no ha reaccionado. Como pista inicial guarda dónde estaba el
        // intruso al aparecer (ruido de entrada); desde aquí solo cuenta lo que ve u oye.
        this.trackMs = 0;
        this.lastSeen = (target && target.alive !== false) ? { x: target.x, y: target.y } : null;
        this.sinceSeenMs = 0;
        this.searchMsLeft = 0;
        this.searching = false;
        this.intent = 'toLastSeen';
      }
      return;
    }

    // Muerte: retroceso que se apaga y espera hasta desaparecer.
    if (this.state === 'dying') {
      this._applyKnockback(dt, arena);
      this.deathMsLeft -= dtMs;
      if (this.deathMsLeft <= 0) {
        this.deathMsLeft = 0;
        this.state = 'dead';
      }
      return;
    }
    if (this.state === 'dead') return;

    this._applyKnockback(dt, arena);

    // Percepción (día 11): qué ve u oye, memoria de la última posición y tiempo de reacción.
    this._perceive(dtMs, arena, target);

    if (this.state === 'stunned') {
      this.stunMsLeft -= dtMs;
      if (this.attackCooldownLeft > 0) this.attackCooldownLeft = Math.max(0, this.attackCooldownLeft - dtMs);
      if (this.stunMsLeft <= 0) {
        this.stunMsLeft = 0;
        this.state = 'idle';
        this.attackState = 'idle';
      }
      return;
    }

    this._separate(dt, opts.allies);
    this._updateAttack(dtMs, target, opts);
    if (this.cfg.ranged) this._updateShots(dtMs, target, arena);
    this._clampToArena(arena);
  };

  Enemy.prototype._applyKnockback = function (dt, arena) {
    var speed = Math.sqrt(this.knockVx * this.knockVx + this.knockVy * this.knockVy);
    if (!(speed > 0)) return;
    this.x += this.knockVx * dt;
    this.y += this.knockVy * dt;
    this._clampToArena(arena);
    var drop = (this.shared.knockFriction || 800) * dt;
    if (drop >= speed) {
      this.knockVx = 0;
      this.knockVy = 0;
    } else {
      var k = (speed - drop) / speed;
      this.knockVx *= k;
      this.knockVy *= k;
    }
  };

  /** Empuje suave entre enemigos para que no se solapen. */
  Enemy.prototype._separate = function (dt, allies) {
    if (!allies || allies.length < 2) return;
    var range = this.shared.separationRange || 20;
    var force = this.shared.separationForce || 90;
    for (var i = 0; i < allies.length; i++) {
      var o = allies[i];
      if (!o || o === this || !o.alive) continue;
      var dx = this.x - o.x;
      var dy = this.y - o.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d >= range) continue;
      if (d < 0.001) { dx = (i % 2 === 0 ? 1 : -1); dy = 0; d = 1; }
      this.x += (dx / d) * force * dt;
      this.y += (dy / d) * force * dt;
    }
  };

  Enemy.prototype._updateAttack = function (dtMs, target, opts) {
    var cfg = this.cfg;
    if (this.attackCooldownLeft > 0) this.attackCooldownLeft = Math.max(0, this.attackCooldownLeft - dtMs);
    var targetAlive = !!target && target.alive !== false;

    if (this.state === 'idle') {
      this.waiting = false;
      if (!this.reacted) {
        // Sin reaccionar todavía a lo que ve, o sin ver al jugador: manda la memoria.
        if (this.sees) { this.intent = 'react'; return; }
        this._updateIdleMemory(dtMs);
        return;
      }
      if (!targetAlive) return;
      this.intent = 'engage';
      this.role = opts.role || 'engage';
      var dx = target.x - this.x;
      var dy = target.y - this.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var trig = cfg.attackTrigger || 0;

      if (this.attackCooldownLeft <= 0 && opts.canAttack !== false && dist <= trig) {
        this.intent = 'attack';
        this.waiting = false;
        // Empieza el aviso: fija la dirección cardinal hacia el jugador (no cambia durante el aviso).
        if (Math.abs(dx) >= Math.abs(dy)) this.attackDir = { x: dx >= 0 ? 1 : -1, y: 0 };
        else this.attackDir = { x: 0, y: dy >= 0 ? 1 : -1 };
        this.state = 'telegraph';
        this.attackState = 'telegraph';
        this.attackT = 0;
        this.attackHitDone = false;
        return;
      }

      // Día 12: los que no tienen plaza de presión esperan su turno en una ronda alrededor del
      // jugador (punto calculado por DS.Coordinator), sin pegarse ni atacar.
      if (this.role === 'wait') {
        this.intent = 'wait';
        this.waiting = true;
        var wtx = (opts.waitX !== undefined ? opts.waitX : this.x) - this.x;
        var wty = (opts.waitY !== undefined ? opts.waitY : this.y) - this.y;
        var wd = Math.sqrt(wtx * wtx + wty * wty);
        if (wd > 3) {
          var ws = Math.min(((cfg.speed || 0) * (this.speedMul || 1)) * 0.85 * dtMs / 1000, wd);
          this.x += (wtx / wd) * ws;
          this.y += (wty / wd) * ws;
        }
        return;
      }

      // ¿Espera turno? Sin permiso de ataque (otro ataca, hueco o respiro) o aún enfriándose.
      var hold = opts.canAttack === false || this.attackCooldownLeft > 0;
      this.waiting = hold;

      if (cfg.ranged) {
        // A media distancia: retrocede si el jugador se acerca y se aproxima si está lejos.
        var sp0 = (cfg.speed || 0) * (this.speedMul || 1);
        if (dist < (cfg.keepMin || 0) && dist > 0.001) {
          var back = (cfg.retreatSpeed || sp0) * dtMs / 1000;
          this.x -= (dx / dist) * back;
          this.y -= (dy / dist) * back;
        } else if (dist > trig * 0.9) {
          var stepR = sp0 * dtMs / 1000;
          this.x += (dx / dist) * stepR;
          this.y += (dy / dist) * stepR;
        }
        return;
      }

      // Cuerpo a cuerpo sin turno: mantiene la distancia de espera (se aparta si está demasiado
      // cerca y se acerca si está lejos); no se pega al jugador.
      var standoff = opts.standoff || 0;
      if (hold && standoff > 0 && dist > 0.001) {
        if (dist < standoff) {
          var backStep = ((cfg.speed || 0) * (this.speedMul || 1)) * 0.75 * dtMs / 1000;
          this.x -= (dx / dist) * backStep;
          this.y -= (dy / dist) * backStep;
        } else if (dist > standoff + 8) {
          var holdStep = Math.min(((cfg.speed || 0) * (this.speedMul || 1)) * dtMs / 1000, dist - standoff);
          this.x += (dx / dist) * holdStep;
          this.y += (dy / dist) * holdStep;
        }
        return;
      }

      // Persigue hasta quedar a distancia de golpe (no se pega al jugador).
      if (dist > trig * 0.8) {
        var sp = (cfg.speed || 0) * (this.speedMul || 1);
        var step = sp * dtMs / 1000;
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
      return;
    }

    if (this.state === 'telegraph') {
      this.attackState = 'telegraph';
      this.intent = 'attack';
      this.attackT += dtMs;
      if (this.attackT >= cfg.telegraphMs) {
        this.state = 'active';
        this.attackState = 'active';
        this.attackT = Math.max(0, this.attackT - cfg.telegraphMs);
        this.attackHitDone = false;
        if (cfg.ranged) this._fireShot(); // el dardo sale al terminar el aviso
      }
      return;
    }

    if (this.state === 'active') {
      this.attackState = 'active';
      this.intent = 'attack';
      this.attackT += dtMs;
      if (!cfg.ranged && !this.attackHitDone && targetAlive && typeof target.getHitbox === 'function') {
        var box = DS.CombatSystem.computeHitbox(this.x, this.y, this.attackDir, { reach: cfg.reach, width: cfg.width });
        if (DS.CombatSystem.rectsOverlap(box, target.getHitbox())) {
          this.attackHitDone = true;
          this.pendingHits.push({
            id: cfg.id + 'Swing',
            damage: cfg.damage,
            dirX: this.attackDir.x,
            dirY: this.attackDir.y,
            knockback: cfg.knockback || 0,
            hitstop: cfg.hitstop || 0,
            source: this
          });
        }
      }
      if (this.attackT >= cfg.activeMs) {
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
      if (this.attackT >= cfg.recoveryMs) {
        this.state = 'idle';
        this.attackState = 'idle';
        this.attackT = 0;
        this.attackCooldownLeft = cfg.cooldownMs || 0;
      }
    }
  };

  /** Percepción (día 11): distancia + línea de visión (u oído a quemarropa) y tiempo de reacción. */
  Enemy.prototype._perceive = function (dtMs, arena, target) {
    var cfg = this.cfg;
    var reaction = cfg.reactionMs || 0;
    var targetAlive = !!target && target.alive !== false;
    var seen = false;
    if (targetAlive) {
      var dx = target.x - this.x;
      var dy = target.y - this.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var range = (cfg.visionRange || 0) * (this.viewMul || 1);
      var hear = cfg.hearRange || 0;
      if (dist <= hear) {
        seen = true; // lo oye aunque no haya línea de visión
      } else if (range > 0 && dist <= range) {
        seen = !!(DS.Perception && DS.Perception.hasLineOfSight(this.x, this.y, target.x, target.y, arena));
      }
    }
    this.sees = seen;
    if (seen) {
      // Solo mientras lo ve (u oye) actualiza la última posición conocida.
      this.lastSeen = { x: target.x, y: target.y };
      this.sinceSeenMs = 0;
      this.searching = false;
      if (this.trackMs < reaction) this.trackMs = Math.min(reaction, this.trackMs + dtMs);
    } else {
      // Al perderlo de vista hay que volver a reaccionar cuando reaparezca.
      this.trackMs = 0;
      this.sinceSeenMs += dtMs;
    }
    this.reacted = seen && this.trackMs >= reaction;
  };

  /** Sin el jugador a la vista: va a la última posición conocida, busca alrededor y, si no está,
      vuelve a su zona. No usa la posición actual del jugador (no la conoce). */
  Enemy.prototype._updateIdleMemory = function (dtMs) {
    var cfg = this.cfg;
    var shared = this.shared || {};
    var step = ((cfg.speed || 0) * (this.speedMul || 1)) * dtMs / 1000;
    var arrive = shared.memoryArriveRadius || 10;
    var ls = this.lastSeen;
    if (ls) {
      if (!this.searching) {
        var dx = ls.x - this.x;
        var dy = ls.y - this.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > arrive) {
          // Va hacia la última posición conocida (no hacia el jugador).
          this.intent = 'toLastSeen';
          this.x += (dx / d) * step;
          this.y += (dy / d) * step;
          return;
        }
        // Llegó a la última posición conocida: empieza la búsqueda alrededor.
        this.searching = true;
        this.searchMsLeft = cfg.searchMs || 0;
      }
      // Busca alrededor durante searchMs.
      this.searchMsLeft -= dtMs;
      if (this.searchMsLeft <= 0) {
        this.lastSeen = null; // no está: se rinde y vuelve a su zona
        this.searching = false;
        this.intent = 'return';
        return;
      }
      this.intent = 'search';
      var stepMs = shared.searchStepMs || 650;
      var radius = shared.searchRadius || 30;
      var elapsed = (cfg.searchMs || 0) - this.searchMsLeft;
      var idx = Math.floor(elapsed / stepMs) % 4;
      var ox = [0, 1, 0, -1][idx] * radius;
      var oy = [-1, 0, 1, 0][idx] * radius;
      var tx = ls.x + ox;
      var ty = ls.y + oy;
      var mdx = tx - this.x;
      var mdy = ty - this.y;
      var md = Math.sqrt(mdx * mdx + mdy * mdy);
      if (md > 0.001) {
        var mv = Math.min(step, md);
        this.x += (mdx / md) * mv;
        this.y += (mdy / md) * mv;
      }
      return;
    }
    // Sin pistas: vuelve a su zona (el centro de la arena) y se queda allí.
    var zx = this.zoneX - this.x;
    var zy = this.zoneY - this.y;
    var zd = Math.sqrt(zx * zx + zy * zy);
    if (zd > 6) {
      this.intent = 'return';
      var zs = Math.min(step, zd);
      this.x += (zx / zd) * zs;
      this.y += (zy / zd) * zs;
    } else {
      this.intent = 'idle';
    }
  };

  /** Intención actual de la IA (para depuración y pruebas). */
  Enemy.prototype.getIntent = function () { return this.intent; };
  /** ¿Ve u oye al jugador en este instante? */
  Enemy.prototype.seesPlayer = function () { return !!this.sees; };

  /** Dispara un dardo en la dirección cardinal fijada durante el aviso. */
  Enemy.prototype._fireShot = function () {
    var cfg = this.cfg;
    this.shots.push({
      id: cfg.id + 'Shot',
      x: this.x,
      y: this.y,
      dirX: this.attackDir.x,
      dirY: this.attackDir.y,
      speed: cfg.shotSpeed || 200,
      left: cfg.shotRange || cfg.reach || 160
    });
    this.attackHitDone = true;
  };

  /** Mueve los dardos en vuelo; si tocan la caja del objetivo, generan un golpe pendiente. */
  Enemy.prototype._updateShots = function (dtMs, target, arena) {
    if (!this.shots.length) return;
    var cfg = this.cfg;
    var targetAlive = !!target && target.alive !== false;
    var radius = cfg.shotRadius || 4;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i];
      var step = s.speed * dtMs / 1000;
      s.x += s.dirX * step;
      s.y += s.dirY * step;
      s.left -= step;
      var hit = false;
      if (targetAlive && typeof target.getHitbox === 'function') {
        var box = target.getHitbox();
        if (s.x + radius >= box.x && s.x - radius <= box.x + box.w &&
            s.y + radius >= box.y && s.y - radius <= box.y + box.h) hit = true;
      }
      if (hit) {
        this.pendingHits.push({
          id: s.id,
          damage: cfg.damage,
          dirX: s.dirX,
          dirY: s.dirY,
          knockback: cfg.knockback || 0,
          hitstop: cfg.hitstop || 0,
          source: this
        });
        this.shots.splice(i, 1);
        continue;
      }
      // Recorrido agotado o fuera de la arena: el dardo se apaga.
      if (s.left <= 0 || s.x < 0 || s.y < 0 || (arena && (s.x > arena.width || s.y > arena.height))) {
        this.shots.splice(i, 1);
      }
    }
  };

  Enemy.prototype._dirAngle = function () {
    var d = this.attackDir;
    if (d.x > 0) return 0;
    if (d.x < 0) return Math.PI;
    if (d.y > 0) return Math.PI / 2;
    return -Math.PI / 2;
  };

  /** Dibujo provisional: forma y colores por tipo (sin arte definitivo). */
  Enemy.prototype.draw = function (ctx, origin) {
    var cfg = this.cfg;
    var sx = Math.round(this.x) - origin.x;
    var sy = Math.round(this.y) - origin.y;

    // Marca de aparición: anillo que se cierra sobre el punto donde saldrá el demonio.
    if (this.state === 'mark') {
      var total = this.spawnMarkMs || 1;
      var k = 1 - Math.max(0, Math.min(1, this.markMsLeft / total));
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(k * Math.PI * 4);
      ctx.strokeStyle = cfg.mark || '#d1344a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, 14 - 8 * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.mark || '#d1344a';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var hw = this.halfW;
    var hh = this.halfH;

    // Muerte: la figura se encoge y se desvanece.
    var dyingK = 0;
    if (this.state === 'dying') {
      dyingK = 1 - Math.max(0, this.deathMsLeft / (this.deathMs || 1));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - dyingK);
    }

    // Sombra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(sx - hw, sy + hh - 1, hw * 2, 2);

    var flash = this.blinkMsLeft > 0;
    var telegraph = this.state === 'telegraph';
    var active = this.state === 'active';

    // Aviso del ataque: en el hostigador, línea de tiro cardinal que se llena hacia el blanco;
    // en los cuerpo a cuerpo, arco tenue que se llena con la dirección del golpe.
    if ((telegraph || active) && cfg.ranged) {
      var rd = this.attackDir;
      var rlen = cfg.shotRange || cfg.reach || 160;
      var progR = this.getTelegraphProgress();
      var lx0 = sx + rd.x * 6;
      var ly0 = sy + rd.y * 6;
      var lx1 = sx + rd.x * rlen;
      var ly1 = sy + rd.y * rlen;
      var cx1 = lx0 + rd.x * (rlen - 6) * (telegraph ? progR : 1);
      var cy1 = ly0 + rd.y * (rlen - 6) * (telegraph ? progR : 1);
      ctx.save();
      // Carril tenue (fondo de la línea de tiro).
      ctx.fillStyle = telegraph ? 'rgba(63, 184, 255, 0.28)' : 'rgba(191, 233, 255, 0.75)';
      if (ly0 === ly1) ctx.fillRect(Math.min(lx0, lx1), ly0 - 1, Math.abs(lx1 - lx0), 2);
      else ctx.fillRect(lx0 - 1, Math.min(ly0, ly1), 2, Math.abs(ly1 - ly0));
      // Carga: se llena del enemigo hacia el final del recorrido.
      if (telegraph) {
        ctx.fillStyle = cfg.eye || '#8ff0ff';
        if (ly0 === ly1) ctx.fillRect(Math.min(lx0, cx1), ly0 - 1, Math.abs(cx1 - lx0), 2);
        else ctx.fillRect(lx0 - 1, Math.min(ly0, cy1), 2, Math.abs(cy1 - ly0));
        // Punto de mira al final del recorrido.
        ctx.fillStyle = 'rgba(191, 233, 255, ' + (0.35 + 0.45 * progR).toFixed(2) + ')';
        ctx.fillRect(lx1 - 1, ly1 - 1, 2, 2);
        ctx.strokeStyle = 'rgba(141, 240, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(lx1, ly1, 3 + 1 * progR, 0, Math.PI * 2);
        ctx.stroke();
        if (Math.floor(this.attackT / 90) % 2 === 0) {
          ctx.fillStyle = '#ff5a6e';
          ctx.fillRect(sx - 1, sy - hh - 12, 2, 5);
          ctx.fillRect(sx - 1, sy - hh - 5, 2, 2);
        }
      } else {
        // Fogonazo corto del disparo.
        ctx.fillStyle = '#ffd75a';
        var fx0 = sx + rd.x * (hw + 2);
        var fy0 = sy + rd.y * (hw + 2);
        var fx1 = sx + rd.x * (hw + 11);
        var fy1 = sy + rd.y * (hw + 11);
        if (fy0 === fy1) ctx.fillRect(Math.min(fx0, fx1), fy0 - 2, Math.abs(fx1 - fx0), 4);
        else ctx.fillRect(fx0 - 2, Math.min(fy0, fy1), 4, Math.abs(fy1 - fy0));
      }
      ctx.restore();
    } else if (telegraph || active) {
      var ang = this._dirAngle();
      var prog = this.getTelegraphProgress();
      ctx.save();
      ctx.strokeStyle = telegraph ? 'rgba(209, 52, 74, 0.4)' : '#ff5a6e';
      ctx.lineWidth = telegraph ? 1 : 3;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, cfg.reach - 2, ang - 0.55, ang + 0.55);
      ctx.stroke();
      if (telegraph) {
        ctx.strokeStyle = cfg.eye || '#ffb454';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, cfg.reach - 2, ang - 0.55, ang - 0.55 + 1.1 * prog);
        ctx.stroke();
        if (Math.floor(this.attackT / 90) % 2 === 0) {
          ctx.fillStyle = '#ff5a6e';
          ctx.fillRect(sx - 1, sy - hh - 12, 2, 5);
          ctx.fillRect(sx - 1, sy - hh - 5, 2, 2);
        }
      }
      ctx.restore();
    }

    // Sombra + cuerpo
    ctx.fillStyle = flash ? '#ffffff' : cfg.body;
    ctx.fillRect(sx - hw, sy - hh + 3, hw * 2, hh * 2 - 3);
    // Hombros / volumen
    ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
    ctx.fillRect(sx - hw + 2, sy - hh + 3, hw * 2 - 4, 3);
    // Cuernos
    ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
    ctx.fillRect(sx - hw + 1, sy - hh, 2, 4);
    ctx.fillRect(sx + hw - 3, sy - hh, 2, 4);
    // Ojos
    ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
    ctx.fillRect(sx - 3, sy - hh + 6, 2, 2);
    ctx.fillRect(sx + 1, sy - hh + 6, 2, 2);
    // Garras (marcan hacia dónde mira)
    ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
    var d = this.attackDir;
    if (Math.abs(d.x) >= Math.abs(d.y)) ctx.fillRect(sx + (d.x > 0 ? hw : -hw - 3), sy - 2, 3, 4);
    else ctx.fillRect(sx - 2, sy + (d.y > 0 ? hh : -hh - 3), 4, 3);

    // Aturdimiento (parry): estrellas amarillas girando sobre la cabeza.
    if (this.state === 'stunned') {
      var spin = this.stunMsLeft / (this.shared.stunSpinMs || 110);
      ctx.fillStyle = '#ffd75a';
      for (var i = 0; i < 3; i++) {
        var a = spin + i * (Math.PI * 2 / 3);
        ctx.fillRect(sx + Math.round(Math.cos(a) * 7) - 1, sy - hh - 5 + Math.round(Math.sin(a) * 2), 2, 2);
      }
    }

    // Dardos en vuelo (hostigador): chispa clara con estela naranja.
    if (this.shots && this.shots.length) {
      for (var si = 0; si < this.shots.length; si++) {
        var sh = this.shots[si];
        var sxp = Math.round(sh.x) - origin.x;
        var syp = Math.round(sh.y) - origin.y;
        ctx.fillStyle = 'rgba(255, 90, 62, 0.5)';
        ctx.fillRect(sxp - sh.dirX * 3 - 2, syp - sh.dirY * 3 - 2, 5, 5);
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(sxp - 2, syp - 2, 4, 4);
        ctx.fillStyle = '#ff8a3c';
        ctx.fillRect(sxp - 1, syp - 1, 2, 2);
      }
    }

    // Estado de búsqueda (día 11): «?» amarillo si está vivo sin ver al jugador y sin atacar
    // (va a la última posición conocida, busca alrededor o vuelve a su zona).
    if (this.alive && !this.reacted && (this.intent === 'toLastSeen' || this.intent === 'search' || this.intent === 'return' || this.intent === 'idle')) {
      ctx.save();
      ctx.fillStyle = flash ? '#ffffff' : '#ffd75a';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('?', sx, sy - hh - 11);
      ctx.restore();
    }

    // Espera de turno (día 12): «…» lila sobre los enemigos que ya te perciben pero esperan
    // (ronda de espera, apartados mientras otro ataca o durante el respiro).
    if (this.alive && this.state === 'idle' && this.waiting && this.reacted) {
      ctx.save();
      ctx.fillStyle = flash ? '#ffffff' : '#b9a9e0';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('\u2026', sx, sy - hh - 11);
      ctx.restore();
    }

    // Barra de vida sobre la cabeza (solo si está herido).
    if (this.alive && this.hp < this.maxHp) {
      var bw = this.shared.hpBarWidth || 18;
      var bh = this.shared.hpBarHeight || 2;
      var pct = Math.max(0, Math.min(1, this.hp / this.maxHp));
      ctx.fillStyle = 'rgba(11, 10, 18, 0.85)';
      ctx.fillRect(sx - bw / 2 - 1, sy - hh - 6, bw + 2, bh + 2);
      ctx.fillStyle = pct > 0.4 ? '#ff8a3c' : '#ff4a5e';
      ctx.fillRect(sx - bw / 2, sy - hh - 5, Math.max(1, Math.round(bw * pct)), bh);
    }

    if (this.state === 'dying') {
      // Destello blanco en los primeros instantes de la muerte.
      if (dyingK < 0.35) {
        ctx.globalAlpha = 0.8 * (1 - dyingK / 0.35);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - hw - 2, sy - hh, hw * 2 + 4, hh * 2 + 2);
      }
      ctx.restore();
    }
  };

  DS.Enemy = Enemy;
})(typeof window !== 'undefined' ? window : globalThis);
