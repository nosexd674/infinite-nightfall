/* Efectos visuales del slice (día 7): estela de la katana, onda de agua (3.er golpe ligero),
   estallido de fuego (ataque pesado), partículas de impacto y de muerte. Todo con pools fijos:
   no se crean objetos por frame. Datos en DS.COMBAT_CONFIG.effects. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function pal(name, fallback) {
    return (DS.Palette && DS.Palette.has(name)) ? DS.Palette.hex(name) : fallback;
  }

  /* Calidad visual (día 35): perfil activo ('high' | 'medium'). Solo cambia el dibujo y
     cuántos efectos se crean; nunca la lógica (daño, tiempos, colisiones). */
  function qualityDefs() {
    return (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.profiles) || {
      high: { shadows: true, particles: 1, trail: true, waves: true, flash: true }
    };
  }
  function qualityDefault() {
    return (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.defaultId) || 'high';
  }
  var qualityId = qualityDefault();
  var Quality = {
    get id() { return qualityId; },
    set: function (id) {
      var defs = qualityDefs();
      qualityId = (typeof id === 'string' && Object.prototype.hasOwnProperty.call(defs, id)) ? id : qualityDefault();
      return qualityId;
    },
    get: function () {
      var defs = qualityDefs();
      return defs[qualityId] || defs[qualityDefault()] || defs.high;
    },
    reset: function () { qualityId = qualityDefault(); return qualityId; }
  };
  DS.Quality = Quality;

  function scaledCount(n, q) {
    var m = (q && typeof q.particles === 'number') ? q.particles : 1;
    if (m <= 0) return 0;
    return Math.max(1, Math.round(n * m));
  }

  function Effects(config) {
    var cfg = config || (DS.COMBAT_CONFIG && DS.COMBAT_CONFIG.effects) || {};
    this.cfg = cfg;
    var pc = cfg.particles || {};
    var tc = cfg.trail || {};

    this.particles = [];
    var poolSize = pc.poolSize || 96;
    for (var i = 0; i < poolSize; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, ageMs: 0, lifeMs: 0, size: 2, color: '#fff' });
    }
    // Ondas: estela de agua o estallido de fuego (pool de 8).
    this.waves = [];
    for (var w = 0; w < 8; w++) {
      this.waves.push({ active: false, kind: 'water', x: 0, y: 0, angle: 0, reach: 0, ageMs: 0, lifeMs: 0 });
    }
    this.trail = [];
    var maxTrail = tc.max || 10;
    for (var t = 0; t < maxTrail; t++) {
      this.trail.push({ active: false, x: 0, y: 0, angle: 0, reach: 0, arc: 0, heavy: false, ageMs: 0, lifeMs: 0 });
    }
    this._trailNext = 0;
    this._seed = 1234567;
  }

  Effects.prototype.reset = function () {
    var i;
    for (i = 0; i < this.particles.length; i++) this.particles[i].active = false;
    for (i = 0; i < this.waves.length; i++) this.waves[i].active = false;
    for (i = 0; i < this.trail.length; i++) this.trail[i].active = false;
    this._trailNext = 0;
    this._seed = 1234567;
  };

  /** Generador pseudoaleatorio determinista (0..1) para que las pruebas sean reproducibles. */
  Effects.prototype._rand = function () {
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  };

  Effects.prototype._particle = function (x, y, vx, vy, lifeMs, size, color) {
    var slot = null;
    for (var i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].active) { slot = this.particles[i]; break; }
    }
    if (!slot) {
      // Pool lleno: se recicla la más vieja.
      slot = this.particles[0];
      for (var j = 1; j < this.particles.length; j++) {
        if (this.particles[j].ageMs > slot.ageMs) slot = this.particles[j];
      }
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.ageMs = 0;
    slot.lifeMs = lifeMs;
    slot.size = size;
    slot.color = color;
    return slot;
  };

  /** Chispas al impactar un golpe (salen hacia atrás y a los lados). */
  Effects.prototype.spawnHit = function (x, y, dirX, dirY, heavy) {
    var pc = this.cfg.particles || {};
    var q = Quality.get();
    var count = scaledCount(heavy ? (pc.hitCountHeavy || pc.hitCount || 5) : (pc.hitCount || 5), q);
    var life = pc.lifeMs || 380;
    var vMin = pc.speedMin || 35;
    var vMax = pc.speedMax || 120;
    var colors = heavy
      ? [pal('vfx.fireHi', '#ffe9a8'), pal('vfx.fireLo', '#ff5a3c'), pal('vfx.warningAmber', '#ffd27a')]
      : [pal('vfx.waterHi', '#e8fbff'), pal('vfx.trailLight', '#bfe9ff'), pal('vfx.spark', '#ffffff')];
    for (var i = 0; i < count; i++) {
      var a = this._rand() * Math.PI * 2;
      var sp = vMin + this._rand() * (vMax - vMin);
      // Sesgo hacia detrás del golpe.
      var vx = Math.cos(a) * sp - (dirX || 0) * sp * 0.6;
      var vy = Math.sin(a) * sp - (dirY || 0) * sp * 0.6;
      this._particle(x, y, vx, vy, life * (0.6 + this._rand() * 0.4), pc.size || 2, colors[i % colors.length]);
    }
  };

  /** Partículas y destello al derrotar a un enemigo. */
  Effects.prototype.spawnDeath = function (x, y, palette) {
    var pc = this.cfg.particles || {};
    var cols = (palette && palette.length) ? palette
      : [pal('vfx.warningAmber', '#ffb454'), pal('vfx.deathRed', '#ff5a3e'), pal('vfx.deathPurple', '#8e2a5a'), pal('vfx.deathDark', '#3a1c3a')];
    var q = Quality.get();
    var count = scaledCount(pc.deathCount || 16, q);
    var life = pc.lifeMs || 380;
    var vMin = (pc.speedMin || 35) * 0.8;
    var vMax = (pc.speedMax || 120) * 1.25;
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + this._rand() * 0.5;
      var sp = vMin + this._rand() * (vMax - vMin);
      this._particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, life * (0.7 + this._rand() * 0.5), (pc.size || 2) + (i % 2), cols[i % cols.length]);
    }
    // Día 23: anillo de muerte que se abre alrededor del cuerpo que cae (perfil medio: no).
    if (q.waves !== false) this._wave('death', x, y, 0, 0);
  };

  Effects.prototype._wave = function (kind, x, y, angle, reach) {
    var slot = null;
    for (var i = 0; i < this.waves.length; i++) {
      if (!this.waves[i].active) { slot = this.waves[i]; break; }
    }
    if (!slot) {
      slot = this.waves[0];
      for (var j = 1; j < this.waves.length; j++) {
        if (this.waves[j].ageMs > slot.ageMs) slot = this.waves[j];
      }
    }
    var wc = (kind === 'water' ? this.cfg.waterWave
      : (kind === 'fire' ? this.cfg.fireBurst
        : (kind === 'parry' ? this.cfg.parry : this.cfg.deathWave))) || {};
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.angle = angle || 0;
    slot.reach = reach || 0;
    slot.ageMs = 0;
    slot.lifeMs = wc.lifeMs || 320;
    return slot;
  };

  /** Destello del parry (día 23): anillo claro y chispas blancas/cian delante del jugador. */
  Effects.prototype.spawnParry = function (x, y) {
    var q = Quality.get();
    if (q.waves === false) return null;
    var pc = this.cfg.particles || {};
    var pcfg = this.cfg.parry || {};
    var life = pcfg.lifeMs || 280;
    var colors = [pal('vfx.spark', '#ffffff'), pal('vfx.parry', '#8ff0ff'), pal('vfx.trailLight', '#bfe9ff')];
    var count = scaledCount(pcfg.sparks || 8, q);
    var slot = this._wave('parry', x, y, 0, 0);
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + this._rand() * 0.4;
      var sp = (pc.speedMin || 35) * 1.1 + this._rand() * (pc.speedMax || 120) * 0.9;
      this._particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, life * (0.7 + this._rand() * 0.4), (pc.size || 2) + (i % 2), colors[i % colors.length]);
    }
    return slot;
  };

  /** Onda de agua en arco (Respiración de Agua) delante del jugador. */
  Effects.prototype.spawnWaterWave = function (x, y, angle, reach) {
    if (Quality.get().waves === false) return null;
    return this._wave('water', x, y, angle, reach || 0);
  };

  /** Estallido de fuego en círculo (ataque pesado) con chispas naranjas. */
  Effects.prototype.spawnFireBurst = function (x, y, angle, reach) {
    var q = Quality.get();
    if (q.waves === false) return null;
    var fc = this.cfg.fireBurst || {};
    var slot = this._wave('fire', x, y, angle, reach || 0);
    var embers = scaledCount(fc.embers || 8, q);
    var pc = this.cfg.particles || {};
    for (var i = 0; i < embers; i++) {
      var a = this._rand() * Math.PI * 2;
      var sp = (pc.speedMin || 35) * 0.8 + this._rand() * (pc.speedMax || 120) * 0.8;
      this._particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, (fc.lifeMs || 300) * (0.7 + this._rand() * 0.6), pc.size || 2, (fc.colors || ['#ffe9a8', '#ff5a3c'])[i % 2]);
    }
    return slot;
  };

  /** Añade un punto a la estela de la katana (se guardan los últimos `trail.max`). */
  Effects.prototype.addTrail = function (x, y, angle, reach, arcDeg, heavy) {
    if (Quality.get().trail === false) return null;
    var tc = this.cfg.trail || {};
    var slot = this.trail[this._trailNext % this.trail.length];
    this._trailNext++;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.angle = angle;
    slot.reach = reach;
    slot.arc = (arcDeg || 100) * Math.PI / 180;
    slot.heavy = !!heavy;
    slot.ageMs = 0;
    slot.lifeMs = tc.lifeMs || 170;
    return slot;
  };

  Effects.prototype.update = function (dtMs) {
    if (!(dtMs > 0)) dtMs = 0;
    var i, e;
    for (i = 0; i < this.particles.length; i++) {
      e = this.particles[i];
      if (!e.active) continue;
      e.ageMs += dtMs;
      if (e.ageMs >= e.lifeMs) { e.active = false; continue; }
      var drag = Math.max(0, 1 - ((this.cfg.particles || {}).drag || 2.2) * dtMs / 1000);
      e.vx *= drag;
      e.vy *= drag;
      e.x += e.vx * dtMs / 1000;
      e.y += e.vy * dtMs / 1000;
    }
    for (i = 0; i < this.waves.length; i++) {
      e = this.waves[i];
      if (!e.active) continue;
      e.ageMs += dtMs;
      if (e.ageMs >= e.lifeMs) e.active = false;
    }
    for (i = 0; i < this.trail.length; i++) {
      e = this.trail[i];
      if (!e.active) continue;
      e.ageMs += dtMs;
      if (e.ageMs >= e.lifeMs) e.active = false;
    }
  };

  Effects.prototype.countActiveParticles = function () {
    var n = 0;
    for (var i = 0; i < this.particles.length; i++) if (this.particles[i].active) n++;
    return n;
  };

  Effects.prototype.countActiveWaves = function () {
    var n = 0;
    for (var i = 0; i < this.waves.length; i++) if (this.waves[i].active) n++;
    return n;
  };

  Effects.prototype.countActiveTrail = function () {
    var n = 0;
    for (var i = 0; i < this.trail.length; i++) if (this.trail[i].active) n++;
    return n;
  };

  /** Dibuja estela, ondas y partículas. `origin` es el origen de la cámara. */
  Effects.prototype.draw = function (ctx, origin) {
    var cfg = this.cfg;
    var q = Quality.get();
    var W = (DS.CONFIG && DS.CONFIG.logicalWidth) || 384;
    var H = (DS.CONFIG && DS.CONFIG.logicalHeight) || 216;
    var i, e, sx, sy;

    ctx.save();
    // 1) Estela de la katana: arcos que se desvanecen y giran un poco (barrido).
    var tc = cfg.trail || {};
    var tcols = tc.colors || [pal('vfx.trailLight', '#bfe9ff'), pal('vfx.trailHeavy', '#ffd9b0')];
    for (i = 0; i < this.trail.length && q.trail !== false; i++) {
      e = this.trail[i];
      if (!e.active) continue;
      sx = Math.round(e.x) - origin.x;
      sy = Math.round(e.y) - origin.y;
      if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
      var tk = 1 - e.ageMs / e.lifeMs;
      var half = e.arc / 2;
      // Halo ancho tenue de la estela (día 23) + arco brillante interior.
      ctx.globalAlpha = Math.max(0, tk) * 0.16;
      ctx.strokeStyle = tcols[e.heavy ? 1 : 0];
      ctx.lineWidth = (e.heavy ? (tc.widthHeavy || 5) : (tc.width || 3)) * 2.2 * (0.5 + tk * 0.5);
      ctx.beginPath();
      ctx.arc(sx, sy + 1, Math.max(2, e.reach - 3 - (1 - tk) * 3), e.angle - half, e.angle + half);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, tk) * 0.62;
      ctx.strokeStyle = tcols[e.heavy ? 1 : 0];
      ctx.lineWidth = (e.heavy ? (tc.widthHeavy || 5) : (tc.width || 3)) * (0.5 + tk * 0.5);
      ctx.beginPath();
      ctx.arc(sx, sy + 1, Math.max(2, e.reach - 3 - (1 - tk) * 3), e.angle - half, e.angle + half);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 2) Ondas: agua (arco que se expande) o fuego (anillo).
    for (i = 0; i < this.waves.length && q.waves !== false; i++) {
      e = this.waves[i];
      if (!e.active) continue;
      sx = Math.round(e.x) - origin.x;
      sy = Math.round(e.y) - origin.y;
      var k = Math.max(0, Math.min(1, e.ageMs / e.lifeMs));
      var fade = 1 - k;
      if (e.kind === 'water') {
        var wc = cfg.waterWave || {};
        var cols = wc.colors || [pal('vfx.waterHi', '#e8fbff'), pal('vfx.waterLo', '#57b7e8')];
        var rEnd = Math.max(wc.radiusEnd || 46, e.reach + (wc.extraReach || 0));
        var r = (wc.radiusStart || 12) + (rEnd - (wc.radiusStart || 12)) * (1 - (1 - k) * (1 - k));
        var hw = ((wc.arcDeg || 135) * Math.PI / 180) / 2;
        ctx.globalAlpha = fade;
        ctx.strokeStyle = cols[0];
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, r, e.angle - hw, e.angle + hw);
        ctx.stroke();
        ctx.strokeStyle = cols[1];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(2, r - 3), e.angle - hw * 0.85, e.angle + hw * 0.85);
        ctx.stroke();
      } else if (e.kind === 'parry') {
        // Parry: anillo claro que se abre, cruz de luz y núcleo blanco.
        var pcfg = cfg.parry || {};
        var pcols = pcfg.colors || [pal('vfx.spark', '#ffffff'), pal('vfx.parry', '#8ff0ff')];
        var pr = 6 + ((pcfg.radius || 18) - 6) * (1 - (1 - k) * (1 - k));
        ctx.globalAlpha = fade * 0.95;
        ctx.strokeStyle = pcols[1];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = pcols[0];
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, pr * 0.55), 0, Math.PI * 2);
        ctx.stroke();
        var gl = Math.max(1, Math.round(9 * fade));
        ctx.fillStyle = pcols[0];
        if (e.ageMs < e.lifeMs * 0.6) {
          ctx.fillRect(sx - gl, sy - 1, gl * 2 + 2, 2);
          ctx.fillRect(sx - 1, sy - gl, 2, gl * 2 + 2);
        }
        ctx.fillStyle = pcols[1];
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      } else if (e.kind === 'death') {
        // Muerte de un enemigo: anillo rojo/ámbar que se abre desde el cuerpo que cae.
        var dcfg = cfg.deathWave || {};
        var dcols = dcfg.colors || [pal('vfx.deathRed', '#ff5a3e'), pal('vfx.warningAmber', '#ffb454')];
        var dr = 5 + ((dcfg.radius || 20) - 5) * (1 - (1 - k) * (1 - k));
        ctx.globalAlpha = fade * 0.8;
        ctx.strokeStyle = dcols[0];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, dr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = dcols[1];
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(2, dr * 0.6), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        var fc = cfg.fireBurst || {};
        var fcols = fc.colors || [pal('vfx.fireHi', '#ffe9a8'), pal('vfx.fireLo', '#ff5a3c')];
        var fr = 8 + (fc.radius || 38) * k;
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = fcols[1];
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, fr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = fcols[0];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(2, fr * 0.62), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3) Partículas.
    for (i = 0; i < this.particles.length; i++) {
      e = this.particles[i];
      if (!e.active) continue;
      sx = Math.round(e.x) - origin.x;
      sy = Math.round(e.y) - origin.y;
      if (sx < -6 || sx > W + 6 || sy < -6 || sy > H + 6) continue;
      ctx.globalAlpha = Math.max(0, 1 - e.ageMs / e.lifeMs);
      ctx.fillStyle = e.color;
      ctx.fillRect(sx - (e.size >> 1), sy - (e.size >> 1), e.size, e.size);
    }
    ctx.restore();
  };

  DS.Effects = Effects;
})(typeof window !== 'undefined' ? window : globalThis);
