/* Escena de partida del vertical slice (día 7): arena, jugador (ahora sí puede morir),
   oleadas de enemigos reales con aparición ordenada, efectos (estela de katana, agua, fuego,
   partículas y pausa breve al matar) y cierre con resultado (victoria o derrota).
   Todos los valores salen de DS.COMBAT_CONFIG, DS.ENEMY_CONFIG, DS.SCALING_CONFIG,
   DS.BOSS_CONFIG y DS.SESSION_CONFIG. Día 14: la partida no tiene techo. Las oleadas salen del
   director sin límite (se piden conforme hacen falta), los enemigos se escalan por su nivel (la
   oleada) y la oleada 10 es un hito: al superarla la partida continúa.
   Día 15: las oleadas que el director marca con `boss` (10, 20, 30...) son encuentros de jefe:
   en lugar de la tropa normal sale el jefe (DS.Boss, datos en bossConfig.js) con su marca; los
   adds de su fase 2 los coloca la escena con `pickSpawnPosition` respetando los topes. La
   escena solo consume los datos del jefe y registra su daño, tiempo y fases para el resultado. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function RunScene(deps) {
    deps = deps || {};
    var CONFIG = DS.CONFIG;
    this.input = deps.input || null;
    this.camera = deps.camera || new DS.Camera({ viewW: CONFIG.logicalWidth, viewH: CONFIG.logicalHeight });
    this.player = deps.player || new DS.Player(CONFIG.player);
    this.arena = CONFIG.arena;
    this.combat = deps.combat || new DS.CombatSystem(this.player, DS.COMBAT_CONFIG);
    this.effects = deps.effects || new DS.Effects(DS.COMBAT_CONFIG.effects);
    this.progression = deps.progression || new DS.Progression();
    this.onFinish = deps.onFinish || null;
    this.onOfferChange = deps.onOfferChange || null; // avisa a la interfaz: oferta de cartas o null
    // Coordinación entre enemigos (día 12): turnos de ataque, respiro y plazas de presión.
    this.coordinator = deps.coordinator || (DS.Coordinator ? new DS.Coordinator(DS.SESSION_CONFIG.coordination) : null);
    // Director de oleadas (día 13): genera las oleadas de la sesión a partir de la semilla y la
    // curva de datos. La escena no tiene valores mágicos de oleadas: todo sale de `this.waves`.
    this.director = deps.director || (DS.WaveDirector ? new DS.WaveDirector(DS.SESSION_CONFIG.waveDirector) : null);
    this.waves = [];
    this.boss = null;        // jefe de la oleada en curso (también está en `this.enemies`)
    this.bossStats = null;   // registro del jefe: daño, tiempo, fases y si se superó
    // Personaje (día 16): id de DS.CHARACTER_CONFIG. La escena solo lo pasa a
    // DS.Characters.applyTo; no tiene valores mágicos de personaje.
    this.characterId = (DS.Characters && DS.Characters.resolve)
      ? DS.Characters.resolve(deps.character)
      : ((DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.defaultId) || 'tanjiro');
    this.debugHitboxes = false;
    this.time = 0;
    this._init();
  }

  /** Elige el personaje de la próxima partida (id de DS.CHARACTER_CONFIG). */
  RunScene.prototype.setCharacter = function (id) {
    if (DS.Characters && DS.Characters.resolve) this.characterId = DS.Characters.resolve(id);
    return this.getCharacter();
  };

  /** Personaje configurado (datos completos) o null. */
  RunScene.prototype.getCharacter = function () {
    return DS.Characters ? DS.Characters.get(this.characterId) : null;
  };

  RunScene.prototype._init = function () {
    var sc = DS.SESSION_CONFIG;
    this.enemies = [];
    this.boss = null;
    this.bossStats = null;
    this.waves = this.director ? this.director.generate() : DS.SESSION_CONFIG.waves.slice();
    this.waveIndex = 0;
    this.spawnIndex = 0;
    this.spawnTimer = 0;
    this.waveState = 'active'; // 'active' | 'break' | 'defeat' | 'done' (la partida sin techo no tiene 'victory' propia)
    this.breakTimer = 0;
    this.finishTimer = 0;
    this.finished = false;
    this.milestoneReached = false; // ¿se ha superado el hito de la oleada 10?
    this.freezeMs = 0;
    this.flashMs = 0;
    this.banner = null;
    this.trailAcc = 0;
    this.stats = { timeMs: 0, hits: 0, damageDealt: 0, damageTaken: 0, parries: 0, maxCombo: 0, kills: 0, xpEarned: 0 };
    this._lastSeq = 0;
    this._prevPhase = 'idle';
    this._swingDone = '';
    this._swingKey = '';
    this._playerHpBefore = this.combat ? this.combat.hp : 0;
    this._start = { x: sc.start.x, y: sc.start.y };
  };

  RunScene.prototype.enter = function () {
    var a = this.arena;
    var sc = DS.SESSION_CONFIG;
    this.time = 0;
    this.debugHitboxes = false;
    this.player.reset(sc.start.x, sc.start.y);
    this.combat.reset();
    this.combat.setLethal(true); // en la partida real el jugador puede morir
    this.effects.reset();
    this.enemies = [];
    this.boss = null;
    this.bossStats = null;
    this.waves = this.director ? this.director.generate() : DS.SESSION_CONFIG.waves.slice();
    this.waveIndex = 0;
    this.spawnIndex = 0;
    this.spawnTimer = 0;
    this.waveState = 'active';
    this.breakTimer = 0;
    this.finishTimer = 0;
    this.finished = false;
    this.milestoneReached = false;
    this.freezeMs = 0;
    this.flashMs = 0;
    this.banner = null;
    this.trailAcc = 0;
    this.stats = { timeMs: 0, hits: 0, damageDealt: 0, damageTaken: 0, parries: 0, maxCombo: 0, kills: 0, xpEarned: 0 };
    this._prevPhase = 'idle';
    this._swingDone = '';
    this._swingKey = '';
    this._playerHpBefore = this.combat.hp;
    this._start = { x: sc.start.x, y: sc.start.y };
    if (this.coordinator) this.coordinator.reset();
    // Progresión: nivel 1, sin mejoras, modificadores neutros aplicados en un solo lugar.
    // Día 16: el personaje se aplica en el mismo punto (DS.Characters.applyTo) y encima van
    // las mejoras de Progression. La escena solo consume los datos del personaje.
    this.progression.reset();
    this._applyBuild();
    this._notifyOffer();
    this.camera.setWorldSize(a.width, a.height);
    this.camera.snapTo(this.player.x, this.player.y);
    this._startWave(); // la primera marca (o la del jefe) aparece de inmediato
  };

  /** Arranca la oleada en curso: si el director la marca con jefe, sale el jefe (la tropa
      normal de esa oleada se sustituye por el encuentro del jefe y sus adds); si no, sale la
      primera marca de la cola de siempre. */
  RunScene.prototype._startWave = function () {
    var wave = this.waves[this.waveIndex];
    if (wave && wave.boss && DS.Boss) {
      this.spawnIndex = wave.enemies.length; // la lista normal de la oleada no se despliega
      this.spawnTimer = 0;
      this._spawnBoss(wave);
      return;
    }
    this._spawnFromQueue();
  };

  /** Coloca al jefe de la oleada (con su marca) lejos del jugador. */
  RunScene.prototype._spawnBoss = function (wave) {
    var pos = this.pickSpawnPosition();
    var boss = new DS.Boss({ boss: wave.boss, x: pos.x, y: pos.y, level: wave.number });
    this.enemies.push(boss);
    this.boss = boss;
    this.bossStats = {
      id: boss.type,
      name: boss.name,
      level: boss.level,
      maxHp: boss.maxHp,
      defeated: false,
      phasesReached: 1,
      damageDealt: 0,
      combatTimeMs: 0
    };
    return boss;
  };

  /** Único punto de aplicación de la build: personaje + mejoras/sinergias encima. */
  RunScene.prototype._applyBuild = function () {
    if (DS.Characters) DS.Characters.applyTo(this.combat, this.player, this.characterId, this.progression);
    else this.progression.applyTo(this.combat, this.player);
  };

  /** Avisa a la interfaz de la oferta de cartas actual (o de que ya no hay). */
  RunScene.prototype._notifyOffer = function () {
    if (typeof this.onOfferChange === 'function') {
      this.onOfferChange(this.progression.isOffering() ? this.progression.getOfferInfo() : null);
    }
  };

  /** ¿Está el jugador eligiendo carta (mundo congelado)? */
  RunScene.prototype.isChoosingCard = function () {
    return this.progression.isOffering();
  };

  /** Oferta actual para la interfaz (o null). */
  RunScene.prototype.getOfferInfo = function () {
    return this.progression.getOfferInfo();
  };

  /**
   * Elige la carta `index` de la oferta actual: aplica el efecto y reanuda.
   * Si quedan más subidas pendientes, abre la siguiente oferta de 3 cartas.
   * Devuelve true si la elección fue válida.
   */
  RunScene.prototype.chooseCard = function (index) {
    if (this.finished || this.combat.isDead()) return false;
    var chosen = this.progression.choose(index);
    if (!chosen) return false;
    // Único punto de aplicación de los efectos de las mejoras y del personaje.
    this._applyBuild();
    if (this.progression.hasPending() && !this.progression.isOffering()) this.progression.beginOffer();
    this._notifyOffer();
    return true;
  };

  /** Abre una oferta de cartas si hay una subida de nivel pendiente y se puede jugar. */
  RunScene.prototype._checkLevelUpOffer = function () {
    if (this.finished || this.combat.isDead()) return false;
    if (this.progression.isOffering() || !this.progression.hasPending()) return false;
    if (!this.progression.beginOffer()) return false;
    this._notifyOffer();
    return true;
  };

  RunScene.prototype.exit = function () {};

  /** Pausa o pérdida de foco: se corta ataque, esquiva, guardia y aturdimiento en seco. */
  RunScene.prototype.cancelActions = function () {
    this.combat.cancel();
  };

  /** Elige el punto candidato más lejano al jugador (nunca aparece encima de él). */
  RunScene.prototype.pickSpawnPosition = function () {
    var sp = DS.SESSION_CONFIG.spawn;
    var best = null;
    var bestD = -1;
    for (var i = 0; i < sp.positions.length; i++) {
      var px = sp.positions[i][0];
      var py = sp.positions[i][1];
      var dx = px - this.player.x;
      var dy = py - this.player.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      // Preferencia: lejos del jugador y sin caer sobre otro enemigo que ya esté en la arena.
      var penalty = 0;
      for (var j = 0; j < this.enemies.length; j++) {
        var e = this.enemies[j];
        if (e.state === 'dead' || e.state === 'dying') continue;
        var ex = e.x - px;
        var ey = e.y - py;
        if (Math.sqrt(ex * ex + ey * ey) < 40) penalty += 1000;
      }
      var score = d - penalty;
      if (score > bestD) { bestD = score; best = { x: px, y: py }; }
    }
    return best || { x: sp.positions[0][0], y: sp.positions[0][1] };
  };

  RunScene.prototype._spawnFromQueue = function () {
    var wave = this.waves[this.waveIndex];
    if (!wave || this.spawnIndex >= wave.enemies.length) return null;
    var type = wave.enemies[this.spawnIndex];
    this.spawnIndex++;
    var pos = this.pickSpawnPosition();
    // Nivel de la partida = número de oleada: el enemigo sale escalado de DS.LevelScaling.
    var enemy = new DS.Enemy({ type: type, x: pos.x, y: pos.y, level: wave.number });
    this.enemies.push(enemy);
    // Siguiente marca: cuando este haya aparecido más el margen de la oleada.
    var markMs = (DS.ENEMY_CONFIG.shared && DS.ENEMY_CONFIG.shared.spawnMarkMs) || 0;
    this.spawnTimer = markMs + (wave.spawnGapMs || 0);
    return enemy;
  };

  /** Oleadas de la sesión en curso (generadas por el director; para pruebas y depuración). */
  RunScene.prototype.getWaves = function () {
    return this.waves;
  };

  /** Asegura que la escena tenga al menos `count` oleadas. El director las genera sin techo
      (misma semilla -> mismas oleadas también más allá de la 10); las ya generadas no cambian. */
  RunScene.prototype._ensureWaves = function (count) {
    if (!this.director) return;
    if (this.waves.length >= count) return;
    var all = this.director.generate(undefined, count);
    for (var i = this.waves.length; i < all.length; i++) this.waves.push(all[i]);
  };

  /** Oleada en curso (para el HUD y las pruebas). */
  RunScene.prototype.getCurrentWave = function () {
    return this.waves[this.waveIndex] || null;
  };

  /** Estado de la coordinación (turno, respiro, plazas) para depuración y pruebas. */
  RunScene.prototype.getCoordinationInfo = function () {
    return this.coordinator ? this.coordinator.getInfo() : null;
  };

  RunScene.prototype._attackDirectionAngle = function (x, y) {
    var dx = x - this.player.x;
    var dy = y - this.player.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : Math.PI;
    return dy >= 0 ? Math.PI / 2 : -Math.PI / 2;
  };

  RunScene.prototype._facingAngle = function () {
    var f = this.combat.facing;
    if (f.x > 0) return 0;
    if (f.x < 0) return Math.PI;
    if (f.y > 0) return Math.PI / 2;
    return -Math.PI / 2;
  };

  RunScene.prototype._processHits = function () {
    var hits = this.combat.hits || [];
    var heavy = DS.COMBAT_CONFIG.heavyAttack || {};
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      if (!(h.damage > 0)) continue;
      this.stats.hits++;
      this.stats.damageDealt += h.damage;
      var heavyHit = h.attackId === heavy.id;
      // Chispas en el punto de impacto (más y más cálidas en el pesado).
      this.effects.spawnHit(h.x, h.y + 6, this.combat.facing.x, this.combat.facing.y, heavyHit);
    }
  };

  /** Golpe de agua (3.er ligero) o estallido de fuego (pesado): uno por swing, en la fase activa. */
  RunScene.prototype._processSwingFx = function () {
    var phase = this.combat.isAttacking() ? this.combat.getPhase() : 'idle';
    var prev = this._prevPhase || 'idle';
    this._prevPhase = phase;
    if (phase !== 'active' || prev === 'active') return;
    var def = this.combat.getAttack();
    if (!def) return;
    var chain = DS.COMBAT_CONFIG.lightChain || [];
    var waterId = chain.length >= 3 ? chain[2].id : 'light3';
    var ang = this._facingAngle();
    if (this.combat.heavy) {
      // Estallido de fuego (Respiración de Fuego) delante del jugador.
      var fx = this.combat.facing;
      this.effects.spawnFireBurst(this.player.x + fx.x * (def.reach * 0.55), this.player.y + fx.y * (def.reach * 0.55), ang, 0);
    } else if (def.id === waterId) {
      // Onda de agua (Respiración de Agua) en arco delante del jugador.
      var reach = def.reach + (def.width || 0) / 2;
      this.effects.spawnWaterWave(this.player.x, this.player.y, ang, reach);
    }
  };

  RunScene.prototype._checkDeaths = function () {
    var cx = 0;
    var cy = 0;
    var died = false;
    var bossDied = false;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.hitSeq === this._lastSeq) continue;
      if (e.isDying() && e.deaths > (e._countedDeaths || 0)) {
        e._countedDeaths = e.deaths;
        died = true;
        if (e.isBoss) {
          bossDied = true;
          if (this.bossStats) this.bossStats.defeated = true;
        }
        cx = e.x;
        cy = e.y;
        this.effects.spawnDeath(e.x, e.y, e.cfg.palette);
        this.stats.kills++;
        // XP por demonio derrotado (dato en progressionConfig.enemyXp) con la mejora 'Ojo experto'
        // y las sinergias que multiplican xpMul. El modificador lo calcula Progression.
        var mods = this.progression.modifiers || this.progression.getModifiers();
        // XP escalada por el nivel del enemigo (día 14) si el enemigo la trae; si no, la base.
        var baseXp = (e.xp !== undefined) ? e.xp : this.progression.xpForEnemy(e.type);
        var xpMul = mods.xpMul > 0 ? mods.xpMul : 1;
        var xpGain = baseXp > 0 ? Math.max(1, Math.round(baseXp * xpMul)) : 0;
        if (xpGain > 0) {
          this.progression.addXp(xpGain);
          this.stats.xpEarned += xpGain;
        }
        // Curación al matar ('Sed de sangre' y sinergias): solo si el jugador sigue vivo.
        if (mods.killHeal > 0 && !this.combat.isDead()) this.combat.heal(mods.killHeal);
      }
    }
    if (died) {
      var fx = DS.COMBAT_CONFIG.effects || {};
      // Pausa breve del mundo y destello claro al matar.
      this.freezeMs = Math.max(this.freezeMs, fx.killPauseMs || 0);
      this.flashMs = Math.max(this.flashMs, fx.flashMs || 0);
      var killText = bossDied ? '¡JEFE DERROTADO!' : '¡DERROTADO!';
      this.banner = { text: killText, msLeft: 650, lifeMs: 650 };
    }
  };

  /** Registro del jefe (para pruebas y HUD): daño hecho, tiempo de combate, fases y si cayó. */
  RunScene.prototype.getBossInfo = function () {
    return this.bossStats;
  };

  /** Actualiza el registro del jefe con lo que lleva la entidad (daño, fases, tiempo). */
  RunScene.prototype._syncBossStats = function (dtMs) {
    var b = this.boss, s = this.bossStats;
    if (!b || !s) return;
    s.damageDealt = Math.round(b.damageTakenTotal || 0);
    s.phasesReached = Math.max(s.phasesReached, b.phasesReached || 1);
    if (b.deaths > 0) s.defeated = true;
    if (b.state !== 'mark' && b.state !== 'dead') s.combatTimeMs += dtMs;
  };

  RunScene.prototype._syncStats = function () {
    this.stats.parries = this.combat.parryCount;
    this.stats.maxCombo = this.combat.maxCombo;
  };

  RunScene.prototype._finish = function (outcome) {
    if (this.finished) return;
    this.finished = true;
    this.waveState = 'done';
    this._syncStats();
    this._syncBossStats(0);
    var sc = DS.SESSION_CONFIG;
    var milestone = sc.milestoneWave || sc.wavesCount || 10;
    var total = this.waves.length;
    var result = {
      outcome: outcome,
      stats: {
        timeMs: Math.round(this.stats.timeMs),
        hits: this.stats.hits,
        damageDealt: Math.round(this.stats.damageDealt),
        damageTaken: Math.round(this.stats.damageTaken),
        parries: this.stats.parries,
        maxCombo: this.stats.maxCombo,
        kills: this.stats.kills,
        xpEarned: Math.round(this.stats.xpEarned)
      },
      level: this.progression.level,
      xpEarned: Math.round(this.progression.totalXp),
      upgrades: this.progression.getPickedSummary(),
      synergies: this.progression.getActiveSynergies().map(function (s) { return { id: s.id, name: s.name, desc: s.desc }; }),
      // `wavesTotal` es el hito de la sesión (10), no un techo: la partida puede seguir más allá.
      wavesCleared: outcome === 'victory' ? Math.max(total, milestone) : this.waveIndex,
      wavesTotal: milestone,
      waveReached: this.waveIndex + 1,
      milestoneReached: !!this.milestoneReached || this.waveIndex >= milestone,
      // Personaje usado en la partida (día 16): { id, name }.
      character: (function (ch) { return ch ? { id: ch.id, name: ch.name } : null; })(this.getCharacter()),
      // Registro del jefe (día 15): null si la partida no llegó a verlo; si no, daño hecho,
      // tiempo de combate, fases alcanzadas y si se superó.
      boss: this.bossStats ? {
        id: this.bossStats.id,
        name: this.bossStats.name,
        level: this.bossStats.level,
        maxHp: this.bossStats.maxHp,
        defeated: !!this.bossStats.defeated,
        phasesReached: this.bossStats.phasesReached,
        damageDealt: Math.round(this.bossStats.damageDealt),
        combatTimeMs: Math.round(this.bossStats.combatTimeMs)
      } : null
    };
    if (typeof this.onFinish === 'function') this.onFinish(result);
  };

  RunScene.prototype.update = function (dt) {
    var dtMs = dt * 1000;
    var sc = DS.SESSION_CONFIG;
    this.time += dt;
    this._syncStats();

    if (this.waveState === 'done') {
      this.effects.update(dtMs);
      return;
    }

    // Elección de carta: el mundo se congela (no corre el tiempo ni los enemigos) hasta elegir.
    // Si el jugador ha muerto mientras elegía (no pasa en juego normal), se cierra la oferta y
    // sigue el flujo de derrota sin romperse.
    if (this.progression.isOffering()) {
      if (!this.combat.isDead()) {
        this.camera.follow(this.player.x, this.player.y, dt);
        return;
      }
      this.progression.cancelOffer();
      this._notifyOffer();
    }

    // Pausa breve al matar: el mundo se congela (jugador y enemigos), pero el feedback sigue.
    if (this.freezeMs > 0) {
      this.freezeMs = Math.max(0, this.freezeMs - dtMs);
      this.flashMs = Math.max(0, this.flashMs - dtMs);
      if (this.banner) {
        this.banner.msLeft -= dtMs;
        if (this.banner.msLeft <= 0) this.banner = null;
      }
      this.combat.update(dtMs, []);
      this.effects.update(dtMs);
      this.camera.follow(this.player.x, this.player.y, dt);
      return;
    }
    if (this.flashMs > 0) this.flashMs = Math.max(0, this.flashMs - dtMs);
    if (this.banner) {
      this.banner.msLeft -= dtMs;
      if (this.banner.msLeft <= 0) this.banner = null;
    }

    // Entrada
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

    // Hitstop del combate: se congela el mundo; solo corren los números flotantes.
    if (this.combat.hitstopMs > 0) {
      this.combat.update(dtMs, []);
      this.effects.update(dtMs);
      this.camera.follow(this.player.x, this.player.y, dt);
      return;
    }

    this.stats.timeMs += dtMs;

    // Aparición ordenada: una marca cada spawnTimer, dentro de la oleada actual.
    if (this.waveState === 'active') {
      var wave = this.waves[this.waveIndex];
      if (wave && this.spawnIndex < wave.enemies.length) {
        this.spawnTimer -= dtMs;
        if (this.spawnTimer <= 0) this._spawnFromQueue();
      }
    }

    // Defensa y ataques del jugador
    if (!this.combat.isDead()) {
      if (dodgePressed) this.combat.requestDodge(mv.x, mv.y);
      if (heavyPressed) this.combat.requestHeavy();
      if (attackPressed) this.combat.requestAttack();
      // Habilidades manuales (día 17): H1 (U), H2 (I) y ULT (O). Cada una gasta su enfriamiento.
      if (skill1Pressed) this.combat.requestSkill('h1');
      if (skill2Pressed) this.combat.requestSkill('h2');
      if (ultPressed) this.combat.requestSkill('ult');
      this.combat.setGuard(guardPressed, guardDown);
    }
    var factor = this.combat.getMoveFactor();
    if (this.combat.isDodging()) {
      var dv = this.combat.getDodgeVelocity();
      this.player.update(dt, 0, 0, this.arena, true, dv);
    } else if (this.combat.isCastingSkill()) {
      // La habilidad avanza hacia delante lo que dice su dato (`advancePx`).
      this.player.update(dt, 0, 0, this.arena, true, this.combat.getSkillVelocity());
    } else {
      this.player.update(dt, (this.combat.isDead() ? 0 : mv.x) * factor, (this.combat.isDead() ? 0 : mv.y) * factor, this.arena, this.combat.locksFacing());
    }

    // Estela de la katana: puntos durante la fase activa del golpe.
    if (this.combat.isAttacking() && this.combat.getPhase() === 'active') {
      this.trailAcc += dtMs;
      if (this.trailAcc >= 28) {
        this.trailAcc = 0;
        var def = this.combat.getAttack();
        var f = this.combat.facing;
        var angle = f.x > 0 ? 0 : (f.x < 0 ? Math.PI : (f.y > 0 ? Math.PI / 2 : -Math.PI / 2));
        this.effects.addTrail(this.player.x, this.player.y, angle, def.reach, def.arc, this.combat.heavy);
      }
    } else {
      this.trailAcc = 0;
    }

    // Enemigos: movimiento, avisos y ataques. El coordinador (día 12) reparte el turno de ataque
    // (uno a la vez), los huecos y el respiro, y las plazas de presión cuerpo a cuerpo.
    var playerAlive = !this.combat.isDead();
    if (this.coordinator) {
      this.coordinator.update(dtMs, this.enemies, this.player, playerAlive, this.waves[this.waveIndex], this.arena);
    }
    var incomingAll = [];
    var addsToSpawn = [];
    var addsAlive = 0;
    var liveCount = 0;
    for (var a0 = 0; a0 < this.enemies.length; a0++) {
      var ea = this.enemies[a0];
      if (ea.state === 'dead' || ea.state === 'dying') continue;
      liveCount++;
      if (ea.alive && !ea.isBoss) addsAlive++;
    }
    var maxEnemiesCfg = (sc.waveDirector && sc.waveDirector.maxEnemies) || 16;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      var plan = this.coordinator ? this.coordinator.getPlan(e) : null;
      var eopts = { canAttack: playerAlive && (!plan || plan.canAttack), allies: this.enemies };
      if (plan) {
        eopts.role = plan.role;
        eopts.waitX = plan.waitX;
        eopts.waitY = plan.waitY;
        eopts.standoff = plan.standoff;
      }
      if (e.isBoss) {
        eopts.addsAlive = addsAlive;
        eopts.addsBlocked = liveCount >= maxEnemiesCfg;
      }
      e.update(dt, this.arena, playerAlive ? this.player : null, eopts);
      if (e.pendingHits && e.pendingHits.length > 0) {
        for (var k = 0; k < e.pendingHits.length; k++) incomingAll.push(e.pendingHits[k]);
        e.pendingHits.length = 0;
      }
      // Adds menores del jefe (fase 2): se colocan después del bucle, con su marca.
      if (e.isBoss && e.pendingAdds && e.pendingAdds.length > 0) {
        for (var pa = 0; pa < e.pendingAdds.length; pa++) {
          if (liveCount + addsToSpawn.length < maxEnemiesCfg) addsToSpawn.push(e.pendingAdds[pa]);
        }
        e.pendingAdds.length = 0;
      }
    }
    for (var sa = 0; sa < addsToSpawn.length; sa++) {
      var apos = this.pickSpawnPosition();
      // Mismo nivel que la oleada: el add sale escalado como cualquier demonio.
      this.enemies.push(new DS.Enemy({ type: addsToSpawn[sa], x: apos.x, y: apos.y, level: (this.waves[this.waveIndex] && this.waves[this.waveIndex].number) || 1 }));
    }
    for (var h = 0; h < incomingAll.length; h++) {
      var hpBefore = this.combat.hp;
      var beforeDead = this.combat.isDead();
      this.combat.receiveHit(incomingAll[h]);
      if (!beforeDead) this.stats.damageTaken += Math.max(0, hpBefore - this.combat.hp);
    }

    // Objetivos del jugador: solo enemigos vivos (la marca y la muerte no reciben daño).
    var targets = [];
    for (var t = 0; t < this.enemies.length; t++) if (this.enemies[t].alive) targets.push(this.enemies[t]);
    this.combat.update(dtMs, targets);
    this._processSwingFx();
    this._processHits();
    this._checkDeaths();
    // El jefe cambia de fase al recibir daño (en `combat.update`): se anuncia aquí.
    if (this.boss && this.boss.phaseEventPending) {
      this.boss.phaseEventPending = false;
      if (this.bossStats) this.bossStats.phasesReached = 2;
      this.banner = { text: '¡FASE 2!', msLeft: 900, lifeMs: 900 };
    }
    this._syncBossStats(dtMs);
    this._syncStats();

    // Fuera los que ya terminaron su animación de muerte.
    for (var r = this.enemies.length - 1; r >= 0; r--) {
      if (this.enemies[r].state === 'dead') this.enemies.splice(r, 1);
    }

    this.camera.follow(this.player.x, this.player.y, dt);
    this.effects.update(dtMs);

    // --- Fin de oleada / descanso / victoria / derrota ---
    if (this.combat.isDead()) {
      if (this.waveState !== 'defeat') {
        this.waveState = 'defeat';
        this.finishTimer = sc.defeatDelayMs || 0;
      }
      this.finishTimer -= dtMs;
      if (this.finishTimer <= 0) this._finish('defeat');
      return;
    }

    if (this.waveState === 'active') {
      var curWave = this.waves[this.waveIndex];
      var allSpawned = this.spawnIndex >= curWave.enemies.length;
      var anyThreat = false;
      for (var q = 0; q < this.enemies.length; q++) {
        var est = this.enemies[q].state;
        if (est === 'mark' || est === 'idle' || est === 'telegraph' || est === 'active' || est === 'recovery' || est === 'stunned') {
          anyThreat = true;
          break;
        }
      }
      if (allSpawned && !anyThreat) {
        // Partida sin techo (día 14): ninguna oleada cierra la partida. Cada oleada despejada
        // da su descanso y su curación (los pone el director) y el director sigue con la
        // siguiente. La oleada-hito (10) se anuncia como hito y la partida continúa.
        var milestoneWave = sc.milestoneWave || sc.wavesCount || 10;
        var isMilestone = !!curWave && curWave.number === milestoneWave;
        if (isMilestone) this.milestoneReached = true;
        var breakMs = (curWave && curWave.breakMs !== undefined) ? curWave.breakMs : (sc.waveBreakMs || 0);
        var baseHeal = (curWave && curWave.clearHeal !== undefined) ? curWave.clearHeal : (sc.waveClearHeal || 0);
        this.waveState = 'break';
        this.breakTimer = breakMs;
        // Respiro entre oleadas: curación de la oleada + lo que sumen las mejoras ('Segundo
        // aliento'). El modificador de Progression parte de la curación base de sesión, así
        // que el extra es su diferencia con esa base.
        var mods = this.progression.modifiers;
        var healBonus = (mods && mods.waveHeal !== undefined) ? Math.max(0, mods.waveHeal - (sc.waveClearHeal || 0)) : 0;
        this.combat.heal(baseHeal + healBonus);
        this.banner = { text: isMilestone ? '¡HITO! LA NOCHE SIGUE' : '¡OLEADA DESPEJADA!', msLeft: breakMs, lifeMs: breakMs };
      }
    } else if (this.waveState === 'break') {
      this.breakTimer -= dtMs;
      if (this.breakTimer <= 0) {
        this.waveIndex++;
        this._ensureWaves(this.waveIndex + 1); // el director no se queda sin oleadas
        this.spawnIndex = 0;
        this.spawnTimer = 0;
        this.waveState = 'active';
        this._startWave();
      }
    }

    // Subida de nivel: abrir la oferta de 3 cartas al final del frame (si no hemos terminado
    // ni muerto). Mientras hay oferta, los updates siguientes quedan congelados al principio.
    if (!this.finished && !this.combat.isDead()) this._checkLevelUpOffer();
  };

  /** Objetivo del HUD: el jefe mientras esté en juego (también en su marca); si no, el
      enemigo más cercano. */
  RunScene.prototype.getFocusEnemy = function () {
    if (this.boss && this.boss.state !== 'dying' && this.boss.state !== 'dead') return this.boss;
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      var dx = e.x - this.player.x;
      var dy = e.y - this.player.y;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  };

  /** Texto de oleada para el HUD. */
  RunScene.prototype.getWaveLabel = function () {
    var sc = DS.SESSION_CONFIG;
    var milestone = sc.milestoneWave || sc.wavesCount || 10;
    var n = this.waveIndex + 1;
    // Hasta el hito: «Oleada n/10». Más allá no hay techo: «Oleada 11 · sin techo».
    var label = n <= milestone ? 'Oleada ' + n + '/' + milestone : 'Oleada ' + n + ' · sin techo';
    if (this.waveState === 'break') return label + ' · despejada';
    var wave = this.waves[this.waveIndex];
    if (wave && wave.boss && DS.Boss) label += ' · JEFE';
    return label;
  };

  RunScene.prototype.getAliveCount = function () {
    var n = 0;
    for (var i = 0; i < this.enemies.length; i++) if (this.enemies[i].alive) n++;
    return n;
  };

  RunScene.prototype._drawDebug = function (ctx) {
    var origin = this.camera.getOrigin();
    function outline(rect, color) {
      if (!rect) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(rect.x) - origin.x + 0.5, Math.round(rect.y) - origin.y + 0.5, Math.round(rect.w), Math.round(rect.h));
    }
    outline(this.player.getHitbox(), this.combat.isInvulnerable() ? '#ffffff' : '#7dffb0');
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      outline(e.getHurtbox(), '#6fb7ff');
      // Depuración de IA (día 11): estado, intención y tiempo de reacción acumulado.
      ctx.save();
      ctx.fillStyle = '#ffd75a';
      ctx.font = '6px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(e.state + '/' + (e.intent || '') + (e.waiting ? ' w' : '') + ' v' + Math.round(e.trackMs || 0), Math.round(e.x) - origin.x + 10, Math.round(e.y) - origin.y - 8);
      ctx.restore();
      if (e.state === 'telegraph' || e.state === 'active') {
        var box = typeof e.getAttackHitbox === 'function'
          ? e.getAttackHitbox()
          : DS.CombatSystem.computeHitbox(e.x, e.y, e.attackDir, { reach: e.cfg.reach, width: e.cfg.width });
        outline(box, e.state === 'active' ? '#ff5a6e' : '#ffb454');
      }
    }
    var phase = this.combat.getPhase();
    if (phase !== 'idle') {
      outline(this.combat.getHitbox(), phase === 'active' ? '#ff5a6e' : (phase === 'startup' ? '#ffd75a' : '#9c8fb5'));
    }
    if (this.combat.isCastingSkill()) {
      outline(this.combat.getHitbox(), this.combat.getSkillPhase() === 'active' ? '#ff5a6e' : '#ffd75a');
    }
    ctx.save();
    ctx.fillStyle = '#f3ead9';
          ctx.font = '6px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('DEBUG [H] estado: ' + this.combat.getState() + ' oleada: ' + this.waveState + ' enemigos: ' + this.enemies.length, 8, 28);
    var ci = this.coordinator ? this.coordinator.getInfo() : null;
    if (ci) {
      ctx.fillText('turno: ' + ci.turn + ' respiro:' + ci.breathMsLeft + ' hueco:' + ci.turnGapLeftMs + ' plazas:' + ci.engaged + '/' + ci.maxMelee + ' espera:' + ci.waiting + ' ataques:' + ci.attacksTotal + ' respiros:' + ci.breaths, 8, 36);
    }
    ctx.restore();
  };

  RunScene.prototype.render = function (ctx) {
    var CONFIG = DS.CONFIG;
    var a = this.arena;
    var view = this.camera.getVisibleRect();
    var origin = this.camera.getOrigin();
    var tile = a.tile;
    var i;

    // Fondo exterior
    ctx.fillStyle = '#07060c';
    ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);

    // Suelo embaldosado (solo las celdas visibles)
    var startCol = Math.floor(Math.max(0, view.left) / tile);
    var endCol = Math.ceil(Math.min(a.width, view.right) / tile);
    var startRow = Math.floor(Math.max(0, view.top) / tile);
    var endRow = Math.ceil(Math.min(a.height, view.bottom) / tile);
    for (var row = startRow; row < endRow; row++) {
      for (var col = startCol; col < endCol; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#1b1828' : '#181523';
        ctx.fillRect(col * tile - origin.x, row * tile - origin.y, tile, tile);
      }
    }
    ctx.fillStyle = '#221e33';
    var cy = Math.floor(a.height / 2) - origin.y;
    var cx = Math.floor(a.width / 2) - origin.x;
    ctx.fillRect(0, cy, CONFIG.logicalWidth, 1);
    ctx.fillRect(cx, 0, 1, CONFIG.logicalHeight);

    // Muros
    var w = a.wall;
    ctx.fillStyle = '#3a2f52';
    ctx.fillRect(-origin.x, -origin.y, a.width, w);
    ctx.fillRect(-origin.x, a.height - w - origin.y, a.width, w);
    ctx.fillRect(-origin.x, -origin.y, w, a.height);
    ctx.fillRect(a.width - w - origin.x, -origin.y, w, a.height);
    ctx.fillStyle = '#57457a';
    ctx.fillRect(-origin.x, -origin.y + w - 2, a.width, 2);
    ctx.fillRect(-origin.x, a.height - w - origin.y, a.width, 2);
    ctx.fillRect(-origin.x + w - 2, -origin.y, 2, a.height);
    ctx.fillRect(a.width - w - origin.x, -origin.y, 2, a.height);

    // Enemigos: primero las marcas del suelo, luego los cuerpos.
    for (i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].state === 'mark') this.enemies[i].draw(ctx, origin);
    }
    for (i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].state !== 'mark') this.enemies[i].draw(ctx, origin);
    }

    this.player.draw(ctx, origin);
    // Defensa, corte y habilidad del jugador: se reutilizan los dibujos de la escena de arena.
    if (DS.ArenaScene) {
      DS.ArenaScene.prototype._drawDefense.call(this, ctx);
      DS.ArenaScene.prototype._drawAttack.call(this, ctx);
      DS.ArenaScene.prototype._drawSkill.call(this, ctx);
    }
    // Efectos del slice: estela de katana, ondas de agua/fuego y partículas.
    this.effects.draw(ctx, origin);

    if (DS.ArenaScene) {
      DS.ArenaScene.prototype._drawDamageNumbers.call(this, ctx);
      DS.ArenaScene.prototype._drawFeedback.call(this, ctx);
    }

    // Aviso central de muerte / oleada despejada.
    if (this.banner) {
      var bk = this.banner.lifeMs > 0 ? this.banner.msLeft / this.banner.lifeMs : 0;
      ctx.save();
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = Math.max(0, Math.min(1, bk * 1.6));
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(11, 10, 18, 0.9)';
      ctx.strokeText(this.banner.text, CONFIG.logicalWidth / 2, 70);
      ctx.fillStyle = '#ffd75a';
      ctx.fillText(this.banner.text, CONFIG.logicalWidth / 2, 70);
      ctx.restore();
    }

    // Destello claro al derrotar a un enemigo.
    if (this.flashMs > 0) {
      var fx = DS.COMBAT_CONFIG.effects || {};
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.flashMs / (fx.flashMs || 90)) * 0.32;
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);
      ctx.restore();
    }

    if (this.debugHitboxes) this._drawDebug(ctx);
  };

  DS.RunScene = RunScene;
})(typeof window !== 'undefined' ? window : globalThis);
