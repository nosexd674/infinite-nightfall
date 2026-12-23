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
        btnQuit: doc.getElementById('btn-quit')
      };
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
    }
  };

  DS.Screens = Screens;
})(typeof window !== 'undefined' ? window : globalThis);
