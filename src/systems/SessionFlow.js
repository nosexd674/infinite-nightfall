/* Flujo de sesión del vertical slice (día 7): menú -> intro -> partida -> resultado ->
   reintentar o menú. Máquina de estados pequeña y sin DOM, con hooks para la interfaz.
   Día 21: recuerda el modo de juego elegido (`gameMode`: 'survival' | 'arcade', ver
   modeConfig.js), admite reinicio inmediato desde la pausa (`restart`) y guarda los récords por
   modo (`records`, lógica en DS.ModeRecords).
   Día 22: al arrancar carga el guardado local versionado (DS.Save: récords, selección/ajustes y
   desbloqueos) y lo persiste al terminar una partida y al cambiar modo, personaje o arena.
   `hooks.storage` permite inyectar un almacén (pruebas); `hooks.save = false` desactiva el
   guardado. Sin almacenamiento o si falla, el flujo funciona igual en memoria y avisa una vez
   por `saveNotice`/`onSaveNotice`.
   Día 24: guarda y persiste la mezcla de audio (`audio`: música, efectos y silencio; ver
   audioConfig.js) junto con la selección; el guardado local pasa a la versión 2.
   Día 28: guarda y persiste (`setUx`) los ajustes de accesibilidad (`ux`: contraste alto).
   Día 33: guardado v3: `ux` añade `touchSize` (tamaño de los controles táctiles) y `controls`
   guarda el remapeo de teclas (`setControls`: mover y U/I/O).
   Día 35: `ux` añade `quality` (perfil de calidad visual: 'high' | 'medium'). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function SessionFlow(hooks) {
    this.hooks = hooks || {};
    this.mode = 'menu';   // 'menu' | 'intro' | 'run' | 'result'
    this.result = null;   // último resultado { outcome, stats, ... }
    this.runCount = 0;    // cuántas partidas se han iniciado en esta sesión de la app
    this.character = 'tanjiro'; // personaje elegido en el menú (id de DS.CHARACTER_CONFIG, día 16)
    this.style = ''; // estilo alternativo opcional (id de DS.CHARACTER_CONFIG.styles, día 39)
    // Modo de juego (día 21): 'survival' (sin techo) o 'arcade' (5 rondas con jefe final).
    this.gameMode = (DS.ModeConfig && DS.ModeConfig.defaultId) ? DS.ModeConfig.defaultId() : 'survival';
    // Récords por modo (día 21): { [modeId]: entrada } (ver DS.ModeRecords). Desde el día 22 se
    // cargan del guardado local y se persisten al terminar cada partida.
    this.records = {};
    // Selección/ajustes guardados (día 22): { mode, character, arena }.
    this.selection = {
      mode: this.gameMode,
      character: this.character,
      arena: (DS.Arena && DS.Arena.defaultId) ? DS.Arena.defaultId() : 'patio'
    };
    // Mezcla de audio (día 24): { music, sfx, muted }; se carga del guardado y se persiste.
    this.audio = (DS.Save && DS.Save.defaultAudio) ? DS.Save.defaultAudio() : { music: 0.6, sfx: 0.8, muted: false };
    // Accesibilidad (día 28; día 33): { highContrast, touchSize }; se carga del guardado y se persiste.
    this.ux = (DS.Save && DS.Save.defaultUx) ? DS.Save.defaultUx() : { highContrast: false, touchSize: 'normal', quality: 'high' };
    // Remapeo de teclas (día 33): { moveUp, moveDown, moveLeft, moveRight, skill1, skill2, ultimate }.
    this.controls = (DS.Save && DS.Save.defaultControls) ? DS.Save.defaultControls()
      : { moveUp: 'KeyW', moveDown: 'KeyS', moveLeft: 'KeyA', moveRight: 'KeyD', skill1: 'KeyU', skill2: 'KeyI', ultimate: 'KeyO' };
    this.storage = (hooks && hooks.storage) || undefined;
    this.saveStatus = 'ok';   // ver DS.Save.load (ok, empty, migrated, repaired, corrupt, future, unavailable, blocked)
    this.saveNotice = '';     // aviso discreto para la interfaz ('' si no hay nada que avisar)
    this._loadSave();
  }

  /** Carga el guardado local (día 22). Nunca lanza: si no hay almacén o está dañado, valores por
      defecto y (si procede) aviso discreto por `saveNotice`/`onSaveNotice`. */
  SessionFlow.prototype._loadSave = function () {
    if (this.hooks.save === false || !DS.Save || typeof DS.Save.load !== 'function') return;
    var res = DS.Save.load(this.storage);
    if (!res || !res.state) return;
    this.saveStatus = res.status || 'ok';
    this.saveNotice = res.notice || '';
    var st = res.state;
    if (st.records) this.records = st.records;
    if (st.selection) {
      if (DS.ModeConfig && DS.ModeConfig.has && DS.ModeConfig.has(st.selection.mode)) this.gameMode = st.selection.mode;
      if (st.selection.character) this.character = st.selection.character;
      if (st.selection.arena) this.selection.arena = st.selection.arena;
      if (st.selection.style && DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.character, st.selection.style)) {
        this.style = st.selection.style;
        this.selection.style = st.selection.style;
      }
    }
    if (st.audio) this.audio = (DS.Save && DS.Save.sanitizeAudio) ? DS.Save.sanitizeAudio(st.audio) : st.audio;
    if (st.ux) this.ux = (DS.Save && DS.Save.sanitizeUx) ? DS.Save.sanitizeUx(st.ux) : st.ux;
    if (st.controls) this.controls = (DS.Save && DS.Save.sanitizeControls) ? DS.Save.sanitizeControls(st.controls) : st.controls;
    this.selection.mode = this.gameMode;
    this.selection.character = this.character;
    if (this.saveNotice) this._notifySave();
  };

  SessionFlow.prototype._notifySave = function () {
    this._call('onSaveNotice', { status: this.saveStatus, notice: this.saveNotice });
  };

  /** Persiste el estado (récords, selección y desbloqueos) en el guardado local. Devuelve true si
      se guardó; si no hay almacén o falla (lleno/bloqueado), devuelve false y deja el aviso
      discreto una sola vez. Nunca lanza. */
  SessionFlow.prototype.persist = function () {
    if (this.hooks.save === false || !DS.Save || typeof DS.Save.save !== 'function') return false;
    var prevNotice = this.saveNotice;
    var state = {
      version: (DS.SAVE_CONFIG && DS.SAVE_CONFIG.version) || 1,
      records: this.records,
      selection: (function (sel, style) { if (style) sel.style = style; return sel; })({ mode: this.gameMode, character: this.character, arena: this.selection.arena }, this.style),
      unlocks: DS.Save.allUnlocks ? DS.Save.allUnlocks() : undefined,
      audio: { music: this.audio.music, sfx: this.audio.sfx, muted: !!this.audio.muted },
      ux: { highContrast: !!(this.ux && this.ux.highContrast), touchSize: (this.ux && this.ux.touchSize) || 'normal', quality: (this.ux && this.ux.quality) || 'high' },
      controls: {
        moveUp: this.controls.moveUp, moveDown: this.controls.moveDown, moveLeft: this.controls.moveLeft,
        moveRight: this.controls.moveRight, skill1: this.controls.skill1, skill2: this.controls.skill2, ultimate: this.controls.ultimate
      }
    };
    var ok = false;
    try { ok = DS.Save.save(state, this.storage); } catch (e) { ok = false; }
    var blockedMsg = DS.Save.BLOCKED_NOTICE ? DS.Save.BLOCKED_NOTICE() : 'Guardado no disponible: esta sesión no se guardará.';
    if (ok) {
      if (this.saveStatus === 'blocked' || this.saveStatus === 'empty') this.saveStatus = 'ok';
      if (this.saveNotice === blockedMsg) this.saveNotice = '';
    } else {
      this.saveStatus = 'blocked';
      this.saveNotice = blockedMsg;
    }
    if (this.saveNotice !== prevNotice) this._notifySave();
    return ok;
  };

  /** Recuerda el modo de juego elegido para las próximas partidas (y reintentos/reinicios) y lo
      guarda como ajuste. Un id desconocido no cambia el modo. */
  SessionFlow.prototype.setGameMode = function (id) {
    if (DS.ModeConfig && DS.ModeConfig.has && DS.ModeConfig.has(id)) {
      var changed = this.gameMode !== id;
      this.gameMode = id;
      this.selection.mode = id;
      if (changed) this.persist();
    }
    return this.gameMode;
  };

  /** Recuerda el personaje elegido para las próximas partidas (y reintentos) y lo guarda. */
  SessionFlow.prototype.setCharacter = function (id) {
    if (id) {
      var changed = this.character !== id;
      this.character = id;
      this.selection.character = id;
      if (this.style && !(DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(id, this.style))) {
        this.style = '';
        delete this.selection.style;
        changed = true;
      }
      if (changed) this.persist();
    }
    return this.character;
  };

  /** Recuerda el estilo alternativo del personaje actual ('' o desconocido = estilo base). */
  SessionFlow.prototype.setStyle = function (id) {
    var valid = (id && DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(this.character, id)) ? id : '';
    if (valid !== this.style) {
      this.style = valid;
      if (valid) this.selection.style = valid; else delete this.selection.style;
      this.persist();
    }
    return this.style;
  };

  /** Recuerda la arena elegida (ajustes, día 22) y la guarda. Un id desconocido no cambia nada. */
  SessionFlow.prototype.setArena = function (id) {
    if (id && DS.Arena && DS.Arena.has && DS.Arena.has(id)) {
      var changed = this.selection.arena !== id;
      this.selection.arena = id;
      if (changed) this.persist();
    }
    return this.selection.arena;
  };

  /** Recuerda la mezcla de audio (día 24): { music, sfx, muted }. Sanea los valores, los guarda
      en el guardado local si cambian y devuelve la copia aplicada. */
  SessionFlow.prototype.setAudio = function (settings) {
    var prev = this.audio;
    function pick(v, fallback) { return (typeof v === 'number' && isFinite(v)) ? v : fallback; }
    var next = (DS.Save && DS.Save.sanitizeAudio) ? DS.Save.sanitizeAudio({
      music: pick(settings && settings.music, prev.music),
      sfx: pick(settings && settings.sfx, prev.sfx),
      muted: settings && settings.muted !== undefined ? !!settings.muted : prev.muted
    }) : prev;
    var changed = next.music !== prev.music || next.sfx !== prev.sfx || next.muted !== prev.muted;
    this.audio = next;
    if (changed) this.persist();
    return { music: next.music, sfx: next.sfx, muted: !!next.muted };
  };

  /** Recuerda y guarda los ajustes de accesibilidad (día 28; día 33 añade touchSize; día 35
      añade quality): { highContrast, touchSize, quality }. Sanea, persiste en el guardado
      local si cambia y devuelve la copia aplicada. */
  SessionFlow.prototype.setUx = function (settings) {
    var prev = this.ux || { highContrast: false, touchSize: 'normal', quality: 'high' };
    var raw = {
      highContrast: settings && settings.highContrast !== undefined ? !!settings.highContrast : prev.highContrast,
      touchSize: settings && settings.touchSize !== undefined ? settings.touchSize : prev.touchSize,
      quality: settings && settings.quality !== undefined ? settings.quality : prev.quality
    };
    var next = (DS.Save && DS.Save.sanitizeUx) ? DS.Save.sanitizeUx(raw) : raw;
    var changed = next.highContrast !== prev.highContrast || next.touchSize !== prev.touchSize || next.quality !== prev.quality;
    this.ux = next;
    if (changed) this.persist();
    return { highContrast: next.highContrast, touchSize: next.touchSize, quality: next.quality };
  };

  /** Recuerda y guarda el remapeo de teclas (día 33): { moveUp..ultimate }. Sanea (teclas
      válidas, sin choques; si no, por defecto), persiste si cambia y devuelve la copia aplicada. */
  SessionFlow.prototype.setControls = function (map) {
    var prev = this.controls || {};
    var next = (DS.Save && DS.Save.sanitizeControls) ? DS.Save.sanitizeControls(map) : map;
    var changed = false;
    var k;
    for (k in next) if (Object.prototype.hasOwnProperty.call(next, k) && next[k] !== prev[k]) changed = true;
    this.controls = next;
    if (changed) this.persist();
    var out = {};
    for (k in next) if (Object.prototype.hasOwnProperty.call(next, k)) out[k] = next[k];
    return out;
  };

  SessionFlow.prototype._call = function (name, arg) {
    if (typeof this.hooks[name] === 'function') this.hooks[name](arg);
  };

  /** Menú -> introducción de la partida. */
  SessionFlow.prototype.openIntro = function () {
    if (this.mode !== 'menu') return false;
    this.mode = 'intro';
    this._call('onIntro');
    return true;
  };

  /** Introducción (o resultado) -> empieza una partida nueva. */
  SessionFlow.prototype.beginRun = function () {
    if (this.mode !== 'intro' && this.mode !== 'result') return false;
    this.result = null;
    this.mode = 'run';
    this.runCount++;
    this._call('onRunStart', { run: this.runCount, retry: false, character: this.character, gameMode: this.gameMode });
    return true;
  };

  /** La partida termina (victoria o derrota) -> pantalla de resultado. Día 21: presenta la
      partida al récord de su modo (result.record, result.newRecord, result.previousRecord,
      result.modeId). Día 22: el récord vive en `flow.records` (cargado del guardado local) y se
      persiste en cuanto se presenta la partida. */
  SessionFlow.prototype.finishRun = function (result) {
    if (this.mode !== 'run' || !result || !result.outcome) return false;
    if (DS.ModeRecords) {
      var rec = DS.ModeRecords.submit(this.records, result);
      if (rec) {
        result.record = rec.record;
        result.newRecord = rec.newRecord;
        result.previousRecord = rec.previous;
        result.modeId = rec.modeId;
        result.recordKey = rec.recordKey;
      }
    }
    this.persist();
    this.result = result;
    this.mode = 'result';
    this._call('onResult', result);
    return true;
  };

  /** Reintentar desde la pantalla de resultado (victoria o derrota): partida nueva inmediata. */
  SessionFlow.prototype.retry = function () {
    if (this.mode !== 'result') return false;
    this.result = null;
    this.mode = 'run';
    this.runCount++;
    this._call('onRunStart', { run: this.runCount, retry: true, character: this.character, gameMode: this.gameMode });
    return true;
  };

  /** Reinicio inmediato (día 21): partida nueva con el mismo modo, personaje y arena desde la
      pausa (mode 'run') o desde el resultado. No pasa por el menú ni por la intro. */
  SessionFlow.prototype.restart = function () {
    if (this.mode !== 'run' && this.mode !== 'result') return false;
    this.result = null;
    this.mode = 'run';
    this.runCount++;
    this._call('onRunStart', { run: this.runCount, retry: true, character: this.character, gameMode: this.gameMode });
    return true;
  };

  /** Volver al menú desde intro o resultado (nunca en mitad de una partida). */
  SessionFlow.prototype.backToMenu = function () {
    if (this.mode !== 'intro' && this.mode !== 'result') return false;
    this.mode = 'menu';
    this.result = null;
    this._call('onMenu');
    return true;
  };

  SessionFlow.prototype.isRunning = function () { return this.mode === 'run'; };

  DS.SessionFlow = SessionFlow;
})(typeof window !== 'undefined' ? window : globalThis);
