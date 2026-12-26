/* Flujo de sesión del vertical slice (día 7): menú -> intro -> partida -> resultado ->
   reintentar o menú. Máquina de estados pequeña y sin DOM, con hooks para la interfaz.
   Día 21: recuerda el modo de juego elegido (`gameMode`: 'survival' | 'arcade', ver
   modeConfig.js), admite reinicio inmediato desde la pausa (`restart`) y guarda en memoria los
   récords de la sesión por modo (`records`, lógica en DS.ModeRecords; la persistencia llega el
   día 22). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function SessionFlow(hooks) {
    this.hooks = hooks || {};
    this.mode = 'menu';   // 'menu' | 'intro' | 'run' | 'result'
    this.result = null;   // último resultado { outcome, stats, ... }
    this.runCount = 0;    // cuántas partidas se han iniciado en esta sesión de la app
    this.character = 'tanjiro'; // personaje elegido en el menú (id de DS.CHARACTER_CONFIG, día 16)
    // Modo de juego (día 21): 'survival' (sin techo) o 'arcade' (5 rondas con jefe final).
    this.gameMode = (DS.ModeConfig && DS.ModeConfig.defaultId) ? DS.ModeConfig.defaultId() : 'survival';
    // Récords de la sesión por modo (día 21): { [modeId]: entrada } (ver DS.ModeRecords).
    this.records = {};
  }

  /** Recuerda el modo de juego elegido para las próximas partidas (y reintentos/reinicios).
      Un id desconocido no cambia el modo. */
  SessionFlow.prototype.setGameMode = function (id) {
    if (DS.ModeConfig && DS.ModeConfig.has && DS.ModeConfig.has(id)) this.gameMode = id;
    return this.gameMode;
  };

  /** Recuerda el personaje elegido para las próximas partidas (y reintentos). */
  SessionFlow.prototype.setCharacter = function (id) {
    if (id) this.character = id;
    return this.character;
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
      result.modeId); el récord vive en `flow.records` (memoria de la sesión). */
  SessionFlow.prototype.finishRun = function (result) {
    if (this.mode !== 'run' || !result || !result.outcome) return false;
    if (DS.ModeRecords) {
      var rec = DS.ModeRecords.submit(this.records, result);
      if (rec) {
        result.record = rec.record;
        result.newRecord = rec.newRecord;
        result.previousRecord = rec.previous;
        result.modeId = rec.modeId;
      }
    }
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
