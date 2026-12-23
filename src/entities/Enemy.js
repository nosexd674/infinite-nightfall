/* Primer enemigo real (día 7). Usa la misma interfaz que el maniquí:
   { id, alive, x, y, getHurtbox(), takeDamage(dmg, info) } y además stun(ms).
   Estados: 'mark' (marca visible antes de aparecer) -> 'idle' (persigue) -> 'telegraph' (aviso)
   -> 'active' (un golpe por swing) -> 'recovery' -> 'idle'; 'stunned' (parry); 'dying' -> 'dead'.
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
    this.cfg = typeCfg(this.type);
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
    this.hitSeq = 0;             // contador propio de golpes encajados (para tests)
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
      if (!targetAlive) return;
      var dx = target.x - this.x;
      var dy = target.y - this.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var trig = cfg.attackTrigger || 0;

      if (this.attackCooldownLeft <= 0 && opts.canAttack !== false && dist <= trig) {
        // Empieza el aviso: fija la dirección cardinal hacia el jugador.
        if (Math.abs(dx) >= Math.abs(dy)) this.attackDir = { x: dx >= 0 ? 1 : -1, y: 0 };
        else this.attackDir = { x: 0, y: dy >= 0 ? 1 : -1 };
        this.state = 'telegraph';
        this.attackState = 'telegraph';
        this.attackT = 0;
        this.attackHitDone = false;
        return;
      }

      // Persigue hasta quedar a distancia de golpe (no se pega al jugador).
      if (dist > trig * 0.8) {
        var sp = cfg.speed || 0;
        var step = sp * dtMs / 1000;
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
      return;
    }

    if (this.state === 'telegraph') {
      this.attackState = 'telegraph';
      this.attackT += dtMs;
      if (this.attackT >= cfg.telegraphMs) {
        this.state = 'active';
        this.attackState = 'active';
        this.attackT = Math.max(0, this.attackT - cfg.telegraphMs);
        this.attackHitDone = false;
      }
      return;
    }

    if (this.state === 'active') {
      this.attackState = 'active';
      this.attackT += dtMs;
      if (!this.attackHitDone && targetAlive && typeof target.getHitbox === 'function') {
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
      this.attackT += dtMs;
      if (this.attackT >= cfg.recoveryMs) {
        this.state = 'idle';
        this.attackState = 'idle';
        this.attackT = 0;
        this.attackCooldownLeft = cfg.cooldownMs || 0;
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

    // Aviso del ataque: arco tenue que se llena y línea cardinal hacia el golpe.
    if (telegraph || active) {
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
