/* Pantallas DOM: menú, introducción, HUD, resultado, pausa y modo entrenamiento.
   Los botones funcionan con ratón y táctil. Solo toca el DOM cuando un valor cambia. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function pad2(n) {
    n = Math.floor(n);
    return n < 10 ? '0' + n : String(n);
  }

  var Screens = {
    els: null,

    init: function (handlers) {
      handlers = handlers || {};
      var doc = root.document;
      var els = {
        menu: doc.getElementById('screen-menu'),
        intro: doc.getElementById('screen-intro'),
        result: doc.getElementById('screen-result'),
        hud: doc.getElementById('hud'),
        pause: doc.getElementById('screen-pause'),
        fps: doc.getElementById('hud-fps'),
        scene: doc.getElementById('hud-scene'),
        version: doc.getElementById('version-label'),
        controlsPanel: doc.getElementById('controls-panel'),
        btnStart: doc.getElementById('btn-start'),
        btnTraining: doc.getElementById('btn-training'),
        btnControls: doc.getElementById('btn-controls'),
        btnPause: doc.getElementById('btn-pause'),
        btnResume: doc.getElementById('btn-resume'),
        btnQuit: doc.getElementById('btn-quit'),
        btnIntroStart: doc.getElementById('btn-intro-start'),
        btnIntroBack: doc.getElementById('btn-intro-back'),
        btnRetry: doc.getElementById('btn-retry'),
        btnResultMenu: doc.getElementById('btn-result-menu'),
        resultTitle: doc.getElementById('result-title'),
        resultSub: doc.getElementById('result-sub'),
        resultTime: doc.getElementById('result-time'),
        resultHits: doc.getElementById('result-hits'),
        resultDamage: doc.getElementById('result-damage'),
        resultParries: doc.getElementById('result-parries'),
        resultCombo: doc.getElementById('result-combo'),
        resultKills: doc.getElementById('result-kills'),
        hudDummy: doc.getElementById('hud-dummy'),
        dummyName: doc.getElementById('hud-dummy-name'),
        dummyFill: doc.getElementById('hud-dummy-fill'),
        dummyText: doc.getElementById('hud-dummy-text'),
        hudPlayer: doc.getElementById('hud-player'),
        playerHpFill: doc.getElementById('hud-player-hp-fill'),
        playerStaminaFill: doc.getElementById('hud-player-stamina-fill'),
        hudCombo: doc.getElementById('hud-combo'),
        hudParry: doc.getElementById('hud-parry')
      };
      this._dummy = { name: '', pct: -1, txt: '', down: null, stunned: null };
      this._player = { hp: -1, st: -1, cls: '' };
      this._combo = { n: -1, hot: null };
      this._parry = { n: -1 };
      this.els = els;

      var self = this;
      function on(el, fn) {
        if (el && fn) el.addEventListener('click', function (event) { event.preventDefault(); fn(event); });
      }
      on(els.btnStart, handlers.onStart);
      on(els.btnTraining, handlers.onTraining);
      on(els.btnPause, handlers.onPause);
      on(els.btnResume, handlers.onResume);
      on(els.btnQuit, handlers.onQuit);
      on(els.btnIntroStart, handlers.onIntroStart);
      on(els.btnIntroBack, handlers.onIntroBack);
      on(els.btnRetry, handlers.onRetry);
      on(els.btnResultMenu, handlers.onResultMenu);
      on(els.btnControls, function () { self.toggleControls(); });

      if (els.version && DS.VERSION) els.version.textContent = 'v' + DS.VERSION;
      return this;
    },

    _hideOverlays: function () {
      if (!this.els) return;
      if (this.els.menu) this.els.menu.hidden = true;
      if (this.els.intro) this.els.intro.hidden = true;
      if (this.els.result) this.els.result.hidden = true;
      if (this.els.pause) this.els.pause.hidden = true;
    },

    showMenu: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.menu.hidden = false;
      this.els.hud.hidden = true;
    },

    /** Pantalla previa a la partida: breve introducción y botón para empezar. */
    showIntro: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.hud.hidden = true;
      if (this.els.intro) this.els.intro.hidden = false;
    },

    /** HUD visible durante la partida o el entrenamiento (sin menús encima). */
    showArena: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.hud.hidden = false;
    },

    /** Pantalla de resultado (victoria o derrota) con las cifras de la sesión. */
    showResult: function (result) {
      if (!this.els) return;
      this._hideOverlays();
      this.els.hud.hidden = true;
      var els = this.els;
      var r = result || {};
      var st = r.stats || {};
      var victory = r.outcome === 'victory';
      if (!els.result) return;
      if (els.resultTitle) els.resultTitle.textContent = victory ? '¡NOCHE SUPERADA!' : 'HAS CAÍDO';
      if (els.resultSub) {
        els.resultSub.textContent = victory
          ? 'Las tres oleadas han caído. El pueblo aguanta hasta el amanecer.'
          : 'Los demonios te superaron en la oleada ' + (r.waveReached || 1) + ' de ' + (r.wavesTotal || 3) + '.';
      }
      var totalMs = Math.max(0, st.timeMs || 0);
      var mins = Math.floor(totalMs / 60000);
      var secs = Math.floor((totalMs % 60000) / 1000);
      if (els.resultTime) els.resultTime.textContent = pad2(mins) + ':' + pad2(secs);
      if (els.resultHits) els.resultHits.textContent = String(st.hits || 0);
      if (els.resultDamage) els.resultDamage.textContent = String(st.damageTaken || 0);
      if (els.resultParries) els.resultParries.textContent = String(st.parries || 0);
      if (els.resultCombo) els.resultCombo.textContent = String(st.maxCombo || 0);
      if (els.resultKills) els.resultKills.textContent = String(st.kills || 0);
      els.result.classList.toggle('is-defeat', !victory);
      els.result.classList.toggle('is-victory', victory);
      if (els.btnRetry) els.btnRetry.textContent = victory ? 'Jugar de nuevo' : 'Reintentar';
      els.result.hidden = false;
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

    /**
     * Panel de objetivo del HUD (maniquí o enemigo): nombre, porcentaje de vida, texto y estados.
     * info: { name, pct (0..100), text, stunned, down }.
     */
    setTargetInfo: function (info) {
      if (!this.els || !this.els.dummyFill) return;
      info = info || {};
      var pct = Math.max(0, Math.min(100, Math.round(info.pct || 0)));
      var down = !!info.down;
      var aturdido = !down && info.stunned === true;
      var name = info.name || '';
      var txt = info.text !== undefined ? String(info.text) : '';
      if (down) pct = 0;
      if (this._dummy.name !== name) {
        if (this.els.dummyName) this.els.dummyName.textContent = name;
        this._dummy.name = name;
      }
      if (this._dummy.pct !== pct) {
        this.els.dummyFill.style.width = pct + '%';
        this._dummy.pct = pct;
      }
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

    /** Barra de vida del maniquí en el HUD (modo entrenamiento). */
    setDummyHp: function (hp, maxHp, alive, stunned) {
      var down = alive === false;
      var aturdido = !down && stunned === true;
      var pct = maxHp > 0 ? (hp / maxHp) * 100 : 0;
      var txt = down ? 'RENACIENDO' : (aturdido ? 'ATURDIDO' : Math.ceil(hp) + '/' + maxHp);
      this.setTargetInfo({ name: 'MANIQUÍ', pct: pct, text: txt, stunned: aturdido, down: down });
    },

    /** Vida y resistencia del jugador; estado para marcar aturdimiento, guardia o caído. */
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
      var cls = state === 'stun' ? 'is-stunned' : (state === 'guard' ? 'is-guard' : (state === 'dead' ? 'is-dead' : ''));
      if (this._player.cls !== cls) {
        this.els.hudPlayer.classList.toggle('is-stunned', cls === 'is-stunned');
        this.els.hudPlayer.classList.toggle('is-guard', cls === 'is-guard');
        this.els.hudPlayer.classList.toggle('is-dead', cls === 'is-dead');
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

    /** Contador de parries acertados. */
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
