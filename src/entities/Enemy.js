/* Enemigo real (días 7, 10, 11 y 19). Usa la misma interfaz que el maniquí:
   { id, alive, x, y, getHurtbox(), takeDamage(dmg, info) } y además stun(ms).
   Estados: 'mark' (marca visible antes de aparecer) -> 'idle' (percibe, persigue o se coloca a
   distancia) -> 'telegraph' (aviso) -> 'active' (un golpe por swing, o un dardo si es a distancia)
   -> 'recovery' -> 'idle'; 'stunned' (parry); 'dying' -> 'dead'.
   Percepción (día 11): solo ve al jugador si está dentro de su `visionRange` y hay línea de visión
   libre (DS.Perception: muros y obstáculos de datos de la arena); a quemarropa lo oye. Necesita
   `reactionMs` con el jugador a la vista antes de responder (perseguir o atacar). Si lo pierde de
   vista, va a `lastSeen` (última posición conocida), busca alrededor y, si no lo encuentra, vuelve
   a su zona (centro de la arena). Nunca lee entradas del jugador: solo posiciones.
   Los enemigos a distancia (hostigador y controlador) guardan sus proyectiles en `shots`, que
   vuelan solos. Día 19: el emboscador corre a `sprintMul` hacia la última posición conocida
   mientras no ve al jugador; el controlador dispara una onda lenta que aplica `slow`; el demonio
   de apoyo no ataca al jugador y canaliza una cura sobre el aliado más herido (`refreshSupportIntent`
   lo llama la escena antes del coordinador; `wantsToken` es false si no hay a quién curar).
   Todos los valores salen de DS.ENEMY_CONFIG; una élite lleva los multiplicadores de
   DS.ENEMY_CONFIG.elites vía DS.LevelScaling. */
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
    // Variante élite (día 19): multiplicadores de DS.ENEMY_CONFIG.elites vía DS.LevelScaling.
    this.elite = !!options.elite;
    if (DS.LevelScaling) {
      var st = DS.LevelScaling.enemyStats(this.type, this.level, this.elite);
      this.level = st.level;
      this.cfg = DS.LevelScaling.applyToCfg(this.type, this.level, this.elite);
      this.xp = st.xp;       // XP base escalada que da al morir (RunScene la aplica con mejoras)
    } else {
      this.cfg = this.baseCfg;
      this.xp = undefined;
    }
    this.shared = sharedCfg();
    this.id = options.id || ('enemy-' + this.type + '-' + (Enemy._seq = (Enemy._seq || 0) + 1));
    var suffix = '';
    if (this.elite) {
      var ec = DS.ENEMY_CONFIG && DS.ENEMY_CONFIG.elites;
      suffix = (ec && ec.nameSuffix) || ' · ÉLITE';
    }
    this.name = (this.cfg.name || this.type) + suffix;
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
    // Día 19: apoyo y élites.
    this.supportTarget = null;   // aliado al que el demonio de apoyo quiere curar (o null)
    this.wantsToken = true;      // false = el apoyo no necesita turno (no hay aliado herido)
    this.healFlashMs = 0;        // destello verde de curado encima del cuerpo
    this.healsDone = 0;          // curas aplicadas por este demonio (pruebas y depuración)
    // Sprite (día 23): reloj de animación, dirección a la que mira y si se movió este paso.
    this.animMs = 0;
    this.moved = false;
    this.faceDir = 'down';
    this.moveDir = 'down';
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
  /** Paso fijo: lógica de siempre (`_updateCore`) y después el estado de animación del sprite. */
  Enemy.prototype.update = function (dt, arena, target, opts) {
    var px = this.x, py = this.y;
    this._updateCore(dt, arena, target, opts);
    var mdx = this.x - px, mdy = this.y - py;
    this.moved = (mdx * mdx + mdy * mdy) > 0.01;
    if (this.moved && DS.Sprites) {
      this.moveDir = DS.Sprites.dirFromVector(mdx, mdy, this.moveDir || 'down');
      this.faceDir = this.moveDir;
    }
    if ((this.state === 'telegraph' || this.state === 'active') && this.attackDir && DS.Sprites) {
      this.faceDir = DS.Sprites.dirFromVector(this.attackDir.x, this.attackDir.y, this.faceDir || 'down');
    }
    this.animMs += dt > 0 ? dt * 1000 : 0;
  };

  /** Animación, dirección y fotograma del sprite según el estado (día 23). */
  Enemy.prototype.getSpriteState = function () {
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
      case 'recovery':
        anim = 'idle'; frame = 0;
        break;
      case 'stunned':
        anim = 'stunned'; frame = 0;
        break;
      case 'dying':
        anim = 'dying'; frame = 0;
        break;
      case 'dead':
        anim = 'dying'; frame = 0;
        break;
      default:
        anim = this.moved ? 'run' : 'idle';
        frame = S ? S.frameIndex('enemy', anim, this.animMs) : 0;
    }
    return { anim: anim, dir: dir, frame: frame };
  };

  Enemy.prototype._updateCore = function (dt, arena, target, opts) {
    opts = opts || {};
    var dtMs = dt * 1000;
    // Día 27: se reutiliza el array (antes se creaba uno nuevo por enemigo y por fotograma).
    if (this.pendingHits.length) this.pendingHits.length = 0;
    if (this.blinkMsLeft > 0) this.blinkMsLeft = Math.max(0, this.blinkMsLeft - dtMs);
    if (this.healFlashMs > 0) this.healFlashMs = Math.max(0, this.healFlashMs - dtMs);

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
      // Demonio de apoyo (día 19): no ataca al jugador. Se posiciona a distancia y, si el
      // coordinador le da el turno y tiene un aliado herido a mano, canaliza la cura con aviso.
      if (cfg.support) {
        this.intent = 'engage';
        this.role = opts.role || 'ranged';
        if (targetAlive) {
          var sdxP = target.x - this.x, sdyP = target.y - this.y;
          var sdistP = Math.sqrt(sdxP * sdxP + sdyP * sdyP);
          var ssp = cfg.speed || 0;
          if (sdistP < (cfg.keepMin || 0) && sdistP > 0.001) {
            var sback = (cfg.retreatSpeed || ssp) * dtMs / 1000;
            this.x -= (sdxP / sdistP) * sback;
            this.y -= (sdyP / sdistP) * sback;
          } else if (sdistP > (cfg.attackTrigger || 0) && sdistP > 0.001) {
            var sstep = ssp * dtMs / 1000;
            this.x += (sdxP / sdistP) * sstep;
            this.y += (sdyP / sdistP) * sstep;
          }
        }
        var stT = this.supportTarget;
        if (!stT || !stT.alive || stT.hp >= stT.maxHp || stT.state === 'dying' || stT.state === 'dead' || stT.state === 'mark') {
          this.waiting = true;
          this.intent = 'wait';
          return;
        }
        if (this.attackCooldownLeft <= 0 && opts.canAttack !== false) {
          var hdx = stT.x - this.x, hdy = stT.y - this.y;
          var hd = Math.sqrt(hdx * hdx + hdy * hdy) || 1;
          this.attackDir = { x: hdx / hd, y: hdy / hd };
          this.state = 'telegraph';
          this.attackState = 'telegraph';
          this.intent = 'attack';
          this.attackT = 0;
          this.attackHitDone = false;
          this.waiting = false;
          return;
        }
        this.intent = 'wait';
        this.waiting = true;
        return;
      }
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
        if (cfg.support) this._applySupportHeal(); // el apoyo cura al terminar el aviso
        else if (cfg.ranged) this._fireShot(); // el dardo sale al terminar el aviso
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
          // Va hacia la última posición conocida (no hacia el jugador). Día 19: el emboscador
          // acecha y corre a `sprintMul` × su velocidad mientras no lo ve.
          this.intent = 'toLastSeen';
          var sneak = cfg.sprintMul > 0 ? cfg.sprintMul : 1;
          this.x += (dx / d) * step * sneak;
          this.y += (dy / d) * step * sneak;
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

  /**
   * Día 19: el demonio de apoyo elige a quién curar. La escena lo llama antes del coordinador
   * con la lista de enemigos. Elige al aliado vivo no jefe, no apoyo, no moribundo, con vida
   * por debajo del máximo y a `supportRange` px o menos, el de menor fracción de vida (empate:
   * el primero de la lista). Deja `supportTarget` y `wantsToken` (true solo si hay objetivo y
   * enfriamiento listo; así el apoyo no bloquea el turno cuando no hay nada que curar).
   * Devuelve el objetivo o null. No lee entradas: solo posiciones y vida.
   */
  Enemy.prototype.refreshSupportIntent = function (allies) {
    if (!this.cfg.support) { this.supportTarget = null; this.wantsToken = true; return null; }
    var range = this.cfg.supportRange || 0;
    var best = null, bestFrac = 1;
    var list = allies || [];
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (!o || o === this || !o.alive || o.isBoss || !o.cfg || o.cfg.support) continue;
      if (o.state === 'mark' || o.state === 'dying' || o.state === 'dead') continue;
      if (!(o.hp < o.maxHp) || !(o.maxHp > 0)) continue;
      var dx = o.x - this.x, dy = o.y - this.y;
      if (Math.sqrt(dx * dx + dy * dy) > range) continue;
      var frac = o.hp / o.maxHp;
      if (frac < bestFrac) { bestFrac = frac; best = o; }
    }
    this.supportTarget = best;
    this.wantsToken = !!best && (this.attackCooldownLeft || 0) <= 0 && this.state === 'idle' && this.alive;
    return best;
  };

  /** Aplica la cura del apoyo al objetivo fijado (al terminar el aviso). Devuelve true si curó. */
  Enemy.prototype._applySupportHeal = function () {
    var cfg = this.cfg;
    var t = this.supportTarget;
    var amount = cfg.healAmount || 0;
    if (!(amount > 0) || !t || !t.alive || t.state === 'dying' || t.state === 'dead' || t.state === 'mark') return false;
    if (!(t.hp < t.maxHp)) return false;
    var dx = t.x - this.x, dy = t.y - this.y;
    if (Math.sqrt(dx * dx + dy * dy) > (cfg.supportRange || 0) * 1.25) return false;
    var before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    if (t.hp <= before) return false;
    t.healFlashMs = 320;
    this.healsDone = (this.healsDone || 0) + 1;
    return true;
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
      var touches = false;
      if (targetAlive && typeof target.getHitbox === 'function') {
        var box = target.getHitbox();
        if (s.x + radius >= box.x && s.x - radius <= box.x + box.w &&
            s.y + radius >= box.y && s.y - radius <= box.y + box.h) touches = true;
      }
      if (touches) {
        var hit = {
          id: s.id,
          damage: cfg.damage,
          dirX: s.dirX,
          dirY: s.dirY,
          knockback: cfg.knockback || 0,
          hitstop: cfg.hitstop || 0,
          source: this
        };
        // Día 19: la onda del controlador lleva un efecto temporal (`slow`) que CombatSystem
        // aplica solo si el golpe entra limpio (esquiva, parry y guardia lo evitan).
        if (cfg.effect && cfg.effect.type === 'slow') {
          hit.slow = { mul: cfg.effect.moveMul, ms: cfg.effect.ms };
        }
        this.pendingHits.push(hit);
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
    var PAL = function (n, fb) { return (DS.Palette && DS.Palette.has(n)) ? DS.Palette.hex(n) : fb; };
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

    // Sombra (día 35: el perfil de calidad media no la dibuja).
    if (!DS.Quality || DS.Quality.get().shadows !== false) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(sx - hw, sy + hh - 1, hw * 2, 2);
    }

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
      // Carril tenue (fondo de la línea de tiro). Los arquetipos nuevos traen su color en datos.
      var lineCol = cfg.lineColor || 'rgba(63, 184, 255, 0.28)';
      var chargeCol = cfg.chargeColor || (cfg.eye || '#8ff0ff');
      ctx.fillStyle = telegraph ? lineCol : 'rgba(191, 233, 255, 0.75)';
      if (ly0 === ly1) ctx.fillRect(Math.min(lx0, lx1), ly0 - 1, Math.abs(lx1 - lx0), 2);
      else ctx.fillRect(lx0 - 1, Math.min(ly0, ly1), 2, Math.abs(ly1 - ly0));
      // Carga: se llena del enemigo hacia el final del recorrido.
      if (telegraph) {
        ctx.fillStyle = chargeCol;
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
          ctx.fillStyle = PAL('vfx.warning', '#ff5a6e');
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
      ctx.strokeStyle = telegraph ? PAL('vfx.telegraph', 'rgba(209, 52, 74, 0.4)') : PAL('vfx.warning', '#ff5a6e');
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
          ctx.fillStyle = PAL('vfx.warning', '#ff5a6e');
          ctx.fillRect(sx - 1, sy - hh - 12, 2, 5);
          ctx.fillRect(sx - 1, sy - hh - 5, 2, 2);
        }
      }
      ctx.restore();
    }

    // Día 19: aura dorada de la variante élite (marco y esquinas; el nombre lo lleva `name`).
    if (this.elite) {
      var aur = (DS.ENEMY_CONFIG.elites && DS.ENEMY_CONFIG.elites.aura) || '#ffd75a';
      ctx.save();
      ctx.strokeStyle = aur;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - hw - 2.5, sy - hh + 0.5, hw * 2 + 5, hh * 2 + 3);
      ctx.fillStyle = aur;
      ctx.fillRect(sx - hw - 4, sy - hh - 1, 2, 2);
      ctx.fillRect(sx + hw + 2, sy - hh - 1, 2, 2);
      ctx.fillRect(sx - hw - 4, sy + hh + 1, 2, 2);
      ctx.fillRect(sx + hw + 2, sy + hh + 1, 2, 2);
      ctx.restore();
    }

    // Día 19: haz de cura del demonio de apoyo (aviso y efecto) hacia su aliado, y «+» al curar.
    if (cfg.support && (telegraph || active) && this.supportTarget) {
      var stT = this.supportTarget;
      var htx = Math.round(stT.x) - origin.x;
      var hty = Math.round(stT.y) - origin.y;
      var hk = telegraph ? this.getTelegraphProgress() : 1;
      ctx.save();
      var steps = Math.max(1, Math.ceil(Math.max(Math.abs(htx - sx), Math.abs(hty - sy)) / 4));
      var upto = Math.max(1, Math.round(steps * hk));
      ctx.fillStyle = telegraph ? 'rgba(125, 240, 170, 0.45)' : 'rgba(155, 227, 106, 0.85)';
      for (var hb = 0; hb <= upto; hb++) {
        var hbx = sx + (htx - sx) * (hb / steps);
        var hby = sy + (hty - sy) * (hb / steps);
        ctx.fillRect(Math.round(hbx) - 1, Math.round(hby) - 1, 2, 2);
      }
      // Destino del haz: «+» verde sobre el aliado.
      ctx.fillStyle = '#9be36a';
      ctx.fillRect(htx - 1, hty - 5, 2, 6);
      ctx.fillRect(htx - 3, hty - 3, 6, 2);
      ctx.restore();
    }
    if (this.healFlashMs > 0) {
      ctx.save();
      ctx.fillStyle = '#9be36a';
      ctx.fillRect(sx - 1, sy - hh - 16, 2, 6);
      ctx.fillRect(sx - 3, sy - hh - 14, 6, 2);
      ctx.restore();
    }

    // Cuerpo: los tres arquetipos de siempre usan el dibujo genérico; los nuevos (día 19) tienen
    // su propia silueta y colores de datos (sin arte externo).
    var d = this.attackDir;
    if (DS.Sprites && DS.Sprites.has('enemy', this.type)) {
      // Día 23/31: spritesheet original de todos los arquetipos (DS.Sprites); la élite añade corona dorada.
      var ss = this.getSpriteState();
      DS.Sprites.draw(ctx, 'enemy', this.type, ss.anim, ss.dir, ss.frame, sx, sy + hh, { flash: flash, elite: !!this.elite });
    } else if (cfg.shape === 'ambusher') {
      // Emboscador: encapuchado y agazapado, una sola franja de ojo y dos hojas cortas.
      ctx.fillStyle = flash ? '#ffffff' : cfg.body;
      ctx.fillRect(sx - hw - 1, sy - hh + 5, hw * 2 + 2, hh * 2 - 6);
      ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
      ctx.fillRect(sx - hw + 1, sy - hh + 1, hw * 2 - 2, 5);
      ctx.fillRect(sx - 3, sy - hh, 6, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      ctx.fillRect(sx - hw - 2, sy + 2, 3, 2);
      ctx.fillRect(sx + hw - 1, sy + 2, 3, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
      ctx.fillRect(sx - 2, sy - hh + 3, 4, 1);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      if (Math.abs(d.x) >= Math.abs(d.y)) ctx.fillRect(sx + (d.x > 0 ? hw : -hw - 4), sy - 1, 4, 2);
      else ctx.fillRect(sx - 1, sy + (d.y > 0 ? hh - 1 : -hh - 2), 2, 3);
    } else if (cfg.shape === 'controller') {
      // Controlador: túnica alta y bastón con orbe violeta al lado.
      ctx.fillStyle = flash ? '#ffffff' : cfg.body;
      ctx.fillRect(sx - hw + 1, sy - hh + 2, hw * 2 - 2, hh * 2 - 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
      ctx.fillRect(sx - hw, sy + 1, hw * 2, hh - 2);
      ctx.fillRect(sx - 3, sy - hh, 6, 3);
      ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
      ctx.fillRect(sx - 3, sy - hh + 5, 2, 2);
      ctx.fillRect(sx + 1, sy - hh + 5, 2, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      ctx.fillRect(sx + hw + 1, sy - hh - 3, 2, hh * 2 + 5);
      ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
      ctx.fillRect(sx + hw, sy - hh - 6, 4, 4);
      ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
      ctx.fillRect(sx + hw + 3, sy - 2, 2, 3);
    } else if (cfg.shape === 'support') {
      // Apoyo: túnica flotante clara con halo y talismán; sin patas visibles.
      ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
      ctx.fillRect(sx - hw + 1, sy - hh + 2, hw * 2 - 2, 4);
      ctx.fillStyle = flash ? '#ffffff' : cfg.body;
      ctx.fillRect(sx - hw, sy - hh + 6, hw * 2, hh * 2 - 8);
      ctx.fillRect(sx - hw - 1, sy + hh - 4, hw * 2 + 2, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
      ctx.fillRect(sx - 4, sy - hh + 3, 8, 1);
      ctx.fillRect(sx - 2, sy - hh + 6, 4, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      ctx.fillRect(sx - 1, sy - 3, 2, 6);
    } else {
      // Reserva sin DS.Sprites: cuerpo de rectángulos (acechador, bruto y hostigador).
      ctx.fillStyle = flash ? '#ffffff' : cfg.body;
      ctx.fillRect(sx - hw, sy - hh + 3, hw * 2, hh * 2 - 3);
      ctx.fillStyle = flash ? '#ffffff' : cfg.body2;
      ctx.fillRect(sx - hw + 2, sy - hh + 3, hw * 2 - 4, 3);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      ctx.fillRect(sx - hw + 1, sy - hh, 2, 4);
      ctx.fillRect(sx + hw - 3, sy - hh, 2, 4);
      ctx.fillStyle = flash ? '#ffffff' : cfg.eye;
      ctx.fillRect(sx - 3, sy - hh + 6, 2, 2);
      ctx.fillRect(sx + 1, sy - hh + 6, 2, 2);
      ctx.fillStyle = flash ? '#ffffff' : cfg.horn;
      if (Math.abs(d.x) >= Math.abs(d.y)) ctx.fillRect(sx + (d.x > 0 ? hw : -hw - 3), sy - 2, 3, 4);
      else ctx.fillRect(sx - 2, sy + (d.y > 0 ? hh : -hh - 3), 4, 3);
    }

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
        if (cfg.shape === 'controller') {
          // Onda ralentizante: orbe violeta con halo (legible y distinto del dardo).
          ctx.fillStyle = 'rgba(176, 108, 255, 0.4)';
          ctx.fillRect(sxp - 5, syp - 5, 10, 10);
          ctx.fillStyle = cfg.eye || '#d9a0ff';
          ctx.fillRect(sxp - 3, syp - 3, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sxp - 1, syp - 1, 2, 2);
        } else {
          ctx.fillStyle = 'rgba(255, 90, 62, 0.5)';
          ctx.fillRect(sxp - sh.dirX * 3 - 2, syp - sh.dirY * 3 - 2, 5, 5);
          ctx.fillStyle = '#ffe9a8';
          ctx.fillRect(sxp - 2, syp - 2, 4, 4);
          ctx.fillStyle = '#ff8a3c';
          ctx.fillRect(sxp - 1, syp - 1, 2, 2);
        }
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
