/* Sistema de audio (día 24): sintetiza efectos y música originales con Web Audio, sin archivos
   ni red. Diseñado para no romper nada si el navegador bloquea o no tiene Web Audio:
   - `init()` solo guarda el contexto si se le pasa uno (pruebas); en el navegador el
     AudioContext se crea perezosamente en `unlock()` (primer toque/tecla), como piden las
     políticas de reproducción automática de móvil.
   - `play(nombre)` y `startMusic(id)` nunca lanzan: sin contexto, sin desbloqueo o en silencio
     devuelven false (la música queda pendiente y arranca al desbloquear).
   - `applySettings({music, sfx, muted})` sanea y aplica la mezcla; `getSettings()` la copia.
   Ver docs/DECISIONES.md (D-105 en adelante). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function cfg() { return DS.AUDIO_CONFIG || {}; }
  function defaults() {
    var d = (cfg().defaults) || { music: 0.6, sfx: 0.8, muted: false };
    return { music: d.music, sfx: d.sfx, muted: !!d.muted };
  }
  function clampVol(v, fallback) {
    if (typeof v !== 'number' || !isFinite(v)) return fallback;
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }
  /** Sanea ajustes de audio: volúmenes 0..1 y silencio booleano. Nunca lanza. */
  function sanitize(input) {
    var d = defaults();
    var out = { music: d.music, sfx: d.sfx, muted: d.muted };
    if (!input || typeof input !== 'object') return out;
    if (input.music !== undefined) out.music = clampVol(input.music, d.music);
    if (input.sfx !== undefined) out.sfx = clampVol(input.sfx, d.sfx);
    if (input.muted !== undefined) out.muted = !!input.muted;
    return out;
  }

  var Audio = {
    ctx: null,
    master: null,
    musicBus: null,
    sfxBus: null,
    unlocked: false,
    settings: null,
    musicId: null,       // pista solicitada (sonando o pendiente)
    pendingMusic: null,  // pista pedida antes de desbloquear
    _nodes: [],          // osciladores/fuentes de música activos { node, stopAt }
    _timer: null,        // temporizador del siguiente bucle
    _loopNotes: 0,       // notas programadas en el bucle en curso (día 32, BUG-08)
    _loopToken: 0,
    _noise: {},          // buffers de ruido por duración
    _rand: 1,            // generador determinista para el ruido (mismo sonido cada vez)
    _injected: null,

    /** Prepara el sistema con los ajustes dados (o los por defecto). No crea AudioContext.
        `opts.context` permite inyectar un contexto (pruebas). */
    init: function (opts) {
      opts = opts || {};
      if (opts.context) this._injected = opts.context;
      this.settings = sanitize(opts.settings || this.settings);
      if (this.ctx) this._applyGains();
      return this;
    },

    /** ¿Hay Web Audio disponible (contexto inyectado o constructor en window)? */
    isAvailable: function () {
      if (this._injected || this.ctx) return true;
      return !!(root.AudioContext || root.webkitAudioContext);
    },

    isUnlocked: function () { return !!this.unlocked; },

    _createContext: function () {
      if (this.ctx) return this.ctx;
      var Ctor = root.AudioContext || root.webkitAudioContext;
      if (this._injected) Ctor = null;
      try {
        if (this._injected) this.ctx = this._injected;
        else if (typeof Ctor === 'function') this.ctx = new Ctor();
      } catch (e) { this.ctx = null; }
      if (!this.ctx) return null;
      var c = this.ctx;
      try {
        var g = cfg();
        this.master = c.createGain ? c.createGain() : null;
        this.musicBus = c.createGain ? c.createGain() : null;
        this.sfxBus = c.createGain ? c.createGain() : null;
        if (this.master && this.musicBus && this.sfxBus && c.destination) {
          this.musicBus.connect(this.master);
          this.sfxBus.connect(this.master);
          this.master.connect(c.destination);
        }
        if (this.master) this.master.gain.value = (g.masterGain !== undefined ? g.masterGain : 0.8);
      } catch (e) { /* contexto incompleto: se sigue sin buses */ }
      this._applyGains();
      return this.ctx;
    },

    /** Desbloquea el audio tras el primer toque/tecla: crea el contexto si hace falta, lo
        reanuda si está suspendido y arranca la música pendiente. Devuelve true si quedó listo. */
    unlock: function () {
      try {
        var c = this._createContext();
        if (!c) return false;
        var self = this;
        if (c.state === 'suspended' && typeof c.resume === 'function') {
          try {
            var p = c.resume();
            if (p && typeof p.then === 'function') p.then(function () { self.unlocked = self._ctxRunning(); self._resumePending(); });
          } catch (e) { /* seguimos: algunos navegadores no permiten resume() */ }
        }
        this.unlocked = this._ctxRunning();
        if (this.unlocked) this._resumePending();
        return this.unlocked;
      } catch (e) {
        return false;
      }
    },

    _ctxRunning: function () {
      var c = this.ctx;
      if (!c) return false;
      return c.state === undefined || c.state === 'running';
    },

    /** Cancela el temporizador del bucle y programa otro en el acto (día 32, BUG-08). */
    _restartLoop: function () {
      if (this._timer !== null && this._timer !== undefined) {
        try { if (typeof root.clearTimeout === 'function') root.clearTimeout(this._timer); } catch (e) { /* nada */ }
      }
      this._timer = null;
      this._loopToken++;
      if (this.musicId) this._startLoop(this.musicId);
    },

    _resumePending: function () {
      if (this.pendingMusic && !this._timer) {
        var id = this.pendingMusic;
        this.pendingMusic = null;
        this.startMusic(id);
      }
    },

    _applyGains: function () {
      var s = this.settings || defaults();
      var g = cfg();
      var bus = g.busGain !== undefined ? g.busGain : 0.9;
      var m = s.muted ? 0 : bus * s.music;
      var e = s.muted ? 0 : bus * s.sfx;
      try {
        if (this.musicBus) this.musicBus.gain.value = m;
        if (this.sfxBus) this.sfxBus.gain.value = e;
      } catch (err) { /* nada */ }
    },

    /** Sanea y aplica {music, sfx, muted}; los campos ausentes conservan su valor actual.
        Devuelve la copia aplicada. */
    applySettings: function (input) {
      var cur = this.settings || defaults();
      var merged = { music: cur.music, sfx: cur.sfx, muted: cur.muted };
      if (input && typeof input === 'object') {
        if (typeof input.music === 'number' && isFinite(input.music)) merged.music = input.music;
        if (typeof input.sfx === 'number' && isFinite(input.sfx)) merged.sfx = input.sfx;
        if (input.muted !== undefined) merged.muted = !!input.muted;
      }
      var wasSilent = !cur || cur.muted || !(cur.music > 0);
      this.settings = sanitize(merged);
      this._applyGains();
      // Si había música pendiente (p. ej. se desbloqueó en silencio) y ya se puede sonar, arranca.
      if (this.pendingMusic && this._canSound()) this._resumePending();
      // Día 32 (QA BUG-08): al salir del silencio (o subir la música de 0), el bucle se programa
      // en el acto si estaba parado o si el bucle en curso no llegó a programar notas. Antes
      // había que esperar a que el temporizador del bucle se cumpliera (hasta 2,4 s).
      var now = this.settings;
      var silentNow = now.muted || !(now.music > 0);
      if (wasSilent && !silentNow && this.musicId && !this.pendingMusic && this._canSound()) {
        if (!this._timer || !(this._loopNotes > 0)) this._restartLoop();
      }
      return this.getSettings();
    },
    getSettings: function () {
      var s = this.settings || defaults();
      return { music: s.music, sfx: s.sfx, muted: !!s.muted };
    },

    _canSound: function () {
      if (!this.ctx || !this.unlocked) return false;
      var s = this.settings || defaults();
      if (s.muted) return false;
      return this._ctxRunning();
    },

    /** Ruido blanco determinista (buffer cacheado por duración). */
    _noiseBuffer: function (dur) {
      var c = this.ctx;
      var key = String(Math.round(dur * 1000));
      if (this._noise[key]) return this._noise[key];
      var rate = c.sampleRate || 22050;
      var len = Math.max(1, Math.floor(rate * dur));
      var buf = null;
      try {
        buf = c.createBuffer(1, len, rate);
        var data = buf.getChannelData(0);
        var seed = 12345;
        for (var i = 0; i < len; i++) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          data[i] = (seed / 0x3fffffff) - 1;
        }
      } catch (e) { buf = null; }
      this._noise[key] = buf;
      return buf;
    },

    /** Programa una capa (tono o ruido) en el instante t0 sobre el bus indicado. */
    _scheduleLayer: function (layer, t0, bus, list) {
      var c = this.ctx;
      var g = cfg();
      var minGain = g.minGain || 0.0001;
      var dur = Math.max(0.01, layer.dur || 0.08);
      var start = t0 + (layer.delay || 0);
      var gainVal = Math.max(0.0001, layer.gain || 0.1);
      var env = null, src = null, filter = null;
      try {
        env = c.createGain();
        env.gain.setValueAtTime(minGain, start);
        var attackEnd = start + Math.min(0.012, dur * 0.25);
        if (typeof env.gain.linearRampToValueAtTime === 'function') env.gain.linearRampToValueAtTime(gainVal, attackEnd);
        else env.gain.value = gainVal;
        if (typeof env.gain.exponentialRampToValueAtTime === 'function') env.gain.exponentialRampToValueAtTime(minGain, start + dur);
        else env.gain.setValueAtTime(minGain, start + dur);
        if (layer.noise) {
          var buf = this._noiseBuffer(dur);
          if (!buf || typeof c.createBufferSource !== 'function') { return false; }
          src = c.createBufferSource();
          src.buffer = buf;
          if (typeof c.createBiquadFilter === 'function') {
            filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(Math.max(40, layer.f0 || 1000), start);
            if (layer.f1 && typeof filter.frequency.exponentialRampToValueAtTime === 'function') {
              filter.frequency.exponentialRampToValueAtTime(Math.max(40, layer.f1), start + dur);
            }
            if (filter.Q) filter.Q.value = layer.q !== undefined ? layer.q : 0.8;
            src.connect(filter);
            filter.connect(env);
          } else {
            src.connect(env);
          }
        } else {
          src = c.createOscillator();
          src.type = layer.wave || 'sine';
          src.frequency.setValueAtTime(Math.max(20, layer.f0 || 440), start);
          if (layer.f1 && layer.f1 !== layer.f0 && typeof src.frequency.exponentialRampToValueAtTime === 'function') {
            src.frequency.exponentialRampToValueAtTime(Math.max(20, layer.f1), start + dur);
          }
          src.connect(env);
        }
        env.connect(bus || c.destination);
        if (typeof src.start === 'function') src.start(start);
        if (typeof src.stop === 'function') src.stop(start + dur + 0.03);
        if (list) list.push({ node: src, stopAt: start + dur + 0.05 });
        return true;
      } catch (e) { return false; } // una capa que falla no rompe el juego
    },

    /** Reproduce un efecto por nombre. Devuelve true si se programó. */
    play: function (name) {
      try {
        if (!this._canSound()) return false;
        var sfx = cfg().sfx || {};
        var layers = sfx[name];
        if (!layers || !layers.length) return false;
        var s = this.settings || defaults();
        if (s.sfx <= 0) return false;
        var bus = this.sfxBus || this.ctx.destination;
        var t0 = (this.ctx.currentTime || 0) + 0.005;
        var ok = 0;
        for (var i = 0; i < layers.length; i++) if (this._scheduleLayer(layers[i], t0, bus, null)) ok++;
        return ok > 0;
      } catch (e) {
        return false;
      }
    },

    /** Pista de música en bucle ('menu' | 'run' | null para parar). Antes de desbloquear queda
        pendiente; después programa el primer bucle y encadena los siguientes. */
    startMusic: function (id) {
      try {
        if (!id) { this.stopMusic(); return false; }
        var music = cfg().music || {};
        if (!music[id]) return false;
        if (this.musicId === id && (this._timer || this.pendingMusic === id)) return true;
        this.stopMusic();
        if (!this.isAvailable()) return false; // sin Web Audio: ni música ni pendiente
        this.musicId = id;
        if (!this._canSound()) { this.pendingMusic = id; return false; }
        this._startLoop(id);
        return true;
      } catch (e) {
        return false;
      }
    },

    stopMusic: function () {
      this._loopToken++;
      if (this._timer !== null && this._timer !== undefined) {
        try { if (typeof root.clearTimeout === 'function') root.clearTimeout(this._timer); } catch (e) { /* nada */ }
      }
      this._timer = null;
      this._loopNotes = 0;
      this.pendingMusic = null;
      for (var i = 0; i < this._nodes.length; i++) {
        try { if (this._nodes[i].node && typeof this._nodes[i].node.stop === 'function') this._nodes[i].node.stop(); } catch (e) { /* ya parado */ }
      }
      this._nodes = [];
      this.musicId = null;
    },

    _startLoop: function (id) {
      var self = this;
      var music = (cfg().music || {})[id];
      if (!music) return;
      var c = this.ctx;
      if (!this._canSound() || !c) return;
      var token = ++this._loopToken;
      var stepDur = music.stepDur || 0.25;
      var loopDur = stepDur * (music.steps || 16);
      var t0 = (c.currentTime || 0) + 0.06;
      var bus = this.musicBus || c.destination;
      var s = this.settings || defaults();
      var tracks = music.tracks || [];
      var now = c.currentTime || 0;
      var loopNotes = 0;
      // Poda de nodos ya terminados (no crece sin límite en partidas largas).
      var alive = [];
      for (var p = 0; p < this._nodes.length; p++) if (this._nodes[p].stopAt > now) alive.push(this._nodes[p]);
      this._nodes = alive;
      if (s.music > 0) {
        for (var t = 0; t < tracks.length; t++) {
          var tr = tracks[t];
          var notes = tr.notes || [];
          for (var n = 0; n < notes.length; n++) {
            var m = notes[n];
            if (!m) continue;
            this._scheduleLayer({
              wave: tr.wave,
              f0: cfg().midiToFreq ? cfg().midiToFreq(m) : 440 * Math.pow(2, (m - 69) / 12),
              f1: 0,
              dur: stepDur * (tr.gate || 0.8),
              gain: tr.gain || 0.1,
              delay: n * stepDur
            }, t0, bus, this._nodes);
            loopNotes++;
          }
        }
      }
      this._loopNotes = loopNotes;
      // Siguiente bucle: un poco antes del final para que no haya hueco.
      var delayMs = Math.max(50, Math.round((loopDur - 0.08) * 1000));
      if (typeof root.setTimeout === 'function') {
        this._timer = root.setTimeout(function () {
          self._timer = null;
          if (token !== self._loopToken) return;
          self._startLoop(id);
        }, delayMs);
        if (this._timer && typeof this._timer.unref === 'function') this._timer.unref();
      }
    },

    /** Texto corto para la interfaz sobre el estado del audio. */
    statusText: function () {
      var s = this.settings || defaults();
      if (!this.isAvailable()) return 'no disponible en este navegador';
      if (!this.unlocked) return 'toca la pantalla para activarlo';
      if (s.muted) return 'en silencio';
      return 'activo';
    },

    status: function () {
      return {
        available: this.isAvailable(),
        unlocked: this.unlocked,
        musicId: this.musicId,
        ctxState: this.ctx ? (this.ctx.state || 'running') : 'none',
        settings: this.getSettings()
      };
    },

    /** Vuelve al estado inicial (pruebas). */
    reset: function () {
      this.stopMusic();
      this.ctx = null;
      this.master = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.unlocked = false;
      this.settings = null;
      this.musicId = null;
      this.pendingMusic = null;
      this._loopNotes = 0;
      this._nodes = [];
      this._noise = {};
      this._injected = null;
      this._loopToken++;
    }
  };

  Audio.sanitize = sanitize;
  Audio.defaults = defaults;
  DS.Audio = Audio;
})(typeof globalThis !== 'undefined' ? globalThis : this);
