/* Escena de arena: suelo, muros, jugador, maniquí de entrenamiento (con su ataque de prueba),
   combate (ataque ligero, pesado, números de daño, combo), defensa (esquiva, guardia, parry,
   aturdimiento), cámara y modo debug de hitboxes. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function ArenaScene(deps) {
    deps = deps || {};
    var CONFIG = DS.CONFIG;
    this.input = deps.input || null;
    this.camera = deps.camera || new DS.Camera({ viewW: CONFIG.logicalWidth, viewH: CONFIG.logicalHeight });
    this.player = deps.player || new DS.Player(CONFIG.player);
    this.arena = CONFIG.arena;
    this.dummy = deps.dummy || new DS.TrainingDummy();
    this.combat = deps.combat || new DS.CombatSystem(this.player, DS.COMBAT_CONFIG);
    // El entrenamiento usa el personaje elegido en el menú (o Tanjiro si no hay ninguno).
    this.characterId = (DS.Characters && DS.Characters.resolve)
      ? DS.Characters.resolve(deps.character)
      : ((DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.defaultId) || 'tanjiro');
    this.styleId = '';
    this.debugHitboxes = false;
    this.time = 0;
    // Día 23: VFX (parry, muerte, impactos) y sincronía de animación del jugador.
    this.effects = deps.effects || ((DS.Effects && DS.COMBAT_CONFIG) ? new DS.Effects(DS.COMBAT_CONFIG.effects) : null);
    this._prevHp = 0;
    this._prevParry = 0;
    // Audio (día 24): estado anterior del combate y vida del maniquí para avisar una vez.
    this._prevCombatState = 'idle';
    this._prevDummyHp = 0;
  }

  ArenaScene.prototype.setCharacter = function (id) {
    if (DS.Characters && DS.Characters.resolve) this.characterId = DS.Characters.resolve(id);
    if (this.styleId && !(DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.characterId, this.styleId))) this.styleId = '';
  };

  ArenaScene.prototype.setStyle = function (id) {
    this.styleId = (id && DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.characterId, id)) ? id : '';
    return this.styleId;
  };

  ArenaScene.prototype.enter = function () {
    var a = this.arena;
    this.time = 0;
    this.debugHitboxes = false;
    this.player.reset(a.width / 2, a.height / 2);
    this.dummy.reset();
    this.combat.reset();
    if (DS.Characters) DS.Characters.applyTo(this.combat, this.player, this.characterId, null, this.styleId);
    this.camera.setWorldSize(a.width, a.height);
    this.camera.snapTo(this.player.x, this.player.y);
    if (this.effects) this.effects.reset();
    this._prevHp = this.combat.hp;
    this._prevParry = this.combat.parryCount || 0;
    this._prevCombatState = 'idle';
    this._prevDummyHp = this.dummy ? this.dummy.hp : 0;
    if (this.player.setAnim) this.player.setAnim('idle', 0);
  };

  /** Sincroniza la animación del jugador y los VFX con el estado del combate (día 23). */
  ArenaScene.prototype._syncArt = function (dtMs, dt) {
    var c = this.combat;
    if (c.hp < this._prevHp && this.player.notifyHurt) this.player.notifyHurt();
    if (c.hp < this._prevHp && DS.Audio) DS.Audio.play('hurt');
    this._prevHp = c.hp;
    if ((c.parryCount || 0) > this._prevParry) {
      if (this.effects && this.effects.spawnParry) this.effects.spawnParry(this.player.x, this.player.y - 2);
      if (DS.Audio) DS.Audio.play('parry');
    }
    this._prevParry = c.parryCount || 0;
    // Audio (día 24): ataque, habilidad, esquiva, guardia, golpe al maniquí y aviso del maniquí.
    if (DS.Audio) {
      var cState = c.getState ? c.getState() : 'idle';
      var cPrev = this._prevCombatState || 'idle';
      if (cState !== cPrev) {
        if (cState === 'attack') DS.Audio.play(c.heavy ? 'attackHeavy' : 'attackLight');
        else if (cState === 'skill') DS.Audio.play('skill');
        else if (cState === 'dodge') DS.Audio.play('dodge');
        else if (cState === 'guard') DS.Audio.play('guard');
      }
      this._prevCombatState = cState;
      var dHp = this.dummy ? this.dummy.hp : 0;
      if (dHp < (this._prevDummyHp || 0)) DS.Audio.play('hit');
      this._prevDummyHp = dHp;
      if (this.dummy && this.dummy.getAttackState && this.dummy.getAttackState() === 'telegraph' && !this._dummyTele) {
        this._dummyTele = true;
        DS.Audio.play('telegraph');
      } else if (this.dummy && this.dummy.getAttackState && this.dummy.getAttackState() !== 'telegraph') {
        this._dummyTele = false;
      }
    }
    if (this.player.syncCombatAnim) this.player.syncCombatAnim(c, dt);
    if (this.effects) this.effects.update(dtMs);
  };

  ArenaScene.prototype.exit = function () {};

  /** Pausa o pérdida de foco: se corta ataque, esquiva, guardia y aturdimiento en seco. */
  ArenaScene.prototype.cancelActions = function () {
    this.combat.cancel();
  };

  ArenaScene.prototype.update = function (dt) {
    var dtMs = dt * 1000;
    var targets = [this.dummy];
    var attackPressed = false;
    var heavyPressed = false;
    var dodgePressed = false;
    var guardPressed = false;
    var guardDown = false;
    var debugToggled = false;
    var skill1Pressed = false;
    var skill2Pressed = false;
    var ultPressed = false;
    var mv = { x: 0, y: 0 };
    if (this.input) {
      if (typeof this.input.getMoveVector === 'function') mv = this.input.getMoveVector() || mv;
      if (typeof this.input.consumePressed === 'function') {
        attackPressed = this.input.consumePressed('attackLight');
        heavyPressed = this.input.consumePressed('attackHeavy');
        dodgePressed = this.input.consumePressed('dodge');
        guardPressed = this.input.consumePressed('guard');
        debugToggled = this.input.consumePressed('debug');
        skill1Pressed = this.input.consumePressed('skill1');
        skill2Pressed = this.input.consumePressed('skill2');
        ultPressed = this.input.consumePressed('ultimate');
      }
      if (typeof this.input.isActionDown === 'function') guardDown = this.input.isActionDown('guard');
    }
    if (debugToggled) this.debugHitboxes = !this.debugHitboxes;

    // Hitstop: se congela el mundo (jugador, maniquí, ataque y cámara); solo corren los números.
    if (this.combat.hitstopMs > 0) {
      this.combat.update(dtMs, targets);
      this._syncArt(dtMs, dt);
      this.time += dt;
      return;
    }

    this.time += dt;

    // Defensa, ataques y habilidades: la esquiva manda ese frame; la guardia se mantiene
    // mientras se pulse; H1 (U), H2 (I) y ULT (O) lanzan la habilidad del personaje (día 17).
    if (dodgePressed) this.combat.requestDodge(mv.x, mv.y);
    if (heavyPressed) this.combat.requestHeavy();
    if (attackPressed) this.combat.requestAttack();
    if (skill1Pressed) this.combat.requestSkill('h1');
    if (skill2Pressed) this.combat.requestSkill('h2');
    if (ultPressed) this.combat.requestSkill('ult');
    this.combat.setGuard(guardPressed, guardDown);

    var factor = this.combat.getMoveFactor();
    if (this.combat.isDodging()) {
      var dv = this.combat.getDodgeVelocity();
      this.player.update(dt, 0, 0, this.arena, true, dv);
    } else if (this.combat.isCastingSkill()) {
      this.player.update(dt, 0, 0, this.arena, true, this.combat.getSkillVelocity());
    } else {
      this.player.update(dt, mv.x * factor, mv.y * factor, this.arena, this.combat.locksFacing());
    }

    // Maniquí: movimiento, ataque de prueba y golpes entrantes contra el jugador.
    this.dummy.update(dt, this.arena, this.player);
    var incoming = this.dummy.pendingHits;
    if (incoming && incoming.length > 0) {
      for (var i = 0; i < incoming.length; i++) this.combat.receiveHit(incoming[i]);
      incoming.length = 0;
    }

    this.combat.update(dtMs, targets);
    this._syncArt(dtMs, dt);
    this.camera.follow(this.player.x, this.player.y, dt);
  };

  ArenaScene.prototype._drawAttack = function (ctx) {
    if (!this.combat.isAttacking()) return;
    var def = this.combat.getAttack();
    var phase = this.combat.getPhase();
    var origin = this.camera.getOrigin();
    var sx = Math.round(this.player.x) - origin.x;
    var sy = Math.round(this.player.y) - origin.y;
    var f = this.combat.facing;
    var angle;
    if (f.x > 0) angle = 0;
    else if (f.x < 0) angle = Math.PI;
    else if (f.y > 0) angle = Math.PI / 2;
    else angle = -Math.PI / 2;
    var half = (def.arc * Math.PI / 180) / 2;
    var heavy = this.combat.heavy;

    ctx.save();
    if (phase === 'startup') {
      // Anticipación: arco tenue del recorrido (rojo anaranjado en el pesado).
      ctx.strokeStyle = heavy
        ? ((DS.Palette) ? DS.Palette.hex('vfx.telegraphSoft') : 'rgba(255, 120, 80, 0.6)')
        : ((DS.Palette) ? DS.Palette.hex('vfx.telegraphGold') : 'rgba(240, 195, 90, 0.55)');
      ctx.lineWidth = heavy ? 2 : 1;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, def.reach - 2, angle - half * 0.6, angle + half * 0.6);
      ctx.stroke();
    } else if (phase === 'active') {
      // Corte: destello de arco (más grueso y cálido en el pesado).
      ctx.strokeStyle = heavy
        ? ((DS.Palette) ? DS.Palette.hex('vfx.trailHeavy') : '#ffd9b0')
        : ((DS.Palette) ? DS.Palette.hex('vfx.trailLight') : '#bfe9ff');
      ctx.lineWidth = heavy ? 5 : 3;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, def.reach - 3, angle - half, angle + half);
      ctx.stroke();
      ctx.strokeStyle = heavy
        ? ((DS.Palette) ? DS.Palette.hex('vfx.fireLo') : '#ff7a4a')
        : ((DS.Palette) ? DS.Palette.hex('vfx.waterLo') : '#57b7e8');
      ctx.lineWidth = heavy ? 2 : 1;
      ctx.beginPath();
      ctx.arc(sx, sy + 1, def.reach - 1, angle - half * 0.85, angle + half * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  };

  /** Dibuja la habilidad en curso (día 17): formas geométricas originales con Canvas, sin
      imágenes: arcos delante en las direccionales, anillos en las de área y estela en las
      embestidas. El color es el del personaje (agua, rayo o verde bestial). */
  ArenaScene.prototype._drawSkill = function (ctx) {
    var c = this.combat;
    if (!c.isCastingSkill || !c.isCastingSkill()) return;
    var def = c.getSkill();
    var phase = c.getSkillPhase();
    var t = c.getSkillT();
    var origin = this.camera.getOrigin();
    var sx = Math.round(this.player.x) - origin.x;
    var sy = Math.round(this.player.y) - origin.y;
    var colors = {
      tanjiro: { main: '#57b7e8', glow: '#e8fbff' },
      zenitsu: { main: '#ffe24a', glow: '#fff7c2' },
      inosuke: { main: '#9be36a', glow: '#e9ffd6' }
    };
    var col = colors[this.player.characterId] || colors.tanjiro;
    var f = c.facing;
    var ang = Math.atan2(f.y, f.x);
    var i, d, a;
    ctx.save();
    if (def.radius > 0) {
      // Área alrededor del jugador: anillo que se abre y, en el giro, radios giratorios.
      var k = phase === 'startup' ? 0.4 : (phase === 'active' ? 0.7 + 0.3 * ((t - def.startupMs) / Math.max(1, def.activeMs)) : 1);
      var r = def.radius * Math.max(0.25, Math.min(1, k));
      ctx.globalAlpha = phase === 'active' ? 0.85 : 0.45;
      ctx.strokeStyle = col.main;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = col.glow;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      if (def.kind === 'spin' && phase === 'active') {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = col.main;
        for (i = 0; i < 4; i++) {
          a = t * 0.02 + i * Math.PI / 2;
          ctx.fillRect(Math.round(sx + Math.cos(a) * r) - 2, Math.round(sy + Math.sin(a) * r) - 2, 4, 4);
        }
      }
    } else {
      // Direccional: arco delante; en embestidas, estela detrás.
      var half = ((def.arc || 100) * Math.PI / 180) / 2;
      var reach = def.reach || 36;
      var isDash = def.kind === 'dash_line' || def.kind === 'dash_arc' || def.kind === 'dash_ram' || def.kind === 'dash_multi';
      if (phase === 'startup') {
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = col.glow;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(6, reach - 4), ang - half * 0.6, ang + half * 0.6);
        ctx.stroke();
      } else if (phase === 'active') {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = col.main;
        ctx.lineWidth = (def.kind === 'counter' || def.kind === 'dash_ram') ? 5 : 3;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(8, reach - 3), ang - half, ang + half);
        ctx.stroke();
        ctx.strokeStyle = col.glow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(6, reach - 1), ang - half * 0.85, ang + half * 0.85);
        ctx.stroke();
        if (isDash) {
          ctx.globalAlpha = 0.6;
          ctx.fillStyle = col.main;
          for (d = 1; d <= 3; d++) {
            ctx.fillRect(Math.round(sx - f.x * (8 + d * 9)) - 2, Math.round(sy - f.y * (8 + d * 9)) - 2, 4, 4);
          }
        }
      } else {
        var rec = (t - def.startupMs - def.activeMs) / Math.max(1, def.recoveryMs);
        ctx.globalAlpha = Math.max(0, 0.4 * (1 - rec));
        ctx.strokeStyle = col.main;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy + 1, Math.max(6, reach - 6), ang - half, ang + half);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  /** Dibuja la defensa del jugador: guardia, parry, esquiva/i-frames y aturdimiento. */
  ArenaScene.prototype._drawDefense = function (ctx) {
    var c = this.combat;
    var origin = this.camera.getOrigin();
    var sx = Math.round(this.player.x) - origin.x;
    var sy = Math.round(this.player.y) - origin.y;
    ctx.save();

    // Guardia: escudo corto delante; dorado mientras la ventana de parry sigue abierta.
    if (c.isGuarding()) {
      var pv = this.player.facingVector;
      var gx = sx + pv.x * 8;
      var gy = sy + pv.y * 7;
      var parryOpen = c.parryWindowLeft > 0;
      var ang = Math.atan2(pv.y, pv.x);
      ctx.strokeStyle = parryOpen ? '#ffd75a' : '#7fd0ff';
      ctx.lineWidth = parryOpen ? 3 : 2;
      ctx.beginPath();
      ctx.arc(gx, gy, 7, ang - 1.1, ang + 1.1);
      ctx.stroke();
    }

    // Esquiva: estela detrás del jugador; parpadeo claro mientras dura la invulnerabilidad.
    if (c.isDodging()) {
      var back = { x: -c.dodgeDir.x, y: -c.dodgeDir.y };
      ctx.fillStyle = c.isInvulnerable() ? 'rgba(191, 233, 255, 0.45)' : 'rgba(191, 233, 255, 0.2)';
      for (var i = 1; i <= 3; i++) {
        ctx.fillRect(sx + Math.round(back.x * i * 5) - 5, sy + Math.round(back.y * i * 5) - 8, 10, 12);
      }
    }

    // Aturdimiento del jugador (guardia rota): estrellas sobre la cabeza.
    if (c.isStunned()) {
      ctx.fillStyle = '#ffd75a';
      var spin = c.stunMsLeft / 110;
      for (var k = 0; k < 3; k++) {
        var a = spin + k * (Math.PI * 2 / 3);
        ctx.fillRect(sx + Math.round(Math.cos(a) * 6) - 1, sy - 15 + Math.round(Math.sin(a) * 2), 2, 2);
      }
    }
    ctx.restore();
  };

  /** Aviso flotante del último resultado defensivo ("¡PARRY!", "BLOQUEO", "ESQUIVA"...). */
  ArenaScene.prototype._drawFeedback = function (ctx) {
    var fb = this.combat.feedback;
    if (!fb) return;
    var origin = this.camera.getOrigin();
    var sx = Math.round(this.player.x) - origin.x;
    var sy = Math.round(this.player.y) - origin.y - 20;
    var colors = { parry: '#ffd75a', block: '#7fd0ff', dodge: '#e8f4ff', break: '#ff5a6e', hurt: '#ff8a8a', skill: '#ffe9a8' };
    var k = fb.lifeMs > 0 ? fb.msLeft / fb.lifeMs : 0;
    ctx.save();
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.4));
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(11, 10, 18, 0.9)';
    ctx.strokeText(fb.text, sx, sy - Math.round((1 - k) * 6));
    ctx.fillStyle = colors[fb.kind] || '#f3ead9';
    ctx.fillText(fb.text, sx, sy - Math.round((1 - k) * 6));
    ctx.restore();
  };

  ArenaScene.prototype._drawDamageNumbers = function (ctx) {
    var numbers = this.combat.getDamageNumbers();
    if (numbers.length === 0) return;
    var origin = this.camera.getOrigin();
    var cfg = DS.COMBAT_CONFIG.damageNumber || {};
    var W = DS.CONFIG.logicalWidth;
    var H = DS.CONFIG.logicalHeight;
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;
    for (var i = 0; i < numbers.length; i++) {
      var n = numbers[i];
      var sx = Math.round(n.x) - origin.x;
      var sy = Math.round(n.y) - origin.y;
      if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue; // fuera de cámara
      ctx.globalAlpha = n.alpha;
      ctx.strokeStyle = cfg.outline || 'rgba(11, 10, 18, 0.9)';
      ctx.strokeText(String(n.value), sx, sy);
      ctx.fillStyle = cfg.color || '#ffe9a8';
      ctx.fillText(String(n.value), sx, sy);
    }
    ctx.restore();
  };

  ArenaScene.prototype._drawDebug = function (ctx) {
    var origin = this.camera.getOrigin();
    var self = this;
    function outline(rect, color) {
      if (!rect) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(rect.x) - origin.x + 0.5, Math.round(rect.y) - origin.y + 0.5, Math.round(rect.w), Math.round(rect.h));
    }

    outline(this.player.getHitbox(), this.combat.isInvulnerable() ? '#ffffff' : '#7dffb0'); // jugador (blanco = i-frames)
    outline(this.dummy.getHurtbox(), '#6fb7ff');  // cuerpo del maniquí (azul)

    var phase = this.combat.getPhase();
    if (this.combat.isCastingSkill()) {
      outline(this.combat.getHitbox(), this.combat.getSkillPhase() === 'active' ? '#ff5a6e' : '#ffd75a');
    }
    if (phase !== 'idle') {
      var color = phase === 'active' ? '#ff5a6e' : (phase === 'startup' ? '#ffd75a' : '#9c8fb5');
      outline(this.combat.getHitbox(), color); // hitbox del ataque (roja cuando es activa)
      var ox = Math.round(this.player.x) - origin.x;
      var oy = Math.round(this.player.y) - origin.y;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox, oy, this.combat.getAttack().reach, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ataque de prueba del maniquí: caja naranja en aviso, roja en fase activa.
    var da = this.dummy.getAttackState();
    if ((da === 'telegraph' || da === 'active') && this.dummy.alive) {
      var ac = ((DS.COMBAT_CONFIG && DS.COMBAT_CONFIG.dummy) || {}).attack;
      if (ac) {
        var dbox = DS.CombatSystem.computeHitbox(this.dummy.x, this.dummy.y, this.dummy.attackDir, { reach: ac.reach, width: ac.width });
        outline(dbox, da === 'active' ? '#ff5a6e' : '#ffb454');
      }
    }

    ctx.save();
    ctx.fillStyle = '#f3ead9';
    ctx.font = '7px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    var label = 'DEBUG [H] estado: ' + this.combat.getState() + ' fase: ' + phase;
    if (this.combat.stepIndex >= 0) label += ' golpe ' + (this.combat.stepIndex + 1) + '/' + self.combat.chain.length;
    ctx.fillText(label, 8, 28);
    ctx.fillText('combo ' + this.combat.combo + ' i-frames ' + (this.combat.isInvulnerable() ? 'sí' : 'no') + ' maniquí ' + da, 8, 38);
    ctx.restore();
  };

  // ---------------------------------------------------------------------------------------------
  // Día 27: fondo estático de la arena (suelo, líneas guía, muros y columnas) en un canvas fuera de
  // pantalla. Se pinta una vez por arena y tema y cada fotograma solo se copia la parte visible con
  // un drawImage (1 llamada en vez de ~100 fillRect). Sin DOM (pruebas en Node) se pinta sobre el
  // propio contexto como antes, celda a celda, sin cambiar el resultado.
  var stageCache = {};
  var STAGE_PILLAR = { face: '#2f2647', top: '#4a3d66', edge: '#6f5c94' };

  function stageTheme(a) {
    var t = (a && a.theme) || {};
    return {
      outer: t.outer || '#07060c',
      floorA: t.floorA || '#1b1828',
      floorB: t.floorB || '#181523',
      line: t.line || '#221e33',
      wall: t.wall || '#3a2f52',
      wallEdge: t.wallEdge || '#57457a',
      pillar: t.pillar || STAGE_PILLAR
    };
  }

  function stageKey(a, theme) {
    return (a.id || 'arena') + '|' + a.width + 'x' + a.height + '|' + a.tile + '|' + (a.wall || 0) + '|' + theme.outer + '|' + theme.floorA + '|' + theme.floorB + '|' + theme.wall;
  }

  function paintStageWorld(c, a, theme) {
    var tile = a.tile, w = a.wall || 0, row, col;
    var cols = Math.ceil(a.width / tile), rows = Math.ceil(a.height / tile);
    for (row = 0; row < rows; row++) {
      for (col = 0; col < cols; col++) {
        c.fillStyle = (row + col) % 2 === 0 ? theme.floorA : theme.floorB;
        c.fillRect(col * tile, row * tile, Math.min(tile, a.width - col * tile), Math.min(tile, a.height - row * tile));
      }
    }
    c.fillStyle = theme.line;
    c.fillRect(0, Math.floor(a.height / 2), a.width, 1);
    c.fillRect(Math.floor(a.width / 2), 0, 1, a.height);
    if (w > 0) {
      c.fillStyle = theme.wall;
      c.fillRect(0, 0, a.width, w);
      c.fillRect(0, a.height - w, a.width, w);
      c.fillRect(0, 0, w, a.height);
      c.fillRect(a.width - w, 0, w, a.height);
      c.fillStyle = theme.wallEdge;
      c.fillRect(0, w - 2, a.width, 2);
      c.fillRect(0, a.height - w, a.width, 2);
      c.fillRect(w - 2, 0, 2, a.height);
      c.fillRect(a.width - w, 0, 2, a.height);
    }
    var obs = a.obstacles || [], pil = theme.pillar || STAGE_PILLAR;
    for (var i = 0; i < obs.length; i++) {
      var ob = obs[i];
      var ox = Math.round(ob.x), oy = Math.round(ob.y);
      var ow = Math.round(ob.w), oh = Math.round(ob.h);
      if (!DS.Quality || DS.Quality.get().shadows !== false) {
        c.fillStyle = 'rgba(0, 0, 0, 0.28)';
        c.fillRect(ox + 3, oy + oh - 5, ow, 5);
      }
      c.fillStyle = pil.face || '#2f2647';
      c.fillRect(ox, oy + 6, ow, oh - 6);
      c.fillStyle = pil.top || '#4a3d66';
      c.fillRect(ox, oy, ow, 6);
      c.fillStyle = pil.edge || '#6f5c94';
      c.fillRect(ox, oy, ow, 2);
      c.fillRect(ox, oy + 6, 2, oh - 6);
    }
  }

  function getStageCanvas(a, theme) {
    var key = stageKey(a, theme);
    if (Object.prototype.hasOwnProperty.call(stageCache, key)) return stageCache[key];
    var cv = null;
    try {
      var doc = root.document;
      if (doc && typeof doc.createElement === 'function') {
        cv = doc.createElement('canvas');
        cv.width = a.width;
        cv.height = a.height;
        var c = cv.getContext && cv.getContext('2d');
        if (!c) cv = null;
        else paintStageWorld(c, a, theme);
      }
    } catch (e) {
      cv = null;
    }
    stageCache[key] = cv;
    return cv;
  }

  /** Dibuja el fondo estático de la arena visible desde `origin` (y `view` para la reserva sin DOM). */
  function drawStage(ctx, arena, origin, view) {
    var CONFIG = DS.CONFIG;
    var W = CONFIG.logicalWidth, H = CONFIG.logicalHeight;
    var theme = stageTheme(arena);
    ctx.fillStyle = theme.outer;
    ctx.fillRect(0, 0, W, H);
    if (typeof ctx.drawImage === 'function') {
      var cv = getStageCanvas(arena, theme);
      if (cv) {
        var ox = Math.round(origin.x), oy = Math.round(origin.y);
        var sx = Math.max(0, Math.min(cv.width, ox));
        var sy = Math.max(0, Math.min(cv.height, oy));
        var sw = Math.min(W, cv.width - sx);
        var sh = Math.min(H, cv.height - sy);
        if (sw > 0 && sh > 0) ctx.drawImage(cv, sx, sy, sw, sh, sx - ox, sy - oy, sw, sh);
        return;
      }
    }
    // Reserva sin DOM: mismas celdas visibles que antes (solo las que caen en el encuadre).
    var tile = arena.tile;
    view = view || { left: origin.x, top: origin.y, right: origin.x + W, bottom: origin.y + H };
    var startCol = Math.floor(Math.max(0, view.left) / tile);
    var endCol = Math.ceil(Math.min(arena.width, view.right) / tile);
    var startRow = Math.floor(Math.max(0, view.top) / tile);
    var endRow = Math.ceil(Math.min(arena.height, view.bottom) / tile);
    for (var row = startRow; row < endRow; row++) {
      for (var col = startCol; col < endCol; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? theme.floorA : theme.floorB;
        ctx.fillRect(col * tile - origin.x, row * tile - origin.y, tile, tile);
      }
    }
    ctx.fillStyle = theme.line;
    ctx.fillRect(0, Math.floor(arena.height / 2) - origin.y, W, 1);
    ctx.fillRect(Math.floor(arena.width / 2) - origin.x, 0, 1, H);
    var w = arena.wall || 0;
    if (w > 0) {
      ctx.fillStyle = theme.wall;
      ctx.fillRect(-origin.x, -origin.y, arena.width, w);
      ctx.fillRect(-origin.x, arena.height - w - origin.y, arena.width, w);
      ctx.fillRect(-origin.x, -origin.y, w, arena.height);
      ctx.fillRect(arena.width - w - origin.x, -origin.y, w, arena.height);
      ctx.fillStyle = theme.wallEdge;
      ctx.fillRect(-origin.x, -origin.y + w - 2, arena.width, 2);
      ctx.fillRect(-origin.x, arena.height - w - origin.y, arena.width, 2);
      ctx.fillRect(-origin.x + w - 2, -origin.y, 2, arena.height);
      ctx.fillRect(arena.width - w - origin.x, -origin.y, 2, arena.height);
    }
    var obs = arena.obstacles || [], pil = theme.pillar || STAGE_PILLAR;
    for (var i = 0; i < obs.length; i++) {
      var ob = obs[i];
      var ox2 = Math.round(ob.x - origin.x), oy2 = Math.round(ob.y - origin.y);
      var ow = Math.round(ob.w), oh = Math.round(ob.h);
      if (!DS.Quality || DS.Quality.get().shadows !== false) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(ox2 + 3, oy2 + oh - 5, ow, 5);
      }
      ctx.fillStyle = pil.face || '#2f2647';
      ctx.fillRect(ox2, oy2 + 6, ow, oh - 6);
      ctx.fillStyle = pil.top || '#4a3d66';
      ctx.fillRect(ox2, oy2, ow, 6);
      ctx.fillStyle = pil.edge || '#6f5c94';
      ctx.fillRect(ox2, oy2, ow, 2);
      ctx.fillRect(ox2, oy2 + 6, 2, oh - 6);
    }
  }

  ArenaScene.drawStage = drawStage;
  /** Vacía la caché del fondo estático (pruebas y depuración). */
  ArenaScene.resetStageCache = function () { stageCache = {}; };

  ArenaScene.prototype.render = function (ctx) {
    var a = this.arena;
    var view = this.camera.getVisibleRect();
    var origin = this.camera.getOrigin();

    // Fondo estático (suelo, líneas guía y muros): canvas cacheado o reserva sin DOM (día 27).
    drawStage(ctx, a, origin, view);

    // Maniquí (con su aviso/ataque/aturdimiento), jugador, defensa, corte, números y avisos
    this.dummy.draw(ctx, origin);
    this.player.draw(ctx, origin);
    this._drawDefense(ctx);
    this._drawAttack(ctx);
    this._drawSkill(ctx);
    if (this.effects) this.effects.draw(ctx, origin);
    this._drawDamageNumbers(ctx);
    this._drawFeedback(ctx);
    if (this.debugHitboxes) this._drawDebug(ctx);
  };

  DS.ArenaScene = ArenaScene;
})(typeof window !== 'undefined' ? window : globalThis);
