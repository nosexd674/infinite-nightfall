/* Inicialización: canvas, viewport, entrada (teclado + táctil), bucle fijo, escenas, flujo de
   sesión (menú -> intro -> partida -> resultado -> reintentar/menú) y pantallas. */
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
      mode: 'menu',   // 'menu' | 'intro' | 'run' | 'result' | 'arena' (entrenamiento)
      paused: false
    };
    // Personaje elegido en el menú (día 16): se recuerda en memoria; partida y entrenamiento
    // lo usan. Tanjiro es el de por defecto.
    var selectedCharacter = (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.defaultId) || 'tanjiro';
    // Estilo alternativo elegido (día 39): '' = estilo base del personaje.
    var selectedStyle = '';
    // Arena elegida en el menú (día 18): se recuerda en memoria; el entrenamiento usa el patio.
    var selectedArena = (DS.Arena && DS.Arena.defaultId) ? DS.Arena.defaultId() : 'patio';
    // Modo de juego elegido en el menú (día 21): se recuerda en memoria; la partida, el reintento
    // y el reinicio desde la pausa lo usan. Supervivencia infinita es el de por defecto.
    var selectedMode = (DS.ModeConfig && DS.ModeConfig.defaultId) ? DS.ModeConfig.defaultId() : 'survival';
    var selectedPracticeWave = 1;

    var scenes = new DS.SceneManager();
    var menuScene = new DS.MenuScene();
    var arenaScene = new DS.ArenaScene({ input: input, camera: camera });
    var runScene = new DS.RunScene({
      input: input,
      camera: camera,
      onFinish: function (result) { flow.finishRun(result); },
      onOfferChange: function (offer) {
        if (offer) DS.Screens.showCards(offer);
        else DS.Screens.hideCards();
      }
    });
    scenes.register('menu', menuScene);
    scenes.register('arena', arenaScene);
    scenes.register('run', runScene);

    // Flujo de sesión: la máquina de estados vive en SessionFlow; aquí solo se conectan pantallas.
    var flow = new DS.SessionFlow({
      onIntro: function () {
        app.mode = 'intro';
        app.paused = false;
        loop.setPaused(false);
        input.clear();
        scenes.change('menu'); // fondo del menú/escena decorativa, sin HUD
        DS.Screens.showIntro();
        syncOverlays();
      },
      onRunStart: function () {
        app.mode = 'run';
        app.paused = false;
        loop.setPaused(false);
        input.clear();
        // El personaje elegido en el menú (SessionFlow lo recuerda) se pasa a la escena.
        if (flow.character) selectedCharacter = flow.character;
        if (flow.gameMode) selectedMode = flow.gameMode;
        selectedStyle = flow.style || '';
        runScene.setMode(selectedMode);
        if (runScene.setStartWave) runScene.setStartWave(selectedMode === 'practice' ? selectedPracticeWave : 1);
        runScene.setCharacter(selectedCharacter);
        runScene.setStyle(selectedStyle);
        runScene.setArena(selectedArena);
        // Si venimos del resultado (reintentar), la escena 'run' ya está activa: se reinicia a mano.
        if (scenes.currentName === 'run') runScene.enter();
        else scenes.change('run');
        audioMusic('run');
        DS.Screens.showArena();
        var runMd = DS.ModeConfig ? DS.ModeConfig.resolve(selectedMode) : null;
        DS.Screens.setSceneLabel(runMd ? runMd.name + (runMd.practice ? ' · no letal' : '') : 'Partida');
        syncOverlays();
      },
      onResult: function (result) {
        app.mode = 'result';
        app.paused = false;
        loop.setPaused(false);
        input.clear();
        DS.Screens.showResult(result);
        syncOverlays();
      },
      onMenu: goMenu
    });

    // Día 33: aplica el remapeo de teclas guardado (mover y habilidades) y deja las fijas intactas.
    if (DS.KeyMap && DS.KeyMap.applyTo) DS.KeyMap.applyTo(input, flow.controls);

    // Audio (día 24): sistema de sonido original con Web Audio. No crea el AudioContext al
    // arrancar (los navegadores móviles lo bloquean sin gesto): se desbloquea con el primer
    // toque o tecla (ver más abajo). Los ajustes guardados se aplican ya.
    if (DS.Audio) {
      DS.Audio.init();
      DS.Audio.applySettings(flow.audio);
    }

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
        updateGameHud();
        input.clearPressed();
      }
    });

    function activeScene() {
      if (app.mode === 'arena') return arenaScene;
      if (app.mode === 'run') return runScene;
      return null;
    }

    function inPlayable() {
      return app.mode === 'arena' || app.mode === 'run';
    }

    function syncOverlays() {
      // El táctil solo se ve jugando (partida o entrenamiento) y sin pausa.
      touch.setActive(inPlayable() && !app.paused);
      if (app.paused) {
        var ps = activeScene();
        DS.Screens.setPending(flow.gameMode === 'practice' && ps && ps.progression ? ps.progression.pendingChoices : 0);
        DS.Screens.showPause(flow.gameMode === 'practice');
      } else DS.Screens.hidePause();
    }

    function setPaused(paused) {
      app.paused = !!paused;
      loop.setPaused(app.paused);
      var scene = activeScene();
      if (app.paused && scene) scene.cancelActions(); // sin ataques a medias al pausar o perder foco
      input.clear(); // suelta teclas, joystick y botones táctiles
      syncOverlays();
    }

    // Reinicio inmediato desde la pausa (día 21): partida nueva con el mismo modo, personaje
    // y arena, sin recargar la página ni pasar por el resultado.
    function restartRun() {
      // Día 26: en el entrenamiento el flujo está en «menú» aunque se esté jugando; el botón de
      // la pausa «Reiniciar partida» no hacía nada. Ahora reinicia el entrenamiento (QA S2).
      if (app.mode === 'arena') {
        app.paused = false;
        loop.setPaused(false);
        input.clear();
        arenaScene.enter();
        syncOverlays();
        return true;
      }
      if (flow.mode !== 'run') return false;
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      return flow.restart();
    }

    // Entrenamiento: la arena de siempre con el maniquí (que no puede matar).
    function audioPlay(name) { if (DS.Audio && DS.Audio.play) DS.Audio.play(name); }
    function audioMusic(id) { if (DS.Audio && DS.Audio.startMusic) DS.Audio.startMusic(id); }
    function currentAudio() { return { music: flow.audio.music, sfx: flow.audio.sfx, muted: !!flow.audio.muted }; }
    function syncAudioUi() {
      if (DS.Screens.setAudio) DS.Screens.setAudio(flow.audio);
      if (DS.Screens.setAudioStatus && DS.Audio && DS.Audio.statusText) DS.Screens.setAudioStatus(DS.Audio.statusText());
    }
    /** Cambio de mezcla desde el menú (día 24): aplica, guarda en el guardado local y avisa. */
    function onAudioChange(change) {
      if (!DS.Audio || !DS.Audio.applySettings) return;
      var next = currentAudio();
      if (change) for (var k in change) if (Object.prototype.hasOwnProperty.call(change, k)) next[k] = change[k];
      var applied = DS.Audio.applySettings(next);
      if (flow.setAudio) flow.setAudio(applied);
      syncAudioUi();
      if (!change || change.music === undefined) audioPlay('select');
    }
    /** Primer toque/tecla (día 24): desbloquea el audio y arranca la música pendiente. */
    function unlockAudio() {
      if (!DS.Audio || !DS.Audio.unlock) return;
      DS.Audio.unlock();
      syncAudioUi();
    }
    /** Accesibilidad (día 28; día 33 añade el tamaño táctil): aplica el contraste alto al
        documento, el tamaño de los controles táctiles y sincroniza los botones del menú. */
    function applyUxUi() {
      var hc = !!(flow.ux && flow.ux.highContrast);
      if (doc.body && doc.body.classList) doc.body.classList.toggle('high-contrast', hc);
      var ts = (flow.ux && flow.ux.touchSize) || 'normal';
      var sizes = (DS.TOUCH_CONFIG && DS.TOUCH_CONFIG.sizes) || { small: 0.85, normal: 1, large: 1.2 };
      var scale = sizes[ts] || 1;
      if (touch && touch.setScale) touch.setScale(scale);
      // Calidad visual (día 35): aplica el perfil antes de dibujar la siguiente escena.
      var q = (flow.ux && flow.ux.quality) || 'high';
      if (DS.Quality && DS.Quality.set) DS.Quality.set(q);
      if (DS.Screens.setUx) DS.Screens.setUx(flow.ux);
      return hc;
    }
    /** Cambio de accesibilidad (contraste alto o tamaño táctil) desde el menú: aplica y guarda. */
    function onUxChange(change) {
      var next = flow.setUx ? flow.setUx(change || {}) : { highContrast: !!(flow.ux && flow.ux.highContrast), touchSize: (flow.ux && flow.ux.touchSize) || 'normal', quality: (flow.ux && flow.ux.quality) || 'high' };
      applyUxUi();
      audioPlay('select');
      return next;
    }

    // Remapeo de teclas (día 33): captura la siguiente tecla desde el panel «Teclas» del menú.
    var keyCapture = null;
    function keyCaptureNote(text) {
      if (DS.Screens.setKeysNote) DS.Screens.setKeysNote(text);
      if (DS.Screens.announce) DS.Screens.announce(text);
    }
    function startKeyCapture(action) {
      if (!action || !DS.KeyMap) return;
      keyCapture = { action: action };
      if (DS.Screens.setKeyCapture) {
        DS.Screens.setKeyCapture(action, 'Pulsa la nueva tecla para «' + DS.KeyMap.actionLabel(action) + '». Esc cancela.');
      }
    }
    function cancelKeyCapture(message) {
      keyCapture = null;
      var msg = message || 'Cambio cancelado: las teclas no cambian.';
      if (DS.Screens.endKeyCapture) DS.Screens.endKeyCapture(msg);
      if (DS.Screens.announce) DS.Screens.announce(msg);
    }
    /** Aplica y guarda un mapa de teclas: actualiza el InputManager, la lista del menú y avisa. */
    function applyControls(next, note) {
      var applied = flow.setControls ? flow.setControls(next) : (DS.KeyMap ? DS.KeyMap.sanitize(next) : next);
      if (DS.KeyMap && DS.KeyMap.applyTo) applied = DS.KeyMap.applyTo(input, applied);
      input.clear();
      if (DS.Screens.setKeys) DS.Screens.setKeys(applied);
      if (note) keyCaptureNote(note);
      return applied;
    }
    root.addEventListener('keydown', function (event) {
      if (!keyCapture || !event) return;
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (typeof event.stopPropagation === 'function') event.stopPropagation();
      var action = keyCapture.action;
      var code = event.code;
      if (code === 'Escape') { cancelKeyCapture(); return; }
      if (!DS.KeyMap || !DS.KeyMap.isBindable(code)) {
        keyCaptureNote('Esa tecla no se puede asignar. Elige otra o pulsa Esc para cancelar.');
        return;
      }
      var conflict = DS.KeyMap.conflict(flow.controls, action, code);
      if (conflict) {
        keyCaptureNote('Esa tecla ya está ocupada por ' + conflict + '. Elige otra o pulsa Esc para cancelar.');
        return;
      }
      var next = {};
      for (var k in flow.controls) if (Object.prototype.hasOwnProperty.call(flow.controls, k)) next[k] = flow.controls[k];
      next[action] = code;
      keyCapture = null;
      applyControls(next, 'Tecla de ' + DS.KeyMap.actionLabel(action) + ' cambiada a ' + DS.KeyMap.label(code) + '.');
      if (DS.Screens.endKeyCapture) DS.Screens.endKeyCapture();
      audioPlay('select');
    }, true);
    function resetControls() {
      keyCapture = null;
      var defaults = DS.KeyMap ? DS.KeyMap.defaults() : flow.controls;
      var applied = applyControls(defaults, 'Teclas por defecto restablecidas.');
      if (DS.Screens.endKeyCapture) DS.Screens.endKeyCapture();
      if (DS.Screens.setKeys) DS.Screens.setKeys(applied);
      audioPlay('select');
      return applied;
    }

    function goArena() {
      app.mode = 'arena';
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      arenaScene.setCharacter(selectedCharacter); // el entrenamiento usa el personaje elegido
      arenaScene.setStyle(selectedStyle);
      scenes.change('arena');
      audioMusic('run');
      DS.Screens.showArena();
      DS.Screens.setSceneLabel('Entrenamiento · maniquí');
      syncOverlays();
    }

    function quitToMenu() {
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      if (flow.mode === 'run') {
        // Salir al menú desde la pausa de una partida: se abandona la partida.
        flow.mode = 'menu';
        flow.result = null;
      }
      goMenu();
    }

    function goMenu() {
      app.mode = 'menu';
      app.paused = false;
      loop.setPaused(false);
      input.clear();
      scenes.change('menu');
      audioMusic('menu');
      DS.Screens.showMenu();
      // Récords y aviso del guardado al día (día 22): el menú muestra las marcas guardadas.
      if (DS.Screens.setRecords) DS.Screens.setRecords(flow.records);
      if (DS.Screens.setSaveNote) DS.Screens.setSaveNote(flow.saveNotice || null);
      syncOverlays();
    }

    function handleGlobalInput() {
      if (!input.consumePressed('pause')) return;
      if (inPlayable()) setPaused(!app.paused);
    }

    /** Elegir carta (teclado 1/2/3, ratón o toque): aplica la mejora y reanuda la partida. */
    function pickCard(index) {
      if (flow.mode !== 'run' || app.paused) return false;
      if (!runScene.isChoosingCard()) return false;
      return runScene.chooseCard(index);
    }

    // Teclas 1, 2 y 3 para elegir carta cuando hay oferta y la partida no está en pausa.
    root.addEventListener('keydown', function (event) {
      if (!event || flow.mode !== 'run' || app.paused) return;
      if (event.repeat || !runScene.isChoosingCard()) return;
      var keys = (DS.PROGRESSION_CONFIG && DS.PROGRESSION_CONFIG.cardKeys) || [];
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(event.code) !== -1) {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          pickCard(i);
          return;
        }
      }
    });

    function updateGameHud() {
      if (app.mode === 'arena') {
        var d = arenaScene.dummy;
        var c = arenaScene.combat;
        DS.Screens.setLevelInfo(null);
        DS.Screens.setPending(0);
        DS.Screens.setDummyHp(d.hp, d.maxHp, d.alive, d.isStunned());
        DS.Screens.setPlayerStatus(c.hp, c.maxHp, c.stamina, c.maxStamina, c.getState());
        DS.Screens.setCombo(c.combo);
        DS.Screens.setParry(c.parryCount);
        DS.Screens.setSkills(c.getSkillStatus(), c.getSkillCast());
        DS.Screens.setStatus(null); // sin controlador en el entrenamiento
        DS.Screens.setEvent(null); // el entrenamiento conserva la arena de siempre y no tiene eventos
        return;
      }
      if (app.mode === 'run') {
        var rc = runScene.combat;
        var hudLbl = runScene.getWaveLabel();
        if (runScene.mode && runScene.mode.practice) {
          hudLbl = 'Práctica · Oleada ' + (runScene.waveIndex + 1) + (runScene.waveState === 'break' || runScene.waveState === 'victory' ? ' · despejada' : '');
        }
        DS.Screens.setSceneLabel(hudLbl);
        DS.Screens.setLevelInfo(runScene.progression.level, runScene.progression.xp, runScene.progression.getXpToNext());
        DS.Screens.setPending(runScene.mode && runScene.mode.practice ? runScene.progression.pendingChoices : 0);
        DS.Screens.setPlayerStatus(rc.hp, rc.maxHp, rc.stamina, rc.maxStamina, rc.getState());
        DS.Screens.setCombo(rc.combo);
        DS.Screens.setParry(rc.parryCount);
        DS.Screens.setSkills(rc.getSkillStatus(), rc.getSkillCast());
        DS.Screens.setStatus(rc.getSlowInfo ? rc.getSlowInfo() : null); // ralentización (día 19)
        DS.Screens.setEvent(runScene.getEventInfo());
        var focus = runScene.getFocusEnemy();
        if (focus) {
          var stunned = focus.isStunned();
          var fname = focus.name.toUpperCase();
          var ftext = stunned ? 'ATURDIDO' : Math.ceil(focus.hp) + '/' + focus.maxHp;
          if (focus.isBoss) {
            // Jefe (día 15): la fase se ve siempre en el panel y el aviso del ataque en curso
            // (barrido o agarre) sustituye al número mientras dura el telegraph.
            fname += ' · FASE ' + focus.getPhase();
            if (!stunned && typeof focus.getTelegraphLabel === 'function') {
              var tLabel = focus.getTelegraphLabel();
              if (tLabel) ftext = tLabel;
            }
          }
          DS.Screens.setTargetInfo({
            name: fname,
            pct: (focus.hp / focus.maxHp) * 100,
            text: ftext,
            stunned: stunned,
            down: false,
            boss: !!focus.isBoss
          });
        } else {
          var curWave = runScene.getCurrentWave();
          var remaining = curWave ? curWave.enemies.length - runScene.spawnIndex : 0;
          DS.Screens.setTargetInfo({
            name: 'OLEADA',
            pct: 0,
            text: runScene.waveState === 'break' ? 'DESCANSO' : (remaining > 0 ? 'LLEGAN...' : 'DESPEJADA'),
            stunned: false,
            down: true
          });
        }
      }
    }

    // Clic izquierdo sobre el lienzo = ataque ligero (como J o el botón A táctil).
    canvas.addEventListener('pointerdown', function (event) {
      var isMouse = event.pointerType === 'mouse' || event.pointerType === undefined;
      if (!isMouse || event.button !== 0) return;
      if (!inPlayable() || app.paused) return;
      if (typeof event.preventDefault === 'function') event.preventDefault();
      input.tapAction('attackLight');
    });

    var hudTimer = 0;
    var lastHud = 0;
    var lastDim = 0;
    function updateHud() {
      hudTimer += loop.stats.frameTime || 0;
      if (hudTimer - lastHud >= 0.25) {
        lastHud = hudTimer;
        if (inPlayable()) DS.Screens.setFps(loop.stats.fps || 0);
        var scn = activeScene();
        var synScn = scn && scn.progression ? scn.progression.getActiveSynergies() : [];
        if (DS.Screens.setHudSynergies) DS.Screens.setHudSynergies(synScn.map(function (s) { return s.name; }));
      }
      // Día 28 (QA BUG-03): si el jugador se mete debajo del HUD, se atenúan los paneles.
      if (hudTimer - lastDim >= 0.12) {
        lastDim = hudTimer;
        updateHudDim();
      }
    }
    function updateHudDim() {
      if (!DS.Screens.setHudDimmed) return;
      if (!inPlayable() || app.paused) { DS.Screens.setHudDimmed(false); return; }
      var scene = activeScene();
      if (!scene || !scene.player || !stage.getBoundingClientRect || !doc.querySelectorAll) return;
      var o = camera.getOrigin();
      var sr = stage.getBoundingClientRect();
      if (!(sr.width > 0) || !(sr.height > 0)) return;
      var sx = sr.width / CONFIG.logicalWidth;
      var sy = sr.height / CONFIG.logicalHeight;
      var pr = {
        left: sr.left + (scene.player.x - 8 - o.x) * sx,
        right: sr.left + (scene.player.x + 8 - o.x) * sx,
        top: sr.top + (scene.player.y - 10 - o.y) * sy,
        bottom: sr.top + (scene.player.y + 6 - o.y) * sy
      };
      var nodes = doc.querySelectorAll('#hud .hud-left, #hud .hud-dummy, #hud .hud-combo, #hud .hud-right');
      var under = false;
      for (var i = 0; i < nodes.length && !under; i++) {
        var r = nodes[i].getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && DS.Screens.overlaps(pr, r, 2)) under = true;
      }
      DS.Screens.setHudDimmed(under);
    }

    DS.Screens.init({
      onStart: function () { audioPlay('select'); flow.openIntro(); },
      onTraining: goArena,
      onIntroStart: function () { flow.beginRun(); },
      onIntroBack: function () { flow.backToMenu(); },
      onRetry: function () { audioPlay('select'); flow.retry(); },
      onResultMenu: function () { flow.backToMenu(); },
      onRestartPause: function () { restartRun(); },
      onSelectPracticeWave: function (wave) {
        selectedPracticeWave = wave;
        if (DS.Screens.setPracticeWave) DS.Screens.setPracticeWave(wave);
      },
      onPracticeExit: function () { quitToMenu(); },
      onPracticeNext: function () {
        if (runScene.practiceNextWave()) setPaused(false);
      },
      onPracticeLevel: function () {
        if (runScene.practiceLevelUp()) setPaused(false);
      },
      onSelectMode: function (id) {
        if (!DS.ModeConfig || !DS.ModeConfig.has(id)) return;
        selectedMode = id;
        flow.setGameMode(id);
        var md = DS.ModeConfig.get(id);
        if (md && md.arena && DS.Arena && DS.Arena.has(md.arena)) {
          selectedArena = md.arena;
          flow.setArena(md.arena);
          DS.Screens.setArena(DS.Arena.get(md.arena));
        }
        DS.Screens.setMode(md);
        audioPlay('select');
      },
      onSelectCharacter: function (id) {
        if (!DS.Characters || !DS.Characters.has(id)) return;
        selectedCharacter = id;
        flow.setCharacter(id);
        selectedStyle = flow.style || '';
        DS.Screens.setCharacter(DS.Characters.get(id), selectedStyle);
        audioPlay('select');
      },
      onSelectStyle: function (id) {
        flow.setStyle(id || '');
        selectedStyle = flow.style || '';
        DS.Screens.setStyle(selectedStyle);
        audioPlay('select');
      },
      onSelectArena: function (id) {
        if (!DS.Arena || !DS.Arena.has(id)) return;
        selectedArena = id;
        if (flow.setArena) flow.setArena(id);
        DS.Screens.setArena(DS.Arena.get(id));
        audioPlay('select');
      },
      onSaveNotice: function (info) {
        DS.Screens.setSaveNote(info && info.notice ? info.notice : null);
      },
      onAudioChange: function (change) { onAudioChange(change); },
      onUxChange: function (change) { onUxChange(change); },
      onKeyCapture: function (action) { startKeyCapture(action); },
      onKeysReset: function () { resetControls(); },
      onPickCard: function (index) { pickCard(index); },
      onPause: function () { if (inPlayable()) setPaused(true); },
      onResume: function () { setPaused(false); },
      onQuit: function () { quitToMenu(); }
    });

    // Guardado local (día 22): la selección guardada manda sobre los valores por defecto.
    if (flow.selection) {
      if (DS.ModeConfig && DS.ModeConfig.has(flow.selection.mode)) selectedMode = flow.selection.mode;
      if (DS.Characters && DS.Characters.has(flow.selection.character)) selectedCharacter = flow.selection.character;
      if (DS.Arena && DS.Arena.has(flow.selection.arena)) selectedArena = flow.selection.arena;
      var loadedMode = DS.ModeConfig ? DS.ModeConfig.get(selectedMode) : null;
      if (loadedMode && loadedMode.arena && DS.Arena && DS.Arena.has(loadedMode.arena)) selectedArena = loadedMode.arena;
    }
    // Se aplican los valores cargados (si no cambian, set* no reescribe el guardado).
    selectedStyle = flow.style || '';
    flow.setCharacter(selectedCharacter);
    flow.setStyle(selectedStyle);
    flow.setGameMode(selectedMode);
    flow.setArena(selectedArena);
    if (DS.Characters && DS.Screens.setCharacter) DS.Screens.setCharacter(DS.Characters.get(selectedCharacter), selectedStyle);
    if (DS.Arena && DS.Screens.setArena) DS.Screens.setArena(DS.Arena.get(selectedArena));
    if (DS.ModeConfig && DS.Screens.setMode) DS.Screens.setMode(DS.ModeConfig.resolve(selectedMode));
    if (DS.Screens.setRecords) DS.Screens.setRecords(flow.records);
    if (DS.Screens.setSaveNote) DS.Screens.setSaveNote(flow.saveNotice || null);
    if (DS.Screens.setKeys) DS.Screens.setKeys(flow.controls);

    function onResize() {
      viewport.resize();
      touch.layout();
    }
    root.addEventListener('resize', onResize);
    if (root.visualViewport && typeof root.visualViewport.addEventListener === 'function') {
      root.visualViewport.addEventListener('resize', onResize);
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden && inPlayable() && !app.paused) setPaused(true);
    });

    scenes.change('menu');
    syncAudioUi();
    applyUxUi();
    audioMusic('menu');
    DS.Screens.showMenu();
    if (DS.Screens.setRecords) DS.Screens.setRecords(flow.records);
    if (DS.Screens.setSaveNote) DS.Screens.setSaveNote(flow.saveNotice || null);
    // El audio se desbloquea con el primer toque, clic o tecla (política de móviles).
    doc.addEventListener('pointerdown', unlockAudio, true);
    if (doc.addEventListener) doc.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    root.addEventListener('keydown', unlockAudio, true);
    syncOverlays();
    loop.start();
    // Día 23: prepara las hojas de sprites después del arranque, sin bloquearlo.
    if (DS.Sprites && DS.Sprites.prewarm) DS.Sprites.prewarm();

    // Exponer solo para depuración manual en consola.
    DS.app = {
      loop: loop,
      scenes: scenes,
      input: input,
      camera: camera,
      viewport: viewport,
      touch: touch,
      state: app,
      flow: flow,
      goArena: goArena,
      goMenu: goMenu,
      setPaused: setPaused,
      restart: restartRun,
      save: function () { return flow.persist(); },
      audio: DS.Audio,
      setAudio: onAudioChange,
      setUx: onUxChange,
      setControls: applyControls,
      resetControls: resetControls,
      startKeyCapture: startKeyCapture
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
