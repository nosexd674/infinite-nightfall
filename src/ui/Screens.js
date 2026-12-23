/* Pantallas DOM: menú, HUD y pausa. Los botones funcionan con ratón y táctil. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var Screens = {
    els: null,

    init: function (handlers) {
      handlers = handlers || {};
      var doc = root.document;
      var els = {
        menu: doc.getElementById('screen-menu'),
        hud: doc.getElementById('hud'),
        pause: doc.getElementById('screen-pause'),
        fps: doc.getElementById('hud-fps'),
        scene: doc.getElementById('hud-scene'),
        version: doc.getElementById('version-label'),
        controlsPanel: doc.getElementById('controls-panel'),
        btnStart: doc.getElementById('btn-start'),
        btnControls: doc.getElementById('btn-controls'),
        btnPause: doc.getElementById('btn-pause'),
        btnResume: doc.getElementById('btn-resume'),
        btnQuit: doc.getElementById('btn-quit'),
        hudDummy: doc.getElementById('hud-dummy'),
        dummyFill: doc.getElementById('hud-dummy-fill'),
        dummyText: doc.getElementById('hud-dummy-text'),
        hudPlayer: doc.getElementById('hud-player'),
        playerHpFill: doc.getElementById('hud-player-hp-fill'),
        playerStaminaFill: doc.getElementById('hud-player-stamina-fill'),
        hudCombo: doc.getElementById('hud-combo'),
        hudParry: doc.getElementById('hud-parry')
      };
      this._dummy = { pct: -1, txt: '', down: null, stunned: null };
      this._player = { hp: -1, st: -1, cls: '' };
      this._combo = { n: -1, hot: null };
      this._parry = { n: -1 };
      this.els = els;

      var self = this;
      function on(el, fn) {
        if (el && fn) el.addEventListener('click', function (event) { event.preventDefault(); fn(event); });
      }
      on(els.btnStart, handlers.onStart);
      on(els.btnPause, handlers.onPause);
      on(els.btnResume, handlers.onResume);
      on(els.btnQuit, handlers.onQuit);
      on(els.btnControls, function () { self.toggleControls(); });

      if (els.version && DS.VERSION) els.version.textContent = 'v' + DS.VERSION;
      return this;
    },

    showMenu: function () {
      if (!this.els) return;
      this.els.menu.hidden = false;
      this.els.hud.hidden = true;
      this.els.pause.hidden = true;
    },

    showArena: function () {
      if (!this.els) return;
      this.els.menu.hidden = true;
      this.els.hud.hidden = false;
      this.els.pause.hidden = true;
    },

    showPause: function () {
      if (!this.els) return;
      this.els.pause.hidden = false;
    },

    hidePause: function () {
      if (!this.els) return;
      this.els.pause.hidden = true;
    },

    toggleControls: function () {
      if (!this.els) return;
      var panel = this.els.controlsPanel;
      var btn = this.els.btnControls;
      panel.hidden = !panel.hidden;
      if (btn) btn.setAttribute('aria-expanded', String(!panel.hidden));
    },

    setFps: function (fps) {
      if (this.els && this.els.fps) this.els.fps.textContent = fps + ' FPS';
    },

    setSceneLabel: function (text) {
      if (this.els && this.els.scene) this.els.scene.textContent = text;
    },

    /** Barra de vida del maniquí en el HUD. Solo toca el DOM cuando el valor cambia. */
    setDummyHp: function (hp, maxHp, alive, stunned) {
      if (!this.els || !this.els.dummyFill) return;
      var pct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
      var down = alive === false;
      var aturdido = !down && stunned === true;
      if (down) pct = 0;
      if (this._dummy.pct !== pct) {
        this.els.dummyFill.style.width = pct + '%';
        this._dummy.pct = pct;
      }
      var txt = down ? 'RENACIENDO' : (aturdido ? 'ATURDIDO' : Math.ceil(hp) + '/' + maxHp);
      if (this._dummy.txt !== txt) {
        this.els.dummyText.textContent = txt;
        this._dummy.txt = txt;
      }
      if (this._dummy.down !== down) {
        if (this.els.hudDummy) this.els.hudDummy.classList.toggle('is-down', down);
        this._dummy.down = down;
      }
      if (this._dummy.stunned !== aturdido) {
        if (this.els.hudDummy) this.els.hudDummy.classList.toggle('is-stunned', aturdido);
        this._dummy.stunned = aturdido;
      }
    },

    /** Vida y resistencia del jugador; estado para marcar aturdimiento o guardia. */
    setPlayerStatus: function (hp, maxHp, stamina, maxStamina, state) {
      if (!this.els || !this.els.playerHpFill) return;
      var hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
      var stPct = maxStamina > 0 ? Math.max(0, Math.min(100, Math.round((stamina / maxStamina) * 100))) : 0;
      if (this._player.hp !== hpPct) {
        this.els.playerHpFill.style.width = hpPct + '%';
        this._player.hp = hpPct;
      }
      if (this._player.st !== stPct) {
        this.els.playerStaminaFill.style.width = stPct + '%';
        this._player.st = stPct;
      }
      var cls = state === 'stun' ? 'is-stunned' : (state === 'guard' ? 'is-guard' : '');
      if (this._player.cls !== cls) {
        this.els.hudPlayer.classList.toggle('is-stunned', cls === 'is-stunned');
        this.els.hudPlayer.classList.toggle('is-guard', cls === 'is-guard');
        this._player.cls = cls;
      }
    },

    /** Contador de combo (solo el número de golpes seguidos; 0 = oculto y atenuado). */
    setCombo: function (count) {
      if (!this.els || !this.els.hudCombo) return;
      var n = count > 0 ? Math.floor(count) : 0;
      if (this._combo.n !== n) {
        this.els.hudCombo.textContent = 'COMBO ' + n;
        this._combo.n = n;
      }
      var hot = n > 0;
      if (this._combo.hot !== hot) {
        this.els.hudCombo.classList.toggle('is-hot', hot);
        this._combo.hot = hot;
      }
    },

    /** Contador de parries acertados sobre el maniquí. */
    setParry: function (count) {
      if (!this.els || !this.els.hudParry) return;
      var n = count > 0 ? Math.floor(count) : 0;
      if (this._parry.n !== n) {
        this.els.hudParry.textContent = 'PARRY ' + n;
        this.els.hudParry.classList.toggle('is-zero', n === 0);
        this._parry.n = n;
      }
    }
  };

  DS.Screens = Screens;
})(typeof window !== 'undefined' ? window : globalThis);
