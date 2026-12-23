/* Inicialización: canvas, viewport, entrada (teclado + táctil), bucle fijo, escenas y pantallas. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function boot() {
    var doc = root.document;
    if (!doc) return;
    var CONFIG = DS.CONFIG;
    var canvas = doc.getElementById('game-canvas');
    var stage = doc.getElementById('stage');
    if (!canvas || !stage) return;
    var ctx = canvas.getContext('2d', { alpha: false });

    var viewport = new DS.Viewport(canvas, stage, {
      logicalW: CONFIG.logicalWidth,
      logicalH: CONFIG.logicalHeight,
      win: root
    });
    viewport.resize();

    var input = new DS.InputManager(root);
    var camera = new DS.Camera({
      viewW: CONFIG.logicalWidth,
      viewH: CONFIG.logicalHeight,
      smoothing: CONFIG.camera.smoothing
    });

    var touch = new DS.TouchControls({
      input: input,
      stage: stage,
      doc: doc,
      win: root,
      config: DS.TOUCH_CONFIG
    });
    touch.init();

    var app = {
      mode: 'menu',
      paused: false
    };

    var scenes = new DS.SceneManager();
    var menuScene = new DS.MenuScene();
    var arenaScene = new DS.ArenaScene({ input: input, camera: camera });
    scenes.register('menu', menuScene);
    scenes.register('arena', arenaScene);

    var loop = new DS.GameLoop({
      step: CONFIG.step,
      maxFrameTime: CONFIG.maxFrameTime,
      maxUpdatesPerFrame: CONFIG.maxUpdatesPerFrame,
      update: function (dt) {
        scenes.update(dt);
      },
      render: function (alpha) {
        handleGlobalInput();
        scenes.render(ctx, alpha);
        updateHud();
        updateArenaHud();
        input.clearPressed();
      }
    });

    function syncOverlays() {
      // El táctil solo se ve jugando en la arena y sin pausa.
      touch.setActive(app.mode === 'arena' && !app.paused);
      if (app.paused) DS.Screens.showPause();
      else DS.Screens.hidePause();
    }

    function setPaused(paused) {
      app.paused = !!paused;
      loop.setPaused(app.paused);
      if (app.paused) arenaScene.cancelActions(); // sin ataques a medias al pausar o perder foco
      input.clear(); // suelta teclas, joystick y botones táctiles
      syncOverlays();
    }

    function goArena() {
      app.mode = 'arena';
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      scenes.change('arena');
      DS.Screens.showArena();
      DS.Screens.setSceneLabel('Arena de prueba');
      syncOverlays();
    }

    function goMenu() {
      app.mode = 'menu';
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      scenes.change('menu');
      DS.Screens.showMenu();
      syncOverlays();
    }

    function handleGlobalInput() {
      if (!input.consumePressed('pause')) return;
      if (app.mode === 'arena') setPaused(!app.paused);
    }

    function updateArenaHud() {
      if (app.mode !== 'arena') return;
      var d = arenaScene.dummy;
      var c = arenaScene.combat;
      DS.Screens.setDummyHp(d.hp, d.maxHp, d.alive, d.isStunned());
      DS.Screens.setPlayerStatus(c.hp, c.maxHp, c.stamina, c.maxStamina, c.getState());
      DS.Screens.setCombo(c.combo);
      DS.Screens.setParry(c.parryCount);
    }

    // Clic izquierdo sobre el lienzo = ataque ligero (como J o el botón A táctil).
    canvas.addEventListener('pointerdown', function (event) {
      var isMouse = event.pointerType === 'mouse' || event.pointerType === undefined;
      if (!isMouse || event.button !== 0) return;
      if (app.mode !== 'arena' || app.paused) return;
      if (typeof event.preventDefault === 'function') event.preventDefault();
      input.tapAction('attackLight');
    });

    var hudTimer = 0;
    var lastHud = 0;
    function updateHud() {
      hudTimer += loop.stats.frameTime || 0;
      if (hudTimer - lastHud < 0.25) return;
      lastHud = hudTimer;
      if (app.mode === 'arena') {
        DS.Screens.setFps(loop.stats.fps || 0);
      }
    }

    DS.Screens.init({
      onStart: goArena,
      onPause: function () { if (app.mode === 'arena') setPaused(true); },
      onResume: function () { setPaused(false); },
      onQuit: goMenu
    });

    function onResize() {
      viewport.resize();
      touch.layout();
    }
    root.addEventListener('resize', onResize);
    if (root.visualViewport && typeof root.visualViewport.addEventListener === 'function') {
      root.visualViewport.addEventListener('resize', onResize);
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden && app.mode === 'arena' && !app.paused) setPaused(true);
    });

    scenes.change('menu');
    DS.Screens.showMenu();
    syncOverlays();
    loop.start();

    // Exponer solo para depuración manual en consola.
    DS.app = {
      loop: loop,
      scenes: scenes,
      input: input,
      camera: camera,
      viewport: viewport,
      touch: touch,
      state: app,
      goArena: goArena,
      goMenu: goMenu,
      setPaused: setPaused
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
