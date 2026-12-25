/* Flujo de sesión del vertical slice (día 7): menú -> intro -> partida -> resultado ->
   reintentar o menú. Máquina de estados pequeña y sin DOM, con hooks para la interfaz. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function SessionFlow(hooks) {
    this.hooks = hooks || {};
    this.mode = 'menu';   // 'menu' | 'intro' | 'run' | 'result'
    this.result = null;   // último resultado { outcome, stats, ... }
    this.runCount = 0;    // cuántas partidas se han iniciado en esta sesión de la app
    this.character = 'tanjiro'; // personaje elegido en el menú (id de DS.CHARACTER_CONFIG, día 16)
  }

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
    this._call('onRunStart', { run: this.runCount, retry: false, character: this.character });
    return true;
  };

  /** La partida termina (victoria o derrota) -> pantalla de resultado. */
  SessionFlow.prototype.finishRun = function (result) {
    if (this.mode !== 'run' || !result || !result.outcome) return false;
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
    this._call('onRunStart', { run: this.runCount, retry: true, character: this.character });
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
