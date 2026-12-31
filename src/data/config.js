
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.VERSION = '1.29.0';

  DS.QUALITY_CONFIG = {
    defaultId: 'high',
    order: ['high', 'medium'],
    labels: { high: 'Alta', medium: 'Media' },
    notes: {
      high: 'Todos los efectos: sombras, partículas, estela, ondas y destello.',
      medium: 'Menos carga visual: sin sombras, 30 % de partículas, sin estela, sin ondas de efecto y sin destello. La partida no cambia.'
    },
    profiles: {
      high: { shadows: true, particles: 1, trail: true, waves: true, flash: true },
      medium: { shadows: false, particles: 0.3, trail: false, waves: false, flash: false }
    }
  };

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

      obstacles: []
    },
    camera: {
      smoothing: 10
    },
    player: {
      halfW: 5,      
      halfH: 6,
      maxSpeed: 120, 
      accel: 1100,   
      decel: 1500    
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
