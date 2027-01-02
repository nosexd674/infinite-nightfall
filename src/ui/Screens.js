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
        cards: doc.getElementById('screen-cards'),
        cardsList: doc.getElementById('cards-list'),
        cardsSub: doc.getElementById('cards-sub'),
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
        btnPracticeExit: doc.getElementById('btn-practice-exit'),
        btnPracticeNext: doc.getElementById('btn-practice-next'),
        btnPracticeLevel: doc.getElementById('btn-practice-level'),
        practiceShortcuts: doc.getElementById('practice-shortcuts'),
        practiceWave: doc.getElementById('practice-wave'),
        practiceWaveLabel: doc.getElementById('practice-wave-label'),
        practiceWaveSelect: doc.getElementById('practice-wave-select'),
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
        resultLevel: doc.getElementById('result-level'),
        resultXp: doc.getElementById('result-xp'),
        resultUpgrades: doc.getElementById('result-upgrades'),
        resultSynergies: doc.getElementById('result-synergies'),
        resultBoss: doc.getElementById('result-boss'),
        resultCharacter: doc.getElementById('result-character'),
        resultArena: doc.getElementById('result-arena'),
        characterSelect: doc.getElementById('character-select'),
        styleSelect: doc.getElementById('style-select'),
        arenaSelect: doc.getElementById('arena-select'),
        arenaDesc: doc.getElementById('arena-desc'),
        modeSelect: doc.getElementById('mode-select'),
        modeDesc: doc.getElementById('mode-desc'),
        resultMode: doc.getElementById('result-mode'),
        btnPauseRestart: doc.getElementById('btn-pause-restart'),
        menuRecords: doc.getElementById('menu-records'),
        saveNote: doc.getElementById('save-note'),
        audioMusic: doc.getElementById('audio-music'),
        audioSfx: doc.getElementById('audio-sfx'),
        audioMute: doc.getElementById('audio-mute'),
        audioStatus: doc.getElementById('audio-status'),
        uxContrast: doc.getElementById('ux-contrast'),
        touchSize: doc.getElementById('touch-size'),
        touchSizeStatus: doc.getElementById('touch-size-status'),
        qualitySelect: doc.getElementById('quality-select'),
        qualityStatus: doc.getElementById('quality-status'),
        btnKeys: doc.getElementById('btn-keys'),
        keysPanel: doc.getElementById('keys-panel'),
        keysList: doc.getElementById('keys-list'),
        keysReset: doc.getElementById('keys-reset'),
        keysNote: doc.getElementById('keys-note'),
        srAnnouncer: doc.getElementById('sr-announcer'),
        hudEvent: doc.getElementById('hud-event'),
        hudSynergy: doc.getElementById('hud-synergy'),
        hudStatus: doc.getElementById('hud-status'),
        hudPending: doc.getElementById('hud-pending'),
        pausePending: doc.getElementById('pause-pending'),
        characterPreview: doc.getElementById('character-preview'),
        characterName: doc.getElementById('character-name'),
        characterDesc: doc.getElementById('character-desc'),
        characterStats: doc.getElementById('character-stats'),
        hudLevel: doc.getElementById('hud-level'),
        hudLevelText: doc.getElementById('hud-level-text'),
        hudXpFill: doc.getElementById('hud-xp-fill'),
        hudDummy: doc.getElementById('hud-dummy'),
        dummyName: doc.getElementById('hud-dummy-name'),
        dummyFill: doc.getElementById('hud-dummy-fill'),
        dummyText: doc.getElementById('hud-dummy-text'),
        hudPlayer: doc.getElementById('hud-player'),
        playerHpFill: doc.getElementById('hud-player-hp-fill'),
        playerStaminaFill: doc.getElementById('hud-player-stamina-fill'),
        hudCombo: doc.getElementById('hud-combo'),
        hudParry: doc.getElementById('hud-parry'),
        skillH1: doc.getElementById('hud-skill-h1'),
        skillH2: doc.getElementById('hud-skill-h2'),
        skillUlt: doc.getElementById('hud-skill-ult'),
        skillCast: doc.getElementById('hud-skill-cast'),
        canvas: doc.getElementById('game-canvas')
      };
      this._dummy = { name: '', pct: -1, txt: '', down: null, stunned: null, boss: null };
      this._hudDim = null;
      this._focusReturn = null;
      this._player = { hp: -1, st: -1, cls: '' };
      this._combo = { n: -1, hot: null };
      this._parry = { n: -1 };
      this._level = { level: -1, pct: -1, shown: null };
      this._character = '';
      this._arena = '';
      this._event = { key: '' };
      this._status = { key: '' };
      this._pending = -1;
      this._skills = { h1: '', h2: '', ult: '', cast: '' };
      this._audio = { music: -1, sfx: -1, muted: null };
      this._ux = { contrast: null, touchSize: null };
      this._keys = { map: null, capturing: null, note: '' };
      this._sr = { text: '' };
      this._lowN = false;
      this._handlers = handlers;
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
      on(els.btnPracticeExit, handlers.onPracticeExit);
      on(els.btnPracticeNext, handlers.onPracticeNext);
      on(els.btnPracticeLevel, handlers.onPracticeLevel);
      on(els.btnPauseRestart, handlers.onRestartPause);
      on(els.btnIntroStart, handlers.onIntroStart);
      on(els.btnIntroBack, handlers.onIntroBack);
      on(els.btnRetry, handlers.onRetry);
      on(els.btnResultMenu, handlers.onResultMenu);
      function trapTab(box, all) {
        if (!box || !box.addEventListener) return;
        box.addEventListener('keydown', function (event) {
          if (!event || event.key !== 'Tab') return;
          var vis = [], src = typeof all === 'function' ? all() : all;
          for (var i = 0; i < src.length; i++) if (src[i] && !src[i].hidden) vis.push(src[i]);
          if (!vis.length) return;
          var cur = root.document && root.document.activeElement;
          var idx = vis.indexOf(cur);
          if (idx === -1 || (!event.shiftKey && idx === vis.length - 1) || (event.shiftKey && idx === 0)) {
            if (event.preventDefault) event.preventDefault();
            self._focus(event.shiftKey ? vis[vis.length - 1] : vis[0]);
          }
        });
      }
      trapTab(els.pause, [els.btnResume, els.btnPauseRestart, els.btnPracticeNext, els.btnPracticeLevel, els.btnPracticeExit, els.btnQuit]);
      trapTab(els.result, [els.btnRetry, els.btnResultMenu]);
      trapTab(els.intro, [els.btnIntroStart, els.btnIntroBack]);
      trapTab(els.cards, function () { return (els.cardsList && els.cardsList.children) || []; });
      if (els.menu && els.menu.addEventListener) els.menu.addEventListener('keydown', function (event) {
        if (!event || event.key !== 'Escape') return;
        if (els.keysPanel && !els.keysPanel.hidden) { if (event.preventDefault) event.preventDefault(); self.toggleKeys(); }
        else if (els.controlsPanel && !els.controlsPanel.hidden) { if (event.preventDefault) event.preventDefault(); self.toggleControls(); }
      });
      on(els.btnControls, function () { self.toggleControls(); });
      on(els.btnKeys, function () { self.toggleKeys(); });
      if (els.keysReset) els.keysReset.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        if (typeof handlers.onKeysReset === 'function') handlers.onKeysReset();
      });
      if (els.keysList) els.keysList.addEventListener('click', function (event) {
        var t = event && event.target;
        while (t && t !== els.keysList && !(t.getAttribute && t.getAttribute('data-action'))) t = t.parentNode;
        if (!t || t === els.keysList || !t.getAttribute) return;
        if (event && event.preventDefault) event.preventDefault();
        if (typeof handlers.onKeyCapture === 'function') handlers.onKeyCapture(t.getAttribute('data-action'));
      });
      // Tamaño de los controles táctiles (día 33): Pequeño / Normal / Grande.
      if (els.touchSize) els.touchSize.addEventListener('click', function (event) {
        var t = event && event.target;
        while (t && t !== els.touchSize && !(t.getAttribute && t.getAttribute('data-touch-size'))) t = t.parentNode;
        if (!t || t === els.touchSize || !t.getAttribute) return;
        if (event && event.preventDefault) event.preventDefault();
        if (typeof handlers.onUxChange === 'function') handlers.onUxChange({ touchSize: t.getAttribute('data-touch-size') });
      });
      // Calidad visual (día 35): Alta / Media (Android medio).
      if (els.qualitySelect) els.qualitySelect.addEventListener('click', function (event) {
        var t = event && event.target;
        while (t && t !== els.qualitySelect && !(t.getAttribute && t.getAttribute('data-quality'))) t = t.parentNode;
        if (!t || t === els.qualitySelect || !t.getAttribute) return;
        if (event && event.preventDefault) event.preventDefault();
        if (typeof handlers.onUxChange === 'function') handlers.onUxChange({ quality: t.getAttribute('data-quality') });
      });
      // Audio (día 24): volumen de música y de efectos por separado, y silencio.
      function audioChange(change) {
        if (typeof handlers.onAudioChange === 'function') handlers.onAudioChange(change);
      }
      function rangeVol(el) {
        var v = el ? Number(el.value) : NaN;
        return isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0;
      }
      if (els.audioMusic) els.audioMusic.addEventListener('input', function () { audioChange({ music: rangeVol(els.audioMusic) }); });
      if (els.audioSfx) els.audioSfx.addEventListener('input', function () { audioChange({ sfx: rangeVol(els.audioSfx) }); });
      if (els.audioMute) els.audioMute.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        audioChange({ muted: !(self._audio && self._audio.muted) });
      });
      // Accesibilidad (día 28): opción opcional «Contraste alto», guardada en el guardado v2.
      if (els.uxContrast) els.uxContrast.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        if (typeof handlers.onUxChange === 'function') handlers.onUxChange({ highContrast: !(self._ux && self._ux.contrast) });
      });
      // Selector de personaje (día 16): un botón por personaje, con delegación de clic.
      if (els.characterSelect) {
        els.characterSelect.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.characterSelect && !(t.getAttribute && t.getAttribute('data-character'))) t = t.parentNode;
          if (!t || t === els.characterSelect) return;
          event.preventDefault();
          if (typeof handlers.onSelectCharacter === 'function') handlers.onSelectCharacter(t.getAttribute('data-character'));
        });
      }
      // Selector de oleada inicial de Práctica (día 50).
      if (els.practiceWaveSelect) {
        els.practiceWaveSelect.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.practiceWaveSelect && !(t.getAttribute && t.getAttribute('data-wave'))) t = t.parentNode;
          if (!t || t === els.practiceWaveSelect) return;
          event.preventDefault();
          if (typeof handlers.onSelectPracticeWave === 'function') handlers.onSelectPracticeWave(Number(t.getAttribute('data-wave')));
        });
      }
      // Selector de estilo alternativo (día 39): botones dentro del menú actual.
      if (els.styleSelect) {
        els.styleSelect.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.styleSelect && !(t.getAttribute && t.getAttribute('data-style') !== null && t.getAttribute && t.getAttribute('data-style') !== undefined)) t = t.parentNode;
          if (!t || t === els.styleSelect) return;
          event.preventDefault();
          if (typeof handlers.onSelectStyle === 'function') handlers.onSelectStyle(t.getAttribute('data-style') || '');
        });
      }
      // Selector de arena (día 18): un botón por arena, con delegación de clic.
      if (els.arenaSelect) {
        els.arenaSelect.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.arenaSelect && !(t.getAttribute && t.getAttribute('data-arena'))) t = t.parentNode;
          if (!t || t === els.arenaSelect) return;
          event.preventDefault();
          if (typeof handlers.onSelectArena === 'function') handlers.onSelectArena(t.getAttribute('data-arena'));
        });
      }
      // Selector de modo de juego (día 21): un botón por modo, con delegación de clic.
      if (els.modeSelect) {
        els.modeSelect.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.modeSelect && !(t.getAttribute && t.getAttribute('data-mode'))) t = t.parentNode;
          if (!t || t === els.modeSelect) return;
          event.preventDefault();
          if (typeof handlers.onSelectMode === 'function') handlers.onSelectMode(t.getAttribute('data-mode'));
        });
      }
      // Cartas de mejora: un listener delegado; cada carta es un <button data-card="i">.
      if (els.cardsList) {
        els.cardsList.addEventListener('click', function (event) {
          var t = event.target;
          while (t && t !== els.cardsList && !(t.getAttribute && t.getAttribute('data-card') !== null)) t = t.parentNode;
          if (!t || t === els.cardsList) return;
          event.preventDefault();
          var idx = parseInt(t.getAttribute('data-card'), 10);
          if (!(idx >= 0) || typeof handlers.onPickCard !== 'function') return;
          handlers.onPickCard(idx);
        });
      }

      if (els.version && DS.VERSION) els.version.textContent = 'v' + DS.VERSION;
      // Botones de remapeo (día 33) a partir de DS.KEY_CONFIG.
      if (els.keysList && DS.KEY_CONFIG && DS.KEY_CONFIG.actions) {
        while (els.keysList.firstChild) els.keysList.removeChild(els.keysList.firstChild);
        var keyActs = DS.KEY_CONFIG.actions;
        for (var ki = 0; ki < keyActs.length; ki++) {
          var kb = doc.createElement('button');
          kb.type = 'button';
          kb.className = 'key-btn';
          kb.setAttribute('data-action', keyActs[ki].action);
          kb.textContent = keyActs[ki].label;
          els.keysList.appendChild(kb);
        }
      }
      // Botones de personaje a partir de los datos (DS.CHARACTER_CONFIG).
      if (els.characterSelect && DS.Characters && DS.Characters.list) {
        while (els.characterSelect.firstChild) els.characterSelect.removeChild(els.characterSelect.firstChild);
        var chars = DS.Characters.list();
        for (var ci = 0; ci < chars.length; ci++) {
          var ch = chars[ci];
          var cbtn = doc.createElement('button');
          cbtn.type = 'button';
          cbtn.className = 'character-btn';
          cbtn.setAttribute('data-character', ch.id);
          cbtn.setAttribute('role', 'radio');
          cbtn.setAttribute('aria-label', ch.name + ': ' + ch.desc);
          cbtn.textContent = ch.short || ch.name;
          els.characterSelect.appendChild(cbtn);
        }
        if (DS.Characters.defaultId) this.setCharacter(DS.Characters.get(DS.Characters.defaultId()));
      }
      // Botones de arena a partir de los datos (DS.ARENA_CONFIG → DS.Arena).
      if (els.arenaSelect && DS.Arena && DS.Arena.list) {
        while (els.arenaSelect.firstChild) els.arenaSelect.removeChild(els.arenaSelect.firstChild);
        var arenas = DS.Arena.list();
        for (var ai = 0; ai < arenas.length; ai++) {
          var ar = arenas[ai];
          var abtn = doc.createElement('button');
          abtn.type = 'button';
          abtn.className = 'arena-btn';
          abtn.setAttribute('data-arena', ar.id);
          abtn.setAttribute('role', 'radio');
          abtn.setAttribute('aria-label', ar.name + ': ' + ar.desc);
          abtn.textContent = ar.short || ar.name;
          els.arenaSelect.appendChild(abtn);
        }
        this.setArena(DS.Arena.get(DS.Arena.defaultId()));
      }
      // Botones de modo de juego a partir de los datos (DS.MODE_CONFIG → DS.ModeConfig, día 21).
      if (els.modeSelect && DS.ModeConfig && DS.ModeConfig.list) {
        while (els.modeSelect.firstChild) els.modeSelect.removeChild(els.modeSelect.firstChild);
        var modes = DS.ModeConfig.list();
        for (var mi = 0; mi < modes.length; mi++) {
          var md = modes[mi];
          var mbtn = doc.createElement('button');
          mbtn.type = 'button';
          mbtn.className = 'mode-btn';
          mbtn.setAttribute('data-mode', md.id);
          mbtn.setAttribute('role', 'radio');
          mbtn.setAttribute('aria-label', md.name + ': ' + md.desc);
          mbtn.textContent = md.short || md.name;
          els.modeSelect.appendChild(mbtn);
        }
        this.setMode(DS.ModeConfig.resolve(DS.ModeConfig.defaultId()));
      }
      if (els.practiceWaveSelect && DS.ModeConfig) {
        while (els.practiceWaveSelect.firstChild) els.practiceWaveSelect.removeChild(els.practiceWaveSelect.firstChild);
        var pm = DS.ModeConfig.get('practice');
        var pwaves = (pm && pm.startWaves) || [1];
        for (var wi = 0; wi < pwaves.length; wi++) {
          var wbtn = doc.createElement('button');
          wbtn.type = 'button';
          wbtn.className = 'mode-btn wave-btn';
          wbtn.setAttribute('data-wave', String(pwaves[wi]));
          wbtn.setAttribute('role', 'radio');
          wbtn.setAttribute('aria-label', 'Oleada inicial ' + pwaves[wi]);
          wbtn.textContent = String(pwaves[wi]);
          els.practiceWaveSelect.appendChild(wbtn);
        }
        this.setPracticeWave(1);
      }
      return this;
    },

    /** Récords guardados en el menú (día 22): «Récords: Supervivencia: oleada 7 · … · Arcade:
        completado en 03:12» o el texto de que aún no hay marca. Día 38: en un modo con récord por
        personaje (Desafío) se muestra una marca por personaje con el que exista. */
    setRecords: function (records) {
      if (!this.els || !this.els.menuRecords) return;
      var parts = [];
      if (DS.ModeRecords && DS.ModeConfig && DS.ModeConfig.list) {
        var modes = DS.ModeConfig.list();
        for (var i = 0; i < modes.length; i++) {
          var md = modes[i];
          if (!md.record) continue;
          var label = md.short || md.name;
          if (md.record && md.record.perCharacter) {
            var chars = (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.order) || [];
            for (var ci = 0; ci < chars.length; ci++) {
              var cid = chars[ci];
              var crec = DS.ModeRecords.get(records, md.id, cid);
              if (!crec) continue;
              var ch = DS.Characters && DS.Characters.get ? DS.Characters.get(cid) : null;
              parts.push(label + ' ' + ((ch && ch.short) || cid) + ': ' + DS.ModeRecords.summary(md.id, crec));
            }
          } else {
            var rec = DS.ModeRecords.get(records, md.id);
            if (rec) parts.push(label + ': ' + DS.ModeRecords.summary(md.id, rec));
          }
        }
      }
      this.els.menuRecords.textContent = parts.length
        ? 'Récords: ' + parts.join(' · ')
        : 'Récords: aún no hay marca guardada.';
    },

    /** Aviso discreto del guardado (día 22): texto o null para ocultarlo. */
    setSaveNote: function (text) {
      if (!this.els || !this.els.saveNote) return;
      var el = this.els.saveNote;
      el.hidden = !text;
      el.textContent = text || '';
    },

    /** Muestra el modo elegido en el menú (día 21): botón activo y descripción. */
    setMode: function (mode) {
      if (!this.els || !mode) return;
      var els = this.els;
      if (els.modeSelect) {
        var btns = els.modeSelect.querySelectorAll ? els.modeSelect.querySelectorAll('button[data-mode]') : [];
        for (var i = 0; i < btns.length; i++) {
          var on = btns[i].getAttribute('data-mode') === mode.id;
          btns[i].classList.toggle('is-selected', on);
          btns[i].setAttribute('aria-checked', String(on));
        }
      }
      if (els.modeDesc) els.modeDesc.textContent = 'Modo: ' + mode.name + ' · ' + (mode.desc || '');
      if (els.btnStart) els.btnStart.textContent = mode.practice ? 'Empezar práctica' : 'Iniciar partida';
      if (els.practiceWave) els.practiceWave.hidden = !mode.practice;
    },

    /** Oleada inicial elegida en Práctica (día 50): botón activo y etiqueta. */
    setPracticeWave: function (wave) {
      if (!this.els) return;
      var els = this.els, n = Math.floor(Number(wave)) || 1;
      this._practiceWave = n;
      if (els.practiceWaveSelect) {
        var btns = els.practiceWaveSelect.querySelectorAll ? els.practiceWaveSelect.querySelectorAll('button[data-wave]') : [];
        for (var i = 0; i < btns.length; i++) {
          var on = Number(btns[i].getAttribute('data-wave')) === n;
          btns[i].classList.toggle('is-selected', on);
          btns[i].setAttribute('aria-checked', String(on));
        }
      }
      if (els.practiceWaveLabel) els.practiceWaveLabel.textContent = 'Oleada inicial: ' + n;
    },

    /** Muestra la arena elegida en el menú (día 18): botón activo y descripción. */
    setArena: function (arena) {
      if (!this.els || !arena) return;
      this._arena = arena.id;
      var els = this.els;
      if (els.arenaSelect) {
        var btns = els.arenaSelect.querySelectorAll ? els.arenaSelect.querySelectorAll('button[data-arena]') : [];
        for (var i = 0; i < btns.length; i++) {
          var on = btns[i].getAttribute('data-arena') === arena.id;
          btns[i].classList.toggle('is-selected', on);
          btns[i].setAttribute('aria-checked', String(on));
        }
      }
      if (els.arenaDesc) els.arenaDesc.textContent = 'Arena: ' + arena.name + ' · ' + (arena.desc || '');
    },

    /** Evento temporal del HUD (día 18): info = { name, short, phase, ... } o null.
        Durante el aviso parpadea (clase is-warn); después queda fijo con el nombre. */
    setEvent: function (info) {
      if (!this.els || !this.els.hudEvent) return;
      var el = this.els.hudEvent;
      var txt = info ? ('EVENTO: ' + (info.name || '') + ' · ' + (info.phase === 'warn' ? 'EN CAMINO' : 'ACTIVO')) : '';
      var warn = !!(info && info.phase === 'warn');
      var key = txt + '|' + (warn ? '1' : '0');
      if (this._event.key === key) return;
      this._event.key = key;
      el.hidden = !info;
      el.textContent = txt;
      el.classList.toggle('is-warn', warn);
      if (info) {
        el.setAttribute('title', info.desc || '');
        el.style.borderColor = info.color || '';
        el.style.color = warn ? '' : (info.color || '');
      }
    },

    /** Efecto temporal sobre el jugador (día 19): ralentización del controlador.
        info = { mul, msLeft } o null. Muestra «RALENTIZADO · Ns» en #hud-status. */
    setStatus: function (info) {
      if (!this.els || !this.els.hudStatus) return;
      var el = this.els.hudStatus;
      var txt = info ? ('RALENTIZADO · ' + Math.max(1, Math.ceil((info.msLeft || 0) / 1000)) + 's') : '';
      if (this._status.key === txt) return;
      this._status.key = txt;
      el.hidden = !info;
      el.textContent = txt;
    },

    /** Muestra el personaje elegido en el menú: botón activo, nombre, descripción, cifras y
        vista previa dibujada con el propio Player (día 16). */
    setCharacter: function (ch, styleId) {
      if (!this.els || !ch) return;
      this._character = ch.id;
      this._style = styleId || '';
      var doc = root.document;
      var els = this.els;
      var view = (DS.Characters && DS.Characters.build) ? DS.Characters.build(ch.id, this._style) : ch;
      if (!view) view = ch;
      if (els.characterSelect) {
        var btns = els.characterSelect.querySelectorAll ? els.characterSelect.querySelectorAll('button[data-character]') : [];
        for (var i = 0; i < btns.length; i++) {
          var on = btns[i].getAttribute('data-character') === ch.id;
          btns[i].classList.toggle('is-selected', on);
          btns[i].setAttribute('aria-checked', String(on));
        }
      }
      if (els.styleSelect) {
        while (els.styleSelect.firstChild) els.styleSelect.removeChild(els.styleSelect.firstChild);
        var styles = (DS.Characters && DS.Characters.stylesFor) ? DS.Characters.stylesFor(ch.id) : [];
        els.styleSelect.hidden = !styles.length;
        if (styles.length) {
          var opts = [{ id: '', short: 'Base' }].concat(styles);
          for (var si = 0; si < opts.length; si++) {
            var sbtn = doc.createElement('button');
            sbtn.type = 'button';
            sbtn.className = 'mode-btn style-btn';
            if (sbtn.classList) sbtn.classList.toggle('is-selected', (opts[si].id || '') === this._style);
            sbtn.setAttribute('data-style', opts[si].id || '');
            sbtn.setAttribute('role', 'radio');
            sbtn.setAttribute('aria-checked', String((opts[si].id || '') === this._style));
            sbtn.textContent = opts[si].short || opts[si].name;
            els.styleSelect.appendChild(sbtn);
          }
        }
      }
      if (els.characterName) els.characterName.textContent = view.name;
      if (els.characterDesc) els.characterDesc.textContent = view.desc;
      if (els.characterStats) {
        var dmg = Math.round((view.damageMul || 1) * 100);
        els.characterStats.textContent = 'PV ' + view.maxHp + ' · Vel ' + view.speed + ' · Daño ×' +
          (dmg / 100).toFixed(2).replace('.', ',') + ' · Cadena ' + (view.lightChain ? view.lightChain.length : 0) + ' golpes';
      }
      // Vista previa: el mismo dibujo del jugador sobre un lienzo pequeño.
      if (els.characterPreview && els.characterPreview.getContext && DS.Player) {
        try {
          var cv = els.characterPreview;
          var c2 = cv.getContext('2d');
          if (c2) {
            c2.clearRect(0, 0, cv.width, cv.height);
            var preview = new DS.Player({ character: ch.id });
            preview.reset(cv.width / 2, cv.height / 2 + 4);
            preview.characterId = ch.id;
            preview.styleId = view.sprite || '';
            preview.draw(c2, { x: 0, y: 0 });
          }
        } catch (e) { /* la vista previa es decorativa: sin contexto no falla */ }
      }
    },

    /** Cambia el estilo alternativo mostrado sin cambiar de personaje (día 39). */
    setStyle: function (styleId) {
      if (!this.els || !this._character) return;
      var ch = DS.Characters && DS.Characters.get ? DS.Characters.get(this._character) : null;
      if (ch) this.setCharacter(ch, styleId || '');
    },

    /** Enfoca un elemento sin lanzar si no puede (pruebas, navegadores sin focus). Día 28. */
    _focus: function (el) {
      if (!el || typeof el.focus !== 'function') return false;
      try { el.focus({ preventScroll: true }); return true; } catch (e) {
        try { el.focus(); return true; } catch (e2) { return false; }
      }
    },

    /** Sincroniza el botón de contraste alto del menú (día 28). */
    setUx: function (settings) {
      if (!this.els || !settings) return;
      var a = this._ux || (this._ux = { contrast: null, touchSize: null, quality: null });
      var hc = !!settings.highContrast;
      if (hc !== a.contrast) {
        if (this.els.uxContrast) {
          this.els.uxContrast.textContent = hc ? 'Contraste alto: sí' : 'Contraste alto: no';
          if (this.els.uxContrast.setAttribute) this.els.uxContrast.setAttribute('aria-pressed', String(hc));
        }
        a.contrast = hc;
      }
      // Día 33: tamaño de los controles táctiles (Pequeño / Normal / Grande).
      var sizes = (DS.TOUCH_CONFIG && DS.TOUCH_CONFIG.sizes) || { small: 0.85, normal: 1, large: 1.2 };
      var ts = settings.touchSize;
      if (typeof ts !== 'string' || !sizes[ts]) ts = 'normal';
      if (ts !== a.touchSize) {
        if (this.els.touchSize && this.els.touchSize.querySelectorAll) {
          var btns = this.els.touchSize.querySelectorAll('button[data-touch-size]');
          for (var i = 0; i < btns.length; i++) {
            var on = btns[i].getAttribute('data-touch-size') === ts;
            btns[i].classList.toggle('is-selected', on);
            btns[i].setAttribute('aria-checked', String(on));
          }
        }
        if (this.els.touchSizeStatus) {
          var labels = (DS.TOUCH_CONFIG && DS.TOUCH_CONFIG.sizeLabels) || { small: 'Pequeño', normal: 'Normal', large: 'Grande' };
          this.els.touchSizeStatus.textContent = 'Tamaño táctil: ' + (labels[ts] || ts) + '. Ajusta el joystick y los botones sin tapar la acción ni las cartas.';
        }
        a.touchSize = ts;
      }
      // Día 35: perfil de calidad visual (Alta / Media).
      var qdefs = (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.profiles) || { high: 1, medium: 1 };
      var q = settings.quality;
      if (typeof q !== 'string' || !Object.prototype.hasOwnProperty.call(qdefs, q)) q = 'high';
      if (q !== a.quality) {
        if (this.els.qualitySelect && this.els.qualitySelect.querySelectorAll) {
          var qbtns = this.els.qualitySelect.querySelectorAll('button[data-quality]');
          for (var j = 0; j < qbtns.length; j++) {
            var qon = qbtns[j].getAttribute('data-quality') === q;
            qbtns[j].classList.toggle('is-selected', qon);
            qbtns[j].setAttribute('aria-checked', String(qon));
          }
        }
        if (this.els.qualityStatus) {
          var qlabels = (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.labels) || { high: 'Alta', medium: 'Media' };
          var qnotes = (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.notes) || {};
          this.els.qualityStatus.textContent = 'Calidad visual: ' + (qlabels[q] || q) + '. ' + (qnotes[q] || '');
        }
        a.quality = q;
      }
    },

    /** Atenúa los paneles informativos del HUD si el jugador está debajo (día 28, QA BUG-03). */
    setHudDimmed: function (dimmed) {
      if (!this.els || !this.els.hud) return;
      var on = !!dimmed;
      if (this._hudDim === on) return;
      this._hudDim = on;
      this.els.hud.classList.toggle('is-player-under', on);
    },

    overlaps: function (a, b, pad) {
      if (!a || !b) return false;
      pad = pad || 0;
      return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
    },

    _setPausedClass: function (on) {
      var body = root.document && root.document.body;
      if (!body || !body.classList || typeof body.classList.add !== 'function') return;
      if (on) body.classList.add('is-paused'); else body.classList.remove('is-paused');
    },

    _hideOverlays: function () {
      if (!this.els) return;
      this._setPausedClass(false);
      if (this.els.menu) this.els.menu.hidden = true;
      if (this.els.intro) this.els.intro.hidden = true;
      if (this.els.result) this.els.result.hidden = true;
      if (this.els.cards) this.els.cards.hidden = true;
      if (this.els.pause) this.els.pause.hidden = true;
      if (this.els.controlsPanel) { this.els.controlsPanel.hidden = true; if (this.els.btnControls) this.els.btnControls.setAttribute('aria-expanded', 'false'); }
      if (this.els.keysPanel) { this.els.keysPanel.hidden = true; if (this.els.btnKeys) this.els.btnKeys.setAttribute('aria-expanded', 'false'); }
      if (this.els.srAnnouncer) this.els.srAnnouncer.textContent = '';
      if (this._sr) this._sr.text = '';
      this._cardsOpen = false;
      this._cardsPaused = false;
    },

    showMenu: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.menu.hidden = false;
      this.els.hud.hidden = true;
      this._focusReturn = null;
      this._focus(this.els.btnStart);
    },

    /** Pantalla previa a la partida: breve introducción y botón para empezar. */
    showIntro: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.hud.hidden = true;
      if (this.els.intro) this.els.intro.hidden = false;
      this._focus(this.els.btnIntroStart);
    },

    /** HUD visible durante la partida o el entrenamiento (sin menús encima). */
    showArena: function () {
      if (!this.els) return;
      this._hideOverlays();
      this.els.hud.hidden = false;
      this._focus(this.els.canvas);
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
      // Modo de juego (día 21): si el resultado no trae modo (resultados antiguos o de prueba),
      // se muestra como partida de supervivencia.
      var mode = r.mode || (DS.ModeConfig ? DS.ModeConfig.resolve('survival') : null) || { id: 'survival', name: 'Supervivencia infinita', kind: 'endless', labelUnit: 'Oleada', waves: 10 };
      var arcade = mode.kind === 'arcade';
      var modeFull = (DS.ModeConfig && mode.id) ? (DS.ModeConfig.get(mode.id) || mode) : mode;
      var finite = arcade || modeFull.endless === false;
      var unit = (modeFull.labelUnit || 'Oleada').toLowerCase();
      if (els.resultTitle) els.resultTitle.textContent = victory ? '¡NOCHE SUPERADA!' : 'HAS CAÍDO';
      if (els.resultSub) {
        var reached = r.waveReached || 1;
        var milestone = r.wavesTotal || (finite ? (mode.waves || 5) : 10);
        if (finite) {
          els.resultSub.textContent = victory
            ? (arcade ? 'Modo Arcade completado: las ' + milestone + ' rondas y el jefe final han caído.'
              : 'Modo ' + mode.name + ' completado: las ' + milestone + ' ' + unit + 's han caído.')
            : 'Los demonios te superaron en la ' + unit + ' ' + reached + ' de ' + milestone + '.';
        } else {
          els.resultSub.textContent = victory
            ? 'Las diez oleadas han caído. El pueblo aguanta hasta el amanecer.'
            : (reached > milestone
              ? 'Los demonios te superaron en la oleada ' + reached + '. Superaste el hito de ' + milestone + ' oleadas.'
              : 'Los demonios te superaron en la oleada ' + reached + ' de ' + milestone + '.');
        }
      }
      // Modo y récord de la sesión (día 21): «Modo: … · Récord de la sesión: … · ¡NUEVO RÉCORD!».
      if (els.resultMode) {
        var recTxt = '';
        if (r.record && DS.ModeRecords) {
          recTxt = ' · Récord de la sesión: ' + DS.ModeRecords.summary(mode.id, r.record) + (r.newRecord ? ' · ¡NUEVO RÉCORD!' : '');
        }
        els.resultMode.textContent = 'Modo: ' + mode.name + recTxt;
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
      if (els.resultLevel) els.resultLevel.textContent = String(r.level || 1);
      if (els.resultXp) els.resultXp.textContent = String(r.xpEarned || 0);
      if (els.resultUpgrades) {
        var ups = Array.isArray(r.upgrades) ? r.upgrades : [];
        if (ups.length === 0) {
          els.resultUpgrades.textContent = 'Mejoras: ninguna';
        } else {
          var parts = [];
          for (var i = 0; i < ups.length; i++) parts.push(ups[i].name + (ups[i].level > 1 ? ' ×' + ups[i].level : ''));
          els.resultUpgrades.textContent = 'Mejoras: ' + parts.join(' · ');
        }
      }
      if (els.resultSynergies) {
        var syn = Array.isArray(r.synergies) ? r.synergies : [];
        if (syn.length === 0) {
          els.resultSynergies.textContent = 'Sinergias: ninguna';
        } else {
          var sParts = [];
          for (var s = 0; s < syn.length; s++) sParts.push(syn[s].name + (syn[s].desc ? ': ' + syn[s].desc : ''));
          els.resultSynergies.textContent = 'Sinergias: ' + sParts.join(' · ');
        }
      }
      // Personaje usado en la partida (día 16).
      if (els.resultCharacter) {
        els.resultCharacter.textContent = 'Personaje: ' + (r.character && r.character.name ? r.character.name : 'Tanjiro Kamado');
      }
      // Arena usada en la partida (día 18).
      if (els.resultArena) {
        els.resultArena.textContent = 'Arena: ' + (r.arena && r.arena.name ? r.arena.name : 'Patio de la Casa Mariposa');
      }
      // Registro del jefe (día 15): nombre, si se superó, fase alcanzada, daño y tiempo.
      if (els.resultBoss) {
        var b = r.boss;
        if (!b) {
          els.resultBoss.textContent = 'Jefe: no encontrado';
        } else {
          var bSecs = Math.max(0, Math.round((b.combatTimeMs || 0) / 1000));
          els.resultBoss.textContent = 'Jefe: ' + b.name + ' · ' + (b.defeated ? 'derrotado' : 'no superado') +
            ' · fase ' + (b.phasesReached || 1) + ' · ' + (b.damageDealt || 0) + ' de daño · ' + bSecs + ' s';
        }
      }
      els.result.classList.toggle('is-defeat', !victory);
      els.result.classList.toggle('is-victory', victory);
      if (els.btnRetry) els.btnRetry.textContent = victory ? 'Jugar de nuevo' : 'Reintentar';
      els.result.hidden = false;
      this._lowN = false;
      this.announce('Fin de la partida: ' + (victory ? 'noche superada, has ganado' : 'has caído'));
      this._focus(els.btnRetry);
    },

    /** Muestra la oferta de 3 cartas de mejora (o la oculta si offer es null). */
    showCards: function (offer) {
      if (!this.els || !this.els.cards || !this.els.cardsList) return;
      if (!offer || !offer.length) {
        this.hideCards();
        return;
      }
      var doc = root.document;
      var list = this.els.cardsList;
      while (list.firstChild) list.removeChild(list.firstChild);
      for (var i = 0; i < offer.length; i++) {
        var c = offer[i];
        var btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'card';
        btn.setAttribute('data-card', String(i));
        btn.setAttribute('data-upgrade', c.id);
        btn.setAttribute('aria-label', (i + 1) + ': ' + c.name + '. ' + c.desc);
        var key = doc.createElement('span');
        key.className = 'card-key';
        key.textContent = String(i + 1);
        var name = doc.createElement('span');
        name.className = 'card-name';
        name.textContent = c.name;
        var desc = doc.createElement('span');
        desc.className = 'card-desc';
        desc.textContent = c.desc;
        var lvl = doc.createElement('span');
        lvl.className = 'card-lvl';
        lvl.textContent = (c.maxLevel > 1 ? 'Mejora ' + c.level + '/' + c.maxLevel : 'Mejora única');
        btn.appendChild(key);
        btn.appendChild(name);
        btn.appendChild(desc);
        // Sinergia que se activa al elegir esta carta (si la hay): se ve en la propia carta.
        if (c.synergy) {
          var synEl = doc.createElement('span');
          synEl.className = 'card-syn';
          synEl.textContent = 'Sinergia: ' + c.synergy;
          btn.appendChild(synEl);
          btn.setAttribute('aria-label', (i + 1) + ': ' + c.name + '. ' + c.desc + ' Activa la sinergia ' + c.synergy + '.');
        }
        // Aviso de mejora condicional (día 47): activa o no según el estilo equipado.
        if (c.notice) {
          var noteEl = doc.createElement('span');
          noteEl.className = 'card-syn' + (c.inactive ? ' card-syn-off' : '');
          noteEl.textContent = c.notice;
          btn.appendChild(noteEl);
          btn.setAttribute('aria-label', (i + 1) + ': ' + c.name + '. ' + c.desc + ' ' + c.notice);
        }
        btn.appendChild(lvl);
        list.appendChild(btn);
      }
      if (this.els.cardsSub) this.els.cardsSub.textContent = 'Elige una de las tres cartas. La partida sigue después.';
      this.els.cards.hidden = false;
      // El HUD se oculta mientras se elige: el panel de cartas no lo tapa (día 48).
      if (this.els.hud) this.els.hud.hidden = true;
      this._cardsOpen = true;
      this.announce('Subiste de nivel: elige una de las tres cartas.');
      // Día 28: el foco entra en la primera carta (se elige con Intro/Espacio, 1/2/3 o toque).
      this._focus(list.firstChild);
    },

    hideCards: function () {
      if (!this.els || !this.els.cards) return;
      this.els.cards.hidden = true;
      if (this._cardsOpen && this.els.hud) this.els.hud.hidden = false;
      if (this._cardsOpen) this._focus(this.els.canvas);
      this._cardsOpen = false;
    },

    /**
     * Nivel y barra de XP del HUD de partida. level = null oculta el bloque (entrenamiento).
     */
    setLevelInfo: function (level, xp, xpNeeded) {
      if (!this.els || !this.els.hudLevel) return;
      if (level === null || level === undefined) {
        if (this._level.shown !== false) {
          this.els.hudLevel.hidden = true;
          this._level.shown = false;
        }
        return;
      }
      if (this._level.shown !== true) {
        this.els.hudLevel.hidden = false;
        this._level.shown = true;
      }
      var lv = Math.max(1, Math.floor(level));
      if (this._level.level !== lv) {
        if (this.els.hudLevelText) this.els.hudLevelText.textContent = 'NIVEL ' + lv;
        this._level.level = lv;
      }
      var pct = xpNeeded > 0 ? Math.max(0, Math.min(100, Math.round((xp / xpNeeded) * 100))) : 0;
      if (this._level.pct !== pct) {
        if (this.els.hudXpFill) this.els.hudXpFill.style.width = pct + '%';
        this._level.pct = pct;
      }
    },

    /** ¿Pausa abierta? (Día 53: oculta el cartel central). */
    isPauseOpen: function () {
      return !!(this.els && this.els.pause && !this.els.pause.hidden);
    },

    showPause: function (practice) {
      if (!this.els) return;
      if (this.els.btnPracticeExit) this.els.btnPracticeExit.hidden = !practice;
      if (this.els.practiceShortcuts) this.els.practiceShortcuts.hidden = !practice;
      if (this.els.btnPracticeNext) this.els.btnPracticeNext.hidden = !practice;
      if (this.els.btnPracticeLevel) this.els.btnPracticeLevel.hidden = !practice;
      if (this.els.btnQuit) this.els.btnQuit.hidden = !!practice;
      if (this.els.cards && !this.els.cards.hidden) { this._cardsPaused = true; this.els.cards.hidden = true; }
      if (root.document) this._focusReturn = root.document.activeElement || null;
      this._setPausedClass(true);
      this.els.pause.hidden = false;
      this._focus(this.els.btnResume);
    },

    hidePause: function () {
      if (!this.els) return;
      this._setPausedClass(false);
      if (this.els.pause) this.els.pause.hidden = true;
      var wasCards = this._cardsPaused;
      if (wasCards && this.els.cards) { this.els.cards.hidden = false; this._cardsPaused = false; }
      var back = this._focusReturn;
      this._focusReturn = null;
      if (back && back !== (root.document && root.document.body)) this._focus(back);
      if (!wasCards && this.els.cards && !this.els.cards.hidden && this.els.cardsList && this.els.cardsList.firstChild) this._focus(this.els.cardsList.firstChild);
    },

    /** Sincroniza los controles de audio del menú con los ajustes guardados (día 24). */
    setAudio: function (settings) {
      if (!this.els || !settings) return;
      var a = this._audio || (this._audio = { music: -1, sfx: -1, muted: null });
      var mp = Math.round(Math.max(0, Math.min(1, settings.music)) * 100);
      var sp = Math.round(Math.max(0, Math.min(1, settings.sfx)) * 100);
      var muted = !!settings.muted;
      if (mp !== a.music && this.els.audioMusic) { this.els.audioMusic.value = String(mp); a.music = mp; }
      if (sp !== a.sfx && this.els.audioSfx) { this.els.audioSfx.value = String(sp); a.sfx = sp; }
      if (muted !== a.muted && this.els.audioMute) {
        this.els.audioMute.textContent = muted ? 'Silencio: sí' : 'Silencio: no';
        if (this.els.audioMute.setAttribute) this.els.audioMute.setAttribute('aria-pressed', String(muted));
        a.muted = muted;
      }
    },

    /** Texto de estado del audio en el menú ("activo", "toca la pantalla…", "no disponible…"). */
    setAudioStatus: function (text) {
      if (!this.els || !this.els.audioStatus) return;
      var txt = 'Audio: ' + (text || '');
      if (this._audioStatusText === txt) return;
      this._audioStatusText = txt;
      this.els.audioStatus.textContent = txt;
    },

    toggleControls: function () {
      if (!this.els || !this.els.controlsPanel) return;
      var panel = this.els.controlsPanel, btn = this.els.btnControls;
      panel.hidden = !panel.hidden;
      if (btn) { btn.setAttribute('aria-expanded', String(!panel.hidden)); if (panel.hidden) this._focus(btn); }
    },

    toggleKeys: function () {
      if (!this.els || !this.els.keysPanel) return;
      var panel = this.els.keysPanel, btn = this.els.btnKeys;
      panel.hidden = !panel.hidden;
      if (btn) { btn.setAttribute('aria-expanded', String(!panel.hidden)); if (panel.hidden) this._focus(btn); }
      if (!panel.hidden) {
        var first = (this.els.keysList && this.els.keysList.firstChild) || this.els.keysReset;
        if (first) this._focus(first);
      }
    },

    announce: function (text) {
      if (!this.els || !this.els.srAnnouncer) return false;
      var t = text ? String(text) : '';
      if (!t || this._sr.text === t) return false;
      this._sr.text = t;
      this.els.srAnnouncer.textContent = t;
      return true;
    },

    /** Texto de ayuda del remapeo de teclas (también se anuncia). */
    setKeysNote: function (text) {
      if (!this.els || !this.els.keysNote) return;
      var t = text || '';
      if (this._keys.note === t) return;
      this._keys.note = t;
      this.els.keysNote.textContent = t;
    },

    /** Sincroniza la lista de teclas (día 33): cada botón muestra acción y tecla actual. */
    setKeys: function (map) {
      if (!this.els || !this.els.keysList) return;
      var clean = (DS.KeyMap && DS.KeyMap.sanitize) ? DS.KeyMap.sanitize(map) : (map || {});
      this._keys.map = clean;
      var map2 = clean;
      var btns = this.els.keysList.querySelectorAll ? this.els.keysList.querySelectorAll('button[data-action]') : [];
      for (var i = 0; i < btns.length; i++) {
        var action = btns[i].getAttribute('data-action');
        var label = (DS.KeyMap && DS.KeyMap.actionLabel) ? DS.KeyMap.actionLabel(action) : action;
        var keyTxt = (DS.KeyMap && DS.KeyMap.label) ? DS.KeyMap.label(map2[action]) : map2[action];
        var capturing = this._keys.capturing === action;
        btns[i].textContent = label + ': ' + (capturing ? 'pulsa una tecla…' : keyTxt);
        if (btns[i].setAttribute) {
          btns[i].setAttribute('aria-label', 'Cambiar tecla de ' + label + (capturing ? ': pulsa una tecla' : ': ahora ' + keyTxt));
          btns[i].setAttribute('aria-pressed', String(capturing));
        }
        if (btns[i].classList) btns[i].classList.toggle('is-capturing', capturing);
      }
    },

    /** Entra en modo captura para una acción: el siguiente teclado que llega se propone. */
    setKeyCapture: function (action, message) {
      if (!this.els) return;
      this._keys.capturing = action || null;
      if (this.els.keysNote) this._keys.note = null;
      this.setKeysNote(message || 'Pulsa la nueva tecla. Esc cancela.');
      this.setKeys(this._keys.map || (DS.KeyMap && DS.KeyMap.defaults ? DS.KeyMap.defaults() : {}));
    },

    /** Sale del modo captura y muestra el resultado (cambio hecho, conflicto o cancelado). */
    endKeyCapture: function (message) {
      if (!this.els) return;
      this._keys.capturing = null;
      this.setKeys(this._keys.map || (DS.KeyMap && DS.KeyMap.defaults ? DS.KeyMap.defaults() : {}));
      if (message !== undefined) {
        this._keys.note = null;
        this.setKeysNote(message);
      }
    },

    // Día 27: los textos del HUD que se refrescan cada fotograma (etiqueta de oleada y FPS) solo
    // tocan el DOM cuando cambian. Antes `textContent` se reescribía en cada render aunque fuera el
    // mismo texto (más de 1 000 mutaciones de DOM en 15 s de partida).
    setFps: function (fps) {
      if (!this.els || !this.els.fps) return;
      var txt = fps + ' FPS';
      if (this._fpsText === txt) return;
      this._fpsText = txt;
      this.els.fps.textContent = txt;
    },

    /** Sinergias activas en el HUD de partida: lista de nombres (vacía = oculto). */
    setHudSynergies: function (names) {
      if (!this.els || !this.els.hudSynergy) return;
      var txt = names && names.length ? 'SINERGIA: ' + names.join(' · ') : '';
      if (this._synText === txt) return;
      this._synText = txt;
      this.els.hudSynergy.hidden = !txt;
      this.els.hudSynergy.textContent = txt;
    },

    /** Cola de mejoras (día 52): aviso en el HUD y en la pausa, solo si hay subidas pendientes. */
    setPending: function (count) {
      if (!this.els) return;
      var n = count > 0 ? Math.floor(count) : 0;
      if (n === this._pending) return;
      this._pending = n;
      var txt = n > 0 ? '! ' + n + (n === 1 ? ' mejora en cola' : ' mejoras en cola') : '';
      var label = n > 0 ? 'Aviso: ' + n + (n === 1 ? ' mejora en cola' : ' mejoras en cola') : '';
      if (this.els.hudPending) {
        this.els.hudPending.hidden = n <= 0; this.els.hudPending.textContent = txt;
        if (this.els.hudPending.setAttribute) this.els.hudPending.setAttribute('aria-label', label);
      }
      if (this.els.pausePending) {
        this.els.pausePending.hidden = n <= 0; this.els.pausePending.textContent = n > 0 ? ' · ' + txt : '';
        if (this.els.pausePending.setAttribute) this.els.pausePending.setAttribute('aria-label', label);
      }
    },

    setSceneLabel: function (text) {
      if (!this.els || !this.els.scene) return;
      if (this._sceneText === text) return;
      this._sceneText = text;
      this.els.scene.textContent = text;
      if (/^(Oleada|Ronda)\b/.test(String(text || ''))) this.announce(text);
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
      var boss = info.boss === true || / · FASE [0-9]+$/.test(name);
      if (down) pct = 0;
      if (this._dummy.name !== name) {
          if (boss && name) this.announce('Jefe: ' + name);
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
      if (this._dummy.boss !== boss) {
        if (this.els.hudDummy) this.els.hudDummy.classList.toggle('is-boss', boss);
        this._dummy.boss = boss;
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
      // Día 33: «vida baja» se anuncia una sola vez al cruzar el 25 %; se rearma al recuperarse.
      var low = maxHp > 0 && hp > 0 && (hp / maxHp) <= 0.25;
      if (low && !this._lowN) {
        this._lowN = true;
        this.announce('Vida baja: ' + Math.max(0, Math.ceil(hp)) + ' de ' + Math.ceil(maxHp) + ' PV');
      } else if (!low) {
        this._lowN = false;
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

    /**
     * Habilidades del HUD (día 17): estado de H1/H2/ULT (enfriamiento en segundos o «listo»)
     * y nombre de la habilidad en curso mientras se lanza. list = [{ slot, name, cooldownLeft,
     * ready }]; cast = { slot, name, ... } o null.
     */
    setSkills: function (list, cast) {
      if (!this.els) return;
      if (!this._skills) this._skills = { h1: '', h2: '', ult: '', cast: '' };
      var labels = { h1: 'H1', h2: 'H2', ult: 'ULT' };
      var els = { h1: this.els.skillH1, h2: this.els.skillH2, ult: this.els.skillUlt };
      var arr = list || [];
      var seen = {};
      for (var i = 0; i < arr.length; i++) {
        var s = arr[i];
        var el = els[s.slot];
        if (!el) continue;
        seen[s.slot] = true;
        var cool = s.cooldownLeft > 0;
        var secs = cool ? Math.ceil(s.cooldownLeft / 1000) : 0;
        var txt = labels[s.slot] + ' · ' + (cool ? secs + 's' : 'listo');
        var key = txt + '|' + (cool ? '1' : '0') + '|' + (s.name || '') + '|' + (s.slot === 'ult' ? '1' : '0');
        if (this._skills[s.slot] !== key) {
          el.textContent = txt;
          el.classList.toggle('is-cool', cool);
          el.setAttribute('title', s.name || labels[s.slot]);
          el.setAttribute('aria-label', (s.name || labels[s.slot]) + ': ' + (cool ? secs + ' s de enfriamiento' : 'lista'));
          this._skills[s.slot] = key;
        }
      }
      // Si una habilidad no viene en la lista (personaje sin datos), su chip queda oculto.
      for (var slot in els) {
        if (!els[slot]) continue;
        var hide = !seen[slot];
        if (this._skills[slot + 'Hide'] !== hide) {
          els[slot].hidden = hide;
          this._skills[slot + 'Hide'] = hide;
        }
      }
      var castText = cast && cast.name ? cast.name.toUpperCase() : '';
      if (this.els.skillCast && this._skills.cast !== castText) {
        this.els.skillCast.textContent = castText;
        this._skills.cast = castText;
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
