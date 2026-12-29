/* Datos declarativos del juego: resolución lógica, bucle, cámara, jugador y controles. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.VERSION = '1.22.0';

  DS.CONFIG = {
    logicalWidth: 384,
    logicalHeight: 216,
    step: 1 / 60,
    maxFrameTime: 0.25,
    maxUpdatesPerFrame: 5,
    arena: {
      width: 768,
      height: 432,
      tile: 24,
      wall: 12,
      // Obstáculos de datos (día 11): bloques o columnas { x, y, w, h } en píxeles de mundo que
      // bloquean la línea de visión (y, más adelante, el paso). La arena de hoy no tiene ninguno.
      obstacles: []
    },
    camera: {
      smoothing: 10
    },
    player: {
      halfW: 5,      // hitbox 10x12, coherente con el sprite provisional
      halfH: 6,
      maxSpeed: 120, // px/s
      accel: 1100,   // px/s²
      decel: 1500    // px/s² al soltar el movimiento
    },
    keymap: {
      moveUp: ['KeyW', 'ArrowUp'],
      moveDown: ['KeyS', 'ArrowDown'],
      moveLeft: ['KeyA', 'ArrowLeft'],
      moveRight: ['KeyD', 'ArrowRight'],
      attackLight: ['KeyJ'],
      attackHeavy: ['KeyK'],
      skill1: ['KeyU'],
      skill2: ['KeyI'],
      dodge: ['Space'],
      guard: ['KeyL', 'ShiftLeft', 'ShiftRight'],
      ultimate: ['KeyO'],
      interact: ['KeyE'],
      pause: ['Escape', 'KeyP'],
      debug: ['KeyH', 'F1']
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Remapeo de teclas (día 33): acciones que se pueden cambiar desde el menú («Teclas») y valores
   por defecto. El resto de acciones (ataques, esquiva, guardia, interactuar, pausa, depuración y
   las teclas 1/2/3 de las cartas) son fijas y no se pueden ocupar con otro remapeo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});
  DS.KEY_CONFIG = {
    actions: [
      { action: 'moveUp', label: 'Mover arriba' },
      { action: 'moveDown', label: 'Mover abajo' },
      { action: 'moveLeft', label: 'Mover izquierda' },
      { action: 'moveRight', label: 'Mover derecha' },
      { action: 'skill1', label: 'Habilidad 1 (H1)' },
      { action: 'skill2', label: 'Habilidad 2 (H2)' },
      { action: 'ultimate', label: 'Ultimate (ULT)' }
    ],
    defaults: {
      moveUp: 'KeyW',
      moveDown: 'KeyS',
      moveLeft: 'KeyA',
      moveRight: 'KeyD',
      skill1: 'KeyU',
      skill2: 'KeyI',
      ultimate: 'KeyO'
    },
    fixedLabels: {
      attackLight: 'Ataque ligero',
      attackHeavy: 'Ataque pesado',
      dodge: 'Esquiva',
      guard: 'Guardia / parry',
      interact: 'Interactuar',
      pause: 'Pausa',
      debug: 'Depuración',
      card1: 'Elegir carta 1',
      card2: 'Elegir carta 2',
      card3: 'Elegir carta 3'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
