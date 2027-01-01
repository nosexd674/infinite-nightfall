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
   escena solo consume los datos del jefe y registra su daño, tiempo y fases para el resultado.
   Día 21: la escena sirve para los dos modos de DS.MODE_CONFIG. «Supervivencia infinita»
   (por defecto) es la partida sin techo de siempre; «Arcade» son 5 rondas con la misma curva y
   semilla (mismos demonios en las rondas 1-4) y el Demonio de la mano como jefe final en la
   ronda 5: al superarla, la partida termina con victoria; si caes antes, con derrota. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});
  var EMPTY_EVENTS = {};

  function RunScene(deps) {
    deps = deps || {};
    var CONFIG = DS.CONFIG;
    this.input = deps.input || null;
    this.camera = deps.camera || new DS.Camera({ viewW: CONFIG.logicalWidth, viewH: CONFIG.logicalHeight });
    this.player = deps.player || new DS.Player(CONFIG.player);
    // Arena (día 18): datos de DS.ARENA_CONFIG; por defecto el patio de siempre. La escena la
    // resuelve en `enter()` con `DS.Arena.resolve(this.arenaId)` (así un id desconocido cae al patio).
    this.arenaId = (DS.Arena && DS.Arena.resolve) ? DS.Arena.resolve(deps.arena).id : 'patio';
    this.arena = (DS.Arena && DS.Arena.resolve) ? DS.Arena.resolve(this.arenaId) : CONFIG.arena;
    // Eventos temporales de la oleada (día 18): schedule por oleada y evento en curso.
    this.eventSchedule = {};
    this.eventState = null;
    this.eventsSeen = [];
    this.combat = deps.combat || new DS.CombatSystem(this.player, DS.COMBAT_CONFIG);
    this.effects = deps.effects || new DS.Effects(DS.COMBAT_CONFIG.effects);
    this.progression = deps.progression || new DS.Progression();
    this.onFinish = deps.onFinish || null;
    this.onOfferChange = deps.onOfferChange || null; // avisa a la interfaz: oferta de cartas o null
    // Coordinación entre enemigos (día 12): turnos de ataque, respiro y plazas de presión.
    this.coordinator = deps.coordinator || (DS.Coordinator ? new DS.Coordinator(DS.SESSION_CONFIG.coordination) : null);
    // Director de oleadas (día 13): genera las oleadas de la sesión a partir de la semilla y la
    // curva de datos. La escena no tiene valores mágicos de oleadas: todo sale de `this.waves`.
    // Modo de juego (día 21): 'survival' (sin techo, el de siempre) o 'arcade' (5 rondas con
    // jefe final). Los datos están en DS.MODE_CONFIG (modeConfig.js); un id desconocido cae a
    // supervivencia, así que sin modo la escena se comporta exactamente como antes.
    this.modeId = (DS.ModeConfig && DS.ModeConfig.resolve) ? DS.ModeConfig.resolve(deps.mode).id : 'survival';
    this.mode = DS.ModeConfig ? DS.ModeConfig.resolve(this.modeId) : null;
    this._directorDeps = deps.director || null;
    this.director = deps.director || (DS.WaveDirector ? new DS.WaveDirector(this._directorConfig()) : null);
    this.waves = [];
    this.boss = null;        // jefe de la oleada en curso (también está en `this.enemies`)
    this.bossStats = null;   // registro del jefe: daño, tiempo, fases y si se superó
    // Personaje (día 16): id de DS.CHARACTER_CONFIG. La escena solo lo pasa a
    // DS.Characters.applyTo; no tiene valores mágicos de personaje.
    this.characterId = (DS.Characters && DS.Characters.resolve)
      ? DS.Characters.resolve(deps.character)
      : ((DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.defaultId) || 'tanjiro');
    this.styleId = '';
    this.debugHitboxes = false;
    this.time = 0;
    // Día 27: listas y objetos de trabajo reutilizados en cada `update` (menos basura por fotograma).
    this._incoming = [];
    this._addsToSpawn = [];
    this._targets = [];
    this._eopts = [];
    this.startWave = 1;
    this._init();
  }

  /** Elige el personaje de la próxima partida (id de DS.CHARACTER_CONFIG). */
  RunScene.prototype.setCharacter = function (id) {
    if (DS.Characters && DS.Characters.resolve) this.characterId = DS.Characters.resolve(id);
    if (this.styleId && !(DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.characterId, this.styleId))) this.styleId = '';
    return this.getCharacter();
  };

  /** Elige el estilo alternativo del personaje actual ('' = base; desconocido = base). */
  RunScene.prototype.setStyle = function (id) {
    this.styleId = (id && DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.characterId, id)) ? id : '';
    return this.styleId;
  };

  /** Personaje configurado (datos completos) o null. */
  RunScene.prototype.getCharacter = function () {
    return DS.Characters ? DS.Characters.get(this.characterId) : null;
  };

  /** Elige la arena de la próxima partida (id de DS.ARENA_CONFIG; desconocido = patio). */
  RunScene.prototype.setArena = function (id) {
    if (DS.Arena && DS.Arena.has(id)) this.arenaId = id;
    this.arena = DS.Arena ? DS.Arena.resolve(this.arenaId) : this.arena;
    return this.getArena();
  };

  /** Arena activa (datos completos). */
  RunScene.prototype.getArena = function () {
    return this.arena;
  };

  /** Elige el modo de la próxima partida (día 21): 'survival' (sin techo) o 'arcade'. Un id
      desconocido cae a supervivencia. Rehace el director del modo si no se inyectó uno. */
  RunScene.prototype.setMode = function (id) {
    if (DS.ModeConfig) {
      this.modeId = DS.ModeConfig.resolve(id).id;
      this.mode = DS.ModeConfig.resolve(this.modeId);
    }
    if (!this._directorDeps && DS.WaveDirector) this.director = new DS.WaveDirector(this._directorConfig());
    return this.getMode();
  };

  /** Oleada inicial de Práctica (día 50): 1, 5, 10, 15 o 20; en otros modos se ignora. */
  RunScene.prototype.setStartWave = function (wave) {
    var n = Math.floor(Number(wave));
    this.startWave = (n > 0) ? n : 1;
    return this.startWave;
  };

  RunScene.prototype._initialWave = function () {
    var sw = (this.mode && this.mode.practice) ? this.startWave : 1;
    if (!(sw > 1) || !this.mode.startWaves || this.mode.startWaves.indexOf(sw) < 0) return 1;
    return sw;
  };

  /** Modo activo (datos completos de DS.MODE_CONFIG) o null. */
  RunScene.prototype.getMode = function () {
    return this.mode || null;
  };

  /** Configuración del director del modo activo (ver DS.ModeConfig.directorConfig). */
  RunScene.prototype._directorConfig = function () {
    if (DS.ModeConfig && DS.ModeConfig.directorConfig) return DS.ModeConfig.directorConfig(this.modeId);
    return DS.SESSION_CONFIG.waveDirector;
  };

  /** Oleada-hito del modo: 10 en supervivencia; 0 en arcade (no tiene hito del 10). */
  RunScene.prototype.getMilestoneWave = function () {
    if (this.mode) return this.mode.milestoneWave || 0;
    var sc = DS.SESSION_CONFIG;
    return sc.milestoneWave || sc.wavesCount || 10;
  };

  /** Plan de eventos por oleada (determinista; ver DS.Arena.planEvents). */
  RunScene.prototype._eventPlan = function () {
    var cfg = DS.ARENA_CONFIG && DS.ARENA_CONFIG.events;
    if (!cfg || !DS.Arena) return {};
    // Modo con evento propio (día 44): Cacería lleva la brasa viva en todas sus rondas.
    if (this.mode && this.mode.event) {
      var out = {}, maxW = Math.max(60, (this.waves.length || 0) + 30);
      for (var e = 1; e <= maxW; e++) out[e] = this.mode.event;
      return out;
    }
    // El plan de eventos sigue al director del modo (en arcade, el jefe final es la ronda 5).
    var wd = (this.director && this.director.cfg) ? this.director.cfg : (DS.SESSION_CONFIG.waveDirector || {});
    var bossFrom = wd.bossFromWave || 0;
    var bossEvery = wd.bossEvery || 10;
    var isBoss = function (n) { return bossFrom > 0 && n >= bossFrom && ((n - bossFrom) % bossEvery) === 0; };
    return DS.Arena.planEvents(cfg, Math.max(60, (this.waves.length || 0) + 30), isBoss);
  };

  /** Evento temporal en curso para el HUD y las pruebas: { id, name, short, desc, color, phase,
      msLeft, totalMs } o null. */
  RunScene.prototype.getEventInfo = function () {
    var e = this.eventState;
    if (!e) return null;
    return {
      id: e.id, name: e.name, short: e.short, desc: e.desc, color: e.color,
      phase: e.phase, msLeft: Math.max(0, Math.round(e.msLeft)), totalMs: Math.round(e.totalMs)
    };
  };

  /** ¿Qué evento le toca a esta oleada? null si ninguna. Día 34: las oleadas con formación
      tardía traen su propio modificador (`wave.event`), que manda sobre el plan temprano. */
  RunScene.prototype.getEventForWave = function (number) {
    var wave = (this.waves && this.waves[number - 1]) || null;
    var id = (wave && wave.event) || (this.eventSchedule && this.eventSchedule[number]) || null;
    if (!id) return null;
    var cfg = DS.ARENA_CONFIG && DS.ARENA_CONFIG.events;
    return (cfg && cfg.modifiers && cfg.modifiers[id]) || null;
  };

  /** Activa (o limpia) el evento de la oleada que empieza, con su aviso de `warnMs`. */
  RunScene.prototype._startEventForWave = function (wave) {
    this.eventState = null;
    if (!wave) return null;
    var mod = this.getEventForWave(wave.number);
    if (!mod) return null;
    var warn = (DS.ARENA_CONFIG.events.warnMs || 0);
    this.eventState = {
      id: mod.id, name: mod.name, short: mod.short, desc: mod.desc, color: mod.color,
      effects: mod.effects || {}, phase: warn > 0 ? 'warn' : 'active', msLeft: warn, totalMs: warn
    };
    if (this.eventsSeen.indexOf(mod.id) === -1) this.eventsSeen.push(mod.id);
    if (warn > 0) this.banner = { text: 'EVENTO: ' + mod.name.toUpperCase(), msLeft: warn, lifeMs: warn };
    return this.eventState;
  };

  /** Reloj del evento: el aviso pasa a activo cuando termina `warnMs`. El evento dura lo que
      dure su oleada (la siguiente oleada lo sustituye o lo limpia). */
  RunScene.prototype._updateEvent = function (dtMs) {
    var e = this.eventState;
    if (!e || e.phase !== 'warn') return;
    e.msLeft -= dtMs;
    if (e.msLeft <= 0) {
      e.msLeft = 0;
      e.phase = 'active';
    }
  };

  /** Efectos activos del evento (vacío durante el aviso o sin evento). */
  RunScene.prototype._eventEffects = function () {
    var e = this.eventState;
    return (e && e.phase === 'active' && e.effects) ? e.effects : EMPTY_EVENTS;
  };

  /** Viento (evento): empuja a jugador y demonios en +x; la colisión de la arena lo frena. */
  RunScene.prototype._applyWind = function (dt, pushX) {
    if (!(pushX > 0)) return;
    var dx = pushX * dt;
    var list = [this.player];
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive && !this.enemies[i].isBoss) list.push(this.enemies[i]);
    }
    for (var k = 0; k < list.length; k++) {
      var ent = list[k];
      var ox = ent.x, oy = ent.y;
      ent.x += dx;
      if (DS.Arena && this.arena) DS.Arena.resolveMove(ent, ox, oy, this.arena);
      else if (this.arena) ent.x = Math.min(this.arena.width - (this.arena.wall || 0) - (ent.halfW || 0), ent.x);
    }
  };

  RunScene.prototype._init = function () {
    var sc = DS.SESSION_CONFIG;
    this.enemies = [];
    this.boss = null;
    this.bossStats = null;
    var swInit = this._initialWave();
    this.waves = this.director ? (swInit > 1 ? this.director.generate(undefined, swInit) : this.director.generate()) : DS.SESSION_CONFIG.waves.slice();
    this.waveIndex = Math.min(swInit - 1, Math.max(0, this.waves.length - 1));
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
    this.stats = { timeMs: 0, hits: 0, damageDealt: 0, damageTaken: 0, parries: 0, maxCombo: 0, kills: 0, eliteKills: 0, xpEarned: 0 };
    this._lastSeq = 0;
    this._prevPhase = 'idle';
    this._swingDone = '';
    this._swingKey = '';
    this._playerHpBefore = this.combat ? this.combat.hp : 0;
    this._start = { x: sc.start.x, y: sc.start.y };
    this.eventSchedule = this._eventPlan();
    this.eventState = null;
    this.eventsSeen = [];
  };

  RunScene.prototype.enter = function () {
    var sc = DS.SESSION_CONFIG;
    // Modo (día 21): se resuelve otra vez por si setMode cambió antes de entrar; el director
    // del modo sustituye al de sesión (supervivencia: la misma configuración de sesión).
    this.mode = DS.ModeConfig ? DS.ModeConfig.resolve(this.modeId) : null;
    // Modo con arena propia (día 44): Cacería se juega siempre en su santuario.
    if (this.mode && this.mode.arena && DS.Arena && DS.Arena.has(this.mode.arena)) this.arenaId = this.mode.arena;
    // Arena (día 18): se resuelve aquí otra vez (setArena pudo cambiar antes de entrar).
    this.arena = DS.Arena ? DS.Arena.resolve(this.arenaId) : this.arena;
    if (!this._directorDeps && DS.WaveDirector) this.director = new DS.WaveDirector(this._directorConfig());
    var a = this.arena;
    this.time = 0;
    this.debugHitboxes = false;
    this.player.reset(sc.start.x, sc.start.y);
    this.combat.reset();
    this.combat.setLethal(!(this.mode && this.mode.practice)); // Práctica: los demonios no matan (día 49)
    this.effects.reset();
    this._prevHp = this.combat ? this.combat.hp : 0;
    this._prevParry = this.combat ? (this.combat.parryCount || 0) : 0;
    // Audio (día 24): estado anterior para avisar de cada acción una sola vez.
    this._prevCombatState = 'idle';
    this._prevOffering = false;
    if (this.player && this.player.setAnim) this.player.setAnim('idle', 0);
    this.enemies = [];
    this.boss = null;
    this.bossStats = null;
    var swEnter = this._initialWave();
    this.waves = this.director ? (swEnter > 1 ? this.director.generate(undefined, swEnter) : this.director.generate()) : DS.SESSION_CONFIG.waves.slice();
    this.waveIndex = Math.min(swEnter - 1, Math.max(0, this.waves.length - 1));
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
    this.stats = { timeMs: 0, hits: 0, damageDealt: 0, damageTaken: 0, parries: 0, maxCombo: 0, kills: 0, eliteKills: 0, xpEarned: 0 };
    this._prevPhase = 'idle';
    this._swingDone = '';
    this._swingKey = '';
    this._playerHpBefore = this.combat.hp;
    this._start = { x: sc.start.x, y: sc.start.y };
    this.eventSchedule = this._eventPlan();
    this.eventState = null;
    this.eventsSeen = [];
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
    this._startEventForWave(wave);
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
    if (this.progression && typeof this.progression.setStyle === 'function') this.progression.setStyle(this.styleId);
    if (DS.Characters) DS.Characters.applyTo(this.combat, this.player, this.characterId, this.progression, this.styleId);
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
    // Día 28 (QA BUG-11): una pulsación de ataque/esquiva/habilidad hecha justo antes de elegir
    // (mientras la oferta estaba abierta) no debe salir como acción al reanudar la partida.
    if (this.input && typeof this.input.clearPressed === 'function') this.input.clearPressed();
    // Día 26: la oferta se cerró; si queda otra subida pendiente, la siguiente oferta avisará
    // con su propio «level» (marca reiniciada).
    this._prevOffering = false;
    // Único punto de aplicación de los efectos de las mejoras y del personaje.
    this._applyBuild();
    // Día 32 (QA BUG-07): las cartas de relleno curan al elegirlas (no tocan los modificadores).
    if (chosen.heal > 0 && !this.combat.isDead()) this.combat.heal(chosen.heal);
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
    // La arena activa (día 18) trae sus propios puntos candidatos; si no, los de sesión.
    var positions = (this.arena && this.arena.spawnPositions && this.arena.spawnPositions.length)
      ? this.arena.spawnPositions : sp.positions;
    var best = null;
    var bestD = -1;
    for (var i = 0; i < positions.length; i++) {
      var px = positions[i][0];
      var py = positions[i][1];
      // Nunca una marca dentro de una columna ni de un muro (día 18).
      if (DS.Arena && this.arena) {
        if (!DS.Arena.insideWalls(this.arena, px, py)) continue;
        if (DS.Arena.collides(this.arena, px, py, 10, 10)) continue;
      }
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
    if (best) return best;
    // Sin candidato libre: el centro del jugador si está libre; si no, el centro de la arena.
    if (!DS.Arena || !this.arena || !DS.Arena.collides(this.arena, this.player.x, this.player.y, 12, 12)) {
      return { x: this.player.x, y: this.player.y };
    }
    return { x: (this.arena.width || 768) / 2, y: (this.arena.height || 432) / 2 };
  };

  RunScene.prototype._spawnFromQueue = function () {
    var wave = this.waves[this.waveIndex];
    if (!wave || this.spawnIndex >= wave.enemies.length) return null;
    var index = this.spawnIndex;
    var type = wave.enemies[index];
    this.spawnIndex++;
    var pos = this.pickSpawnPosition();
    // Nivel de la partida = número de oleada: el enemigo sale escalado de DS.LevelScaling.
    // Día 19: si el índice está en `wave.elites`, sale como variante élite (más vida, daño y XP).
    var isElite = !!(wave.elites && wave.elites.indexOf(index) !== -1);
    var enemy = new DS.Enemy({ type: type, x: pos.x, y: pos.y, level: wave.number, elite: isElite });
    this.enemies.push(enemy);
    // Siguiente marca: cuando este haya aparecido más el margen de la oleada. Día 34: en las
    // oleadas con `pulse` (formación tardía), desde la segunda acometida el hueco se multiplica
    // por `gapMul` (el ritmo se acelera y se avisa una vez con el cartel).
    var markMs = (DS.ENEMY_CONFIG.shared && DS.ENEMY_CONFIG.shared.spawnMarkMs) || 0;
    var gap = wave.spawnGapMs || 0;
    if (wave.pulse) {
      if (index === wave.pulse.at) {
        this.banner = { text: '¡SEGUNDA ACOMETIDA!', msLeft: 900, lifeMs: 900 };
      }
      if (this.spawnIndex > wave.pulse.at) gap = gap * (wave.pulse.gapMul || 1);
    }
    this.spawnTimer = markMs + Math.round(gap);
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
    if (this.mode && this.mode.endless === false) return; // arcade: 5 rondas y fin (día 21)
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
      if (DS.Audio) DS.Audio.play(heavyHit ? 'hitHeavy' : 'hit');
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
    if (DS.Audio) DS.Audio.play(this.combat.heavy ? 'attackHeavy' : 'attackLight');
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
        if (DS.Audio) DS.Audio.play('enemyDeath');
        this.stats.kills++;
        if (e.elite) this.stats.eliteKills++; // día 19: élites derrotadas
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
    var mode = this.mode || (DS.ModeConfig ? DS.ModeConfig.resolve('survival') : null);
    var endless = !mode || mode.endless !== false;
    var milestone = this.getMilestoneWave();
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
        eliteKills: this.stats.eliteKills,
        xpEarned: Math.round(this.stats.xpEarned)
      },
      level: this.progression.level,
      xpEarned: Math.round(this.progression.totalXp),
      upgrades: this.progression.getPickedSummary(),
      synergies: this.progression.getActiveSynergies().map(function (s) { return { id: s.id, name: s.name, desc: s.desc }; }),
      // Modo de juego (día 21): { id, name, kind }. En supervivencia `wavesTotal` es el hito
      // (10), no un techo: la partida puede seguir más allá. En arcade es el total de rondas (5)
      // y la victoria cierra la partida.
      mode: mode ? { id: mode.id, name: mode.name, kind: mode.kind } : null,
      wavesCleared: outcome === 'victory' ? (endless ? Math.max(total, milestone) : total) : this.waveIndex,
      wavesTotal: endless ? milestone : (mode.waves || total),
      waveReached: this.waveIndex + 1,
      milestoneReached: endless ? (!!this.milestoneReached || this.waveIndex >= milestone) : false,
      // Personaje usado en la partida (día 16): { id, name }.
      character: (function (ch) { return ch ? { id: ch.id, name: ch.name } : null; })(this.getCharacter()),
      // Arena usada (día 18): { id, name } y modificadores/eventos que se vieron.
      arena: this.arena ? { id: this.arena.id, name: this.arena.name } : null,
      events: this.eventsSeen.slice(),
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
        if (!this._prevOffering) {
          this._prevOffering = true;
          if (DS.Audio) DS.Audio.play('level');
        }
        // Día 26 (QA S2): el aviso de nivel/mejora suena aquí, al abrirse la oferta. Antes vivía
        // después del combate y esta salida temprana lo saltaba: la carta salía en silencio.
        // Día 28 (QA BUG-11): con la oferta abierta el mundo está congelado; las pulsaciones de
        // combate que lleguen ahora se descartan para que el personaje no ataque al cerrarla.
        if (this.input && typeof this.input.consumePressed === 'function') {
          this.input.consumePressed('attackLight');
          this.input.consumePressed('attackHeavy');
          this.input.consumePressed('dodge');
          this.input.consumePressed('guard');
          this.input.consumePressed('skill1');
          this.input.consumePressed('skill2');
          this.input.consumePressed('ultimate');
        }
        this.camera.follow(this.player.x, this.player.y, dt);
        return;
      }
      this.progression.cancelOffer();
      this._prevOffering = false;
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

    // Evento temporal (día 18): el aviso pasa a activo al cumplir su warnMs.
    this._updateEvent(dtMs);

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
    var pOldX = this.player.x, pOldY = this.player.y;
    if (this.combat.isDodging()) {
      var dv = this.combat.getDodgeVelocity();
      this.player.update(dt, 0, 0, this.arena, true, dv);
    } else if (this.combat.isCastingSkill()) {
      // La habilidad avanza hacia delante lo que dice su dato (`advancePx`).
      this.player.update(dt, 0, 0, this.arena, true, this.combat.getSkillVelocity());
    } else {
      this.player.update(dt, (this.combat.isDead() ? 0 : mv.x) * factor, (this.combat.isDead() ? 0 : mv.y) * factor, this.arena, this.combat.locksFacing());
    }
    // Columnas de la arena (día 18): el jugador no las atraviesa (desliza a lo largo de ellas).
    if (DS.Arena && this.arena) DS.Arena.resolveMove(this.player, pOldX, pOldY, this.arena);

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
    // Día 19: el demonio de apoyo elige a qué aliado herido curar antes de repartir el turno
    // (solo posiciones y vida; no lee entradas). Si no hay a quién curar, no pide turno.
    for (var su = 0; su < this.enemies.length; su++) {
      var sup = this.enemies[su];
      if (sup.cfg && sup.cfg.support && typeof sup.refreshSupportIntent === 'function') sup.refreshSupportIntent(this.enemies);
    }
    if (this.coordinator) {
      this.coordinator.update(dtMs, this.enemies, this.player, playerAlive, this.waves[this.waveIndex], this.arena);
    }
    var incomingAll = this._incoming;
    var addsToSpawn = this._addsToSpawn;
    incomingAll.length = 0;
    addsToSpawn.length = 0;
    var addsAlive = 0;
    var liveCount = 0;
    var evFx = this._eventEffects();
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
      var eopts = this._eopts[i] || (this._eopts[i] = {});
      eopts.canAttack = playerAlive && (!plan || plan.canAttack);
      eopts.allies = this.enemies;
      eopts.role = plan ? plan.role : undefined;
      eopts.waitX = plan ? plan.waitX : undefined;
      eopts.waitY = plan ? plan.waitY : undefined;
      eopts.standoff = plan ? plan.standoff : undefined;
      if (e.isBoss) {
        eopts.addsAlive = addsAlive;
        eopts.addsBlocked = liveCount >= maxEnemiesCfg;
      } else {
        eopts.addsAlive = undefined;
        eopts.addsBlocked = undefined;
      }
      // Evento temporal (día 18): vista y velocidad de los demonios (no del jefe); avisos intactos.
      if (!e.isBoss) {
        e.viewMul = evFx.enemyViewMul || 1;
        e.speedMul = evFx.enemySpeedMul || 1;
      }
      var eOldX = e.x, eOldY = e.y;
      var eWasState = e.state;
      e.update(dt, this.arena, playerAlive ? this.player : null, eopts);
      // Aviso de ataque enemigo (día 24): un pitido al entrar en el aviso.
      if (e.state === 'telegraph' && eWasState !== 'telegraph' && DS.Audio) DS.Audio.play('telegraph');
      // Columnas de la arena (día 18): los demonios tampoco las atraviesan.
      if (DS.Arena && this.arena && !e.isBoss) DS.Arena.resolveMove(e, eOldX, eOldY, this.arena);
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
    // Viento (evento): empuje suave hacia la derecha, frenado por muros y columnas.
    this._applyWind(dt, evFx.pushX || 0);
    for (var h = 0; h < incomingAll.length; h++) {
      var hpBefore = this.combat.hp;
      var beforeDead = this.combat.isDead();
      this.combat.receiveHit(incomingAll[h]);
      if (!beforeDead) this.stats.damageTaken += Math.max(0, hpBefore - this.combat.hp);
    }

    // Objetivos del jugador: solo enemigos vivos (la marca y la muerte no reciben daño).
    var targets = this._targets;
    targets.length = 0;
    for (var t = 0; t < this.enemies.length; t++) if (this.enemies[t].alive) targets.push(this.enemies[t]);
    this.combat.update(dtMs, targets);
    // Día 23: gesto de daño, destello del parry y animación del sprite del jugador.
    if (this.combat.hp < this._prevHp && this.player.notifyHurt) this.player.notifyHurt();
    if (this.combat.hp < this._prevHp && DS.Audio) DS.Audio.play('hurt');
    this._prevHp = this.combat.hp;
    if ((this.combat.parryCount || 0) > this._prevParry) {
      if (this.effects && this.effects.spawnParry) this.effects.spawnParry(this.player.x, this.player.y - 2);
      if (DS.Audio) DS.Audio.play('parry');
    }
    this._prevParry = this.combat.parryCount || 0;
    // Audio (día 24): ataque, habilidad, esquiva, guardia y nivel/mejora una vez por transición.
    if (DS.Audio) {
      var cState = this.combat.getState ? this.combat.getState() : 'idle';
      var cPrev = this._prevCombatState || 'idle';
      if (cState !== cPrev) {
        if (cState === 'attack') DS.Audio.play(this.combat.heavy ? 'attackHeavy' : 'attackLight');
        else if (cState === 'skill') DS.Audio.play('skill');
        else if (cState === 'dodge') DS.Audio.play('dodge');
        else if (cState === 'guard') DS.Audio.play('guard');
      }
      this._prevCombatState = cState;
      // Día 26: la oferta se comprueba al principio de update (ahí suena «level»); aquí solo se
      // limpia la marca cuando ya no hay oferta.
      var offering = !!(this.progression && this.progression.isOffering && this.progression.isOffering());
      if (!offering) this._prevOffering = false;
    }
    if (this.player.syncCombatAnim) this.player.syncCombatAnim(this.combat, dt);
    this._processSwingFx();
    this._processHits();
    this._checkDeaths();
    // El jefe cambia de fase al recibir daño (en `combat.update`): se anuncia aquí.
    if (this.boss && this.boss.phaseEventPending) {
      this.boss.phaseEventPending = false;
      if (this.bossStats) this.bossStats.phasesReached = 2;
      this.banner = { text: '¡FASE 2!', msLeft: 900, lifeMs: 900 };
      if (DS.Audio) DS.Audio.play('boss');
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

    // Arcade (día 21): superada la última ronda (el jefe final), victoria con su pausa breve.
    if (this.waveState === 'victory') {
      this.finishTimer -= dtMs;
      if (this.finishTimer <= 0) this._finish('victory');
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
        var modeCfg = this.mode;
        var endlessMode = !modeCfg || modeCfg.endless !== false;
        // Arcade (día 21): la última ronda superada cierra la partida con victoria (pausa breve
        // y cartel «¡NOCHE SUPERADA!»); no hay descanso ni ronda siguiente.
        if (!endlessMode && this.waveIndex >= this.waves.length - 1) {
          this.waveState = 'victory';
          this.finishTimer = sc.victoryDelayMs || 0;
          this.banner = { text: '¡NOCHE SUPERADA!', msLeft: this.finishTimer, lifeMs: this.finishTimer };
        } else {
        // Partida sin techo (día 14): ninguna oleada cierra la partida. Cada oleada despejada
        // da su descanso y su curación (los pone el director) y el director sigue con la
        // siguiente. La oleada-hito (10) se anuncia como hito y la partida continúa.
        var milestoneWave = this.getMilestoneWave();
        var isMilestone = milestoneWave > 0 && !!curWave && curWave.number === milestoneWave;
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

  /** Texto de oleada/ronda para el HUD. Supervivencia: «Oleada n/10» y «Oleada 11 · sin
      techo»; arcade (día 21): «Ronda n/5». */
  RunScene.prototype.getWaveLabel = function () {
    var mode = this.mode;
    var n = this.waveIndex + 1;
    var label;
    if (mode && mode.endless === false) {
      label = (mode.labelUnit || 'Ronda') + ' ' + n + '/' + (mode.waves || this.waves.length);
    } else {
      var milestone = this.getMilestoneWave();
      // Hasta el hito: «Oleada n/10». Más allá no hay techo: «Oleada 11 · sin techo».
      label = n <= milestone ? 'Oleada ' + n + '/' + milestone : 'Oleada ' + n + ' · sin techo';
    }
    if (this.waveState === 'break' || this.waveState === 'victory') return label + ' · despejada';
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

    // Fondo estático de la arena (tema del patio o del templo, suelo, líneas guía, muros y columnas):
    // canvas fuera de pantalla cacheado por arena y tema, o reserva sin DOM (día 27).
    if (DS.ArenaScene && DS.ArenaScene.drawStage) DS.ArenaScene.drawStage(ctx, a, origin, view);

    // Enemigos: primero las marcas del suelo, luego los cuerpos.
    for (i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].state === 'mark') this.enemies[i].draw(ctx, origin);
    }
    for (i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].state !== 'mark') this.enemies[i].draw(ctx, origin);
    }

    this.player.draw(ctx, origin);
    // Día 19: anillo violeta alrededor del jugador mientras dura la ralentización del controlador.
    if (this.combat.slowMsLeft > 0) {
      var slowPulse = 0.55 + 0.3 * Math.sin(this.time * 9);
      ctx.save();
      ctx.strokeStyle = 'rgba(176, 108, 255, ' + slowPulse.toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.round(this.player.x) - origin.x, Math.round(this.player.y) - origin.y + 1, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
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

    // Destello claro al derrotar a un enemigo (día 35: el perfil de calidad media no lo dibuja;
    // el contador de tiempo sigue igual para no cambiar la lógica).
    if (this.flashMs > 0 && (!DS.Quality || DS.Quality.get().flash !== false)) {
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
