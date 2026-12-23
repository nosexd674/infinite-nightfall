/* Datos declarativos del juego: resolución lógica, bucle, cámara, jugador y controles. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.VERSION = '0.5.0';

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
      wall: 12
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
