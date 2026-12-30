/* Maniquí de entrenamiento: objetivo de pruebas con vida, parpadeo al recibir daño,
   retroceso leve y renacimiento tras morir. Usa la misma interfaz que usarán los enemigos
   reales: { id, alive, x, y, getHurtbox(), takeDamage(dmg, info) }.
   Día 6: ataque de prueba con telegraph claro (aviso visual), un golpe por swing, y
   aturdimiento (lo provoca el parry del jugador). Es solo banco de pruebas, no un enemigo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function attackCfg() {
    return ((DS.COMBAT_CONFIG && DS.COMBAT_CONFIG.dummy) || {}).attack || null;
  }

  function TrainingDummy(options) {
    options = options || {};
    var cfg = (DS.COMBAT_CONFIG && DS.COMBAT_CONFIG.dummy) || {};
    this.id = options.id || cfg.id || 'dummy';
    this.halfW = options.halfW !== undefined ? options.halfW : (cfg.halfW || 9);
    this.halfH = options.halfH !== undefined ? options.halfH : (cfg.halfH || 11);
    this.maxHp = options.maxHp !== undefined ? options.maxHp : (cfg.maxHp || 40);
    this.blinkMs = cfg.blinkMs || 110;
    this.respawnMs = cfg.respawnMs || 1500;
    this.friction = cfg.friction || 600;
    this.homeX = cfg.x !== undefined ? cfg.x : 448;
    this.homeY = cfg.y !== undefined ? cfg.y : 216;
    this.deaths = 0;
    this.stunCount = 0;
    this.pendingHits = [];
    this.respawn();
  }

  TrainingDummy.prototype.respawn = function () {
    var ac = attackCfg();
    this.x = this.homeX;
    this.y = this.homeY;
    this.hp = this.maxHp;
    this.alive = true;
    this.knockVx = 0;
    this.knockVy = 0;
    this.blinkMsLeft = 0;
    this.respawnMsLeft = 0;
    // Ataque de prueba: en reposo y con un margen inicial antes de poder avisar.
    this.attackState = 'idle';   // 'idle' | 'telegraph' | 'active' | 'recovery'
    this.attackT = 0;
    this.attackDir = { x: -1, y: 0 };
    this.attackHitDone = false;
    this.attackCooldownLeft = ac ? (ac.firstDelayMs || 0) : 0;
    this.stunMsLeft = 0;
    this.pendingHits = [];
  };

  TrainingDummy.prototype.reset = function () {
    this.deaths = 0;
    this.stunCount = 0;
    this.respawn();
  };

  TrainingDummy.prototype.getHurtbox = function () {
    return { x: this.x - this.halfW, y: this.y - this.halfH, w: this.halfW * 2, h: this.halfH * 2 };
  };

  /**
   * Recibe daño. info: { attackId, dirX, dirY, knockback (px/s), hitstop }.
   * Devuelve el daño realmente aplicado (0 si ya estaba muerto).
   */
  TrainingDummy.prototype.takeDamage = function (amount, info) {
    if (!this.alive) return 0;
    amount = amount > 0 ? amount : 0;
    info = info || {};
    var before = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    var dealt = before - this.hp;
    this.blinkMsLeft = this.blinkMs;
    var kb = info.knockback || 0;
    this.knockVx += (info.dirX || 0) * kb;
    this.knockVy += (info.dirY || 0) * kb;
    if (this.hp <= 0) {
      this.alive = false;
      this.respawnMsLeft = this.respawnMs;
      this.knockVx = 0;
      this.knockVy = 0;
      this.attackState = 'idle';
      this.attackT = 0;
      this.stunMsLeft = 0;
      this.pendingHits = [];
      this.deaths++;
    }
    return dealt;
  };

  /** Aturde al maniquí (parry): cancela su aviso/ataque y suma uno al contador de aturdimientos. */
  TrainingDummy.prototype.stun = function (ms) {
    if (!this.alive) return false;
    ms = ms > 0 ? ms : 0;
    var ac = attackCfg();
    this.stunMsLeft = Math.max(this.stunMsLeft, ms);
    this.stunCount++;
    this.attackState = 'idle';
    this.attackT = 0;
    this.attackHitDone = false;
    this.attackCooldownLeft = Math.max(this.attackCooldownLeft, ac ? (ac.cooldownMs || 0) : 0);
    this.pendingHits = [];
    return true;
  };

  TrainingDummy.prototype.isStunned = function () { return this.alive && this.stunMsLeft > 0; };
  TrainingDummy.prototype.getAttackState = function () { return this.attackState; };

  TrainingDummy.prototype.update = function (dt, arena, target) {
    var dtMs = dt * 1000;
    this.pendingHits = [];
    if (this.blinkMsLeft > 0) this.blinkMsLeft = Math.max(0, this.blinkMsLeft - dtMs);

    if (!this.alive) {
      this.respawnMsLeft -= dtMs;
      if (this.respawnMsLeft <= 0) this.respawn();
      return;
    }

    // Retroceso con fricción, limitado por los muros de la arena.
    var speed = Math.sqrt(this.knockVx * this.knockVx + this.knockVy * this.knockVy);
    if (speed > 0) {
      var nx = this.x + this.knockVx * dt;
      var ny = this.y + this.knockVy * dt;
      if (arena) {
        var wall = arena.wall || 0;
        var minX = wall + this.halfW;
        var maxX = arena.width - wall - this.halfW;
        var minY = wall + this.halfH;
        var maxY = arena.height - wall - this.halfH;
        nx = Math.max(minX, Math.min(maxX, nx));
        ny = Math.max(minY, Math.min(maxY, ny));
      }
      this.x = nx;
      this.y = ny;
      var drop = this.friction * dt;
      if (drop >= speed) {
        this.knockVx = 0;
        this.knockVy = 0;
      } else {
        var k = (speed - drop) / speed;
        this.knockVx *= k;
        this.knockVy *= k;
      }
    }

    this._updateAttack(dtMs, target);
  };

  /** Ataque de prueba: aviso (telegraph) -> fase activa (un golpe) -> recuperación -> espera. */
  TrainingDummy.prototype._updateAttack = function (dtMs, target) {
    var ac = attackCfg();
    if (!ac || ac.enabled === false) return;

    if (this.attackCooldownLeft > 0) this.attackCooldownLeft = Math.max(0, this.attackCooldownLeft - dtMs);
    if (this.stunMsLeft > 0) {
      this.stunMsLeft = Math.max(0, this.stunMsLeft - dtMs);
      return;
    }

    if (this.attackState === 'idle') {
      if (this.attackCooldownLeft > 0 || !target || target.alive === false) return;
      var dx = target.x - this.x;
      var dy = target.y - this.y;
      if (Math.sqrt(dx * dx + dy * dy) > (ac.triggerRange || 0)) return;
      if (Math.abs(dx) >= Math.abs(dy)) this.attackDir = { x: dx >= 0 ? 1 : -1, y: 0 };
      else this.attackDir = { x: 0, y: dy >= 0 ? 1 : -1 };
      this.attackState = 'telegraph';
      this.attackT = 0;
      this.attackHitDone = false;
      return;
    }

    if (this.attackState === 'telegraph') {
      this.attackT += dtMs;
      if (this.attackT >= ac.telegraphMs) {
        this.attackState = 'active';
        this.attackT = Math.max(0, this.attackT - ac.telegraphMs);
        this.attackHitDone = false;
      }
      return;
    }

    if (this.attackState === 'active') {
      this.attackT += dtMs;
      if (!this.attackHitDone && target && target.alive !== false && typeof target.getHitbox === 'function') {
        var box = DS.CombatSystem.computeHitbox(this.x, this.y, this.attackDir, { reach: ac.reach, width: ac.width });
        if (DS.CombatSystem.rectsOverlap(box, target.getHitbox())) {
          this.attackHitDone = true;
          this.pendingHits.push({
            id: ac.id || 'dummySwing',
            damage: ac.damage,
            dirX: this.attackDir.x,
            dirY: this.attackDir.y,
            knockback: ac.knockback || 0,
            hitstop: ac.hitstop || 0,
            source: this
          });
        }
      }
      if (this.attackT >= ac.activeMs) {
        this.attackState = 'recovery';
        this.attackT = 0;
      }
      return;
    }

    if (this.attackState === 'recovery') {
      this.attackT += dtMs;
      if (this.attackT >= ac.recoveryMs) {
        this.attackState = 'idle';
        this.attackT = 0;
        this.attackCooldownLeft = ac.cooldownMs || 0;
      }
    }
  };

  /** Progreso del aviso de ataque (0..1) para dibujarlo; 0 si no está avisando. */
  TrainingDummy.prototype.getTelegraphProgress = function () {
    var ac = attackCfg();
    if (!ac || this.attackState !== 'telegraph' || !(ac.telegraphMs > 0)) return 0;
    return Math.max(0, Math.min(1, this.attackT / ac.telegraphMs));
  };

  /** Dibujo provisional original (saco de paja sobre un poste con una diana). */
  TrainingDummy.prototype.draw = function (ctx, origin) {
    var sx = Math.round(this.x) - origin.x;
    var sy = Math.round(this.y) - origin.y;
    var hw = this.halfW;
    var hh = this.halfH;

    // Sombra (día 35: el perfil de calidad media no la dibuja).
    if (!DS.Quality || DS.Quality.get().shadows !== false) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(sx - hw, sy + hh - 1, hw * 2, 2);
    }

    // Mientras está muerto solo queda la sombra (renace al cabo de respawnMs).
    if (!this.alive) return;

    var flash = this.blinkMsLeft > 0;
    var ac = attackCfg();
    var telegraph = this.attackState === 'telegraph' && ac;
    var active = this.attackState === 'active' && ac;

    // Aviso del ataque de prueba: arco tenue que se llena y línea hacia donde golpeará.
    if (telegraph) {
      var dir = this.attackDir;
      var ang = dir.x > 0 ? 0 : (dir.x < 0 ? Math.PI : (dir.y > 0 ? Math.PI / 2 : -Math.PI / 2));
      var prog = this.getTelegraphProgress();
      ctx.save();
      ctx.strokeStyle = 'rgba(209, 52, 74, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, ac.reach - 2, ang - 0.55, ang + 0.55);
      ctx.stroke();
      ctx.strokeStyle = '#ffb454';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, ac.reach - 2, ang - 0.55, ang - 0.55 + 1.1 * prog);
      ctx.stroke();
      // Signo de aviso sobre la cabeza (parpadea con el progreso).
      if (Math.floor(this.attackT / 90) % 2 === 0) {
        ctx.fillStyle = '#ff5a6e';
        ctx.fillRect(sx - 1, sy - hh - 12, 2, 5);
        ctx.fillRect(sx - 1, sy - hh - 5, 2, 2);
      }
      ctx.restore();
    } else if (active) {
      var adir = this.attackDir;
      var aang = adir.x > 0 ? 0 : (adir.x < 0 ? Math.PI : (adir.y > 0 ? Math.PI / 2 : -Math.PI / 2));
      ctx.save();
      ctx.strokeStyle = '#ff5a6e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, ac.reach - 2, aang - 0.55, aang + 0.55);
      ctx.stroke();
      ctx.restore();
    }

    // Día 31: sprite animado del maniquí (misma tubería que jugador y enemigos).
    if (DS.Sprites && DS.Sprites.has('dummy', 'dummy')) {
      var danim = telegraph ? 'windup' : (active ? 'strike' : (this.stunMsLeft > 0 ? 'stunned' : 'idle'));
      var ddir = (telegraph || active) ? DS.Sprites.dirFromVector(this.attackDir.x, this.attackDir.y, 'down') : 'down';
      var dframe = (telegraph || active) ? (Math.floor(this.attackT / 90) % 2) : DS.Sprites.frameIndex('dummy', danim, this.attackT || 0);
      DS.Sprites.draw(ctx, 'dummy', 'dummy', danim, ddir, dframe, sx, sy + hh, { flash: flash });
    } else {
      // Reserva sin DS.Sprites: poste, saco de paja, cuerdas, cabeza y diana de rectángulos.
      ctx.fillStyle = flash ? '#ffffff' : '#6b4a2e';
      ctx.fillRect(sx - 2, sy - 2, 4, hh + 2);
      ctx.fillStyle = flash ? '#ffffff' : '#c9a25c';
      ctx.fillRect(sx - hw, sy - 6, hw * 2, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#3a2a1c';
      ctx.fillRect(sx - hw, sy - 3, hw * 2, 1);
      ctx.fillRect(sx - hw, sy + 1, hw * 2, 1);
      ctx.fillStyle = flash ? '#ffffff' : '#d8c08a';
      ctx.fillRect(sx - 5, sy - hh, 10, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#b3384a';
      ctx.fillRect(sx - 1, sy - 4, 2, 5);
    }

    // Marca de aturdimiento: estrellas amarillas girando sobre la cabeza.
    if (this.stunMsLeft > 0) {
      var spin = this.stunMsLeft / 110;
      ctx.fillStyle = '#ffd75a';
      for (var i = 0; i < 3; i++) {
        var a = spin + i * (Math.PI * 2 / 3);
        ctx.fillRect(sx + Math.round(Math.cos(a) * 6) - 1, sy - hh - 5 + Math.round(Math.sin(a) * 2), 2, 2);
      }
    }
  };

  DS.TrainingDummy = TrainingDummy;
})(typeof window !== 'undefined' ? window : globalThis);
