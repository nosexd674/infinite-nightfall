/* Datos de los sprites del día 23: tamaño de fotograma, animaciones esenciales y especificaciones
   de cada sprite (colores de la paleta `src/data/palette.js`, complexión y accesorio).
   Los sprites son arte original generado por código en `src/systems/Sprites.js` (no hay PNG ni
   recursos externos): estos datos solo describen qué se dibuja y cómo se anima. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SPRITE_CONFIG = {
    dirs: ['down', 'left', 'right', 'up'],

    // Animaciones del jugador: fotogramas, ms por fotograma y si hace bucle al terminar.
    playerAnims: {
      idle: { frames: 2, msPerFrame: 380, loop: true },
      run: { frames: 4, msPerFrame: 95, loop: true },
      attack: { frames: 3, msPerFrame: 90, loop: false },   // 0 aviso, 1 golpe, 2 recuperación
      dodge: { frames: 2, msPerFrame: 90, loop: true },
      guard: { frames: 2, msPerFrame: 180, loop: true },
      parry: { frames: 2, msPerFrame: 70, loop: true },
      hurt: { frames: 1, msPerFrame: 220, loop: false }
    },

    // Animaciones de enemigos principales (acechador, bruto y hostigador).
    enemyAnims: {
      idle: { frames: 2, msPerFrame: 420, loop: true },
      run: { frames: 4, msPerFrame: 110, loop: true },
      windup: { frames: 2, msPerFrame: 90, loop: true },   // aviso del ataque
      strike: { frames: 2, msPerFrame: 80, loop: false },  // golpe o disparo
      stunned: { frames: 1, msPerFrame: 300, loop: true }, // aturdido por parry
      dying: { frames: 1, msPerFrame: 300, loop: false }   // desaparición (el alfa lo pone Enemy)
    },

    // Jugador: fotograma 16x20, pies en (8, 19).
    playerFrame: { w: 16, h: 20, anchorX: 8, anchorY: 19 },
    players: {
      tanjiro: {
        frame: { w: 16, h: 20, anchorX: 8, anchorY: 19 },
        palette: {
          haori: 'tanjiro.haori', haori2: 'tanjiro.haoriLight', hair: 'tanjiro.hair', hair2: 'tanjiro.hair',
          skin: 'skin', skin2: 'skinShade', belt: 'tanjiro.belt', eye: 'eye', weapon: 'blade',
          accent: 'tanjiro.scar'
        },
        accessory: 'earring', accessoryColor: 'tanjiro.earring',
        checkered: true, torso: 'haori', height: 1
      },
      zenitsu: {
        frame: { w: 16, h: 20, anchorX: 8, anchorY: 19 },
        palette: {
          haori: 'zenitsu.haori', haori2: 'zenitsu.triangle', hair: 'zenitsu.hair', hair2: 'zenitsu.hairShade',
          skin: 'skin', skin2: 'skinShade', belt: 'zenitsu.belt', eye: 'eye', weapon: 'blade',
          accent: 'zenitsu.triangle'
        },
        triangles: true, hairSpikes: true, torso: 'haori', height: 0
      },
      inosuke: {
        frame: { w: 16, h: 20, anchorX: 8, anchorY: 19 },
        palette: {
          haori: 'inosuke.skin', haori2: 'inosuke.skin', hair: 'inosuke.mask', hair2: 'inosuke.maskShade',
          skin: 'inosuke.skin', skin2: 'skinShade', belt: 'inosuke.pantsHi', pants: 'inosuke.pants',
          eye: 'inosuke.snout', weapon: 'inosuke.blade', accent: 'inosuke.snout'
        },
        mask: 'inosuke.mask', maskShade: 'inosuke.maskShade', snout: 'inosuke.snout', boots: 'inosuke.pants',
        torso: 'skin', dualBlades: true, height: 1
      }
    },

    // Enemigos: fotograma y especificación. Día 23: acechador, bruto y hostigador. Día 31: los
    // arquetipos del día 19 (emboscador, controlador, apoyo) usan la misma tubería; las élites
    // añaden la corona dorada (`eliteTop` = fila de la cabeza en reposo).
    enemies: {
      stalker: {
        frame: { w: 20, h: 22, anchorX: 10, anchorY: 21 },
        eliteTop: 4,
        kind: 'imp',
        palette: {
          body: 'enemy.stalker.body', body2: 'enemy.stalker.body2', horn: 'enemy.stalker.horn',
          eye: 'enemy.stalker.eye', mark: 'enemy.stalker.mark'
        }
      },
      brute: {
        frame: { w: 28, h: 30, anchorX: 14, anchorY: 29 },
        eliteTop: 3,
        kind: 'brute',
        palette: {
          body: 'enemy.brute.body', body2: 'enemy.brute.body2', horn: 'enemy.brute.horn',
          eye: 'enemy.brute.eye', mark: 'enemy.brute.mark'
        }
      },
      harrier: {
        frame: { w: 20, h: 22, anchorX: 10, anchorY: 21 },
        eliteTop: 3,
        kind: 'harrier',
        palette: {
          body: 'enemy.harrier.body', body2: 'enemy.harrier.body2', horn: 'enemy.harrier.horn',
          eye: 'enemy.harrier.eye', mark: 'enemy.harrier.mark'
        }
      },
      // --- Día 31: arquetipos nuevos con sprite animado ---
      ambusher: {
        frame: { w: 20, h: 22, anchorX: 10, anchorY: 21 },
        eliteTop: 3,
        kind: 'ambusher',
        palette: {
          body: 'enemy.ambusher.body', body2: 'enemy.ambusher.body2', horn: 'enemy.ambusher.horn',
          eye: 'enemy.ambusher.eye'
        }
      },
      controller: {
        frame: { w: 22, h: 24, anchorX: 11, anchorY: 23 },
        eliteTop: 2,
        kind: 'controller',
        palette: {
          body: 'enemy.controller.body', body2: 'enemy.controller.body2', horn: 'enemy.controller.horn',
          eye: 'enemy.controller.eye'
        }
      },
      support: {
        frame: { w: 22, h: 24, anchorX: 11, anchorY: 23 },
        eliteTop: 2,
        kind: 'support',
        palette: {
          body: 'enemy.support.body', body2: 'enemy.support.body2', horn: 'enemy.support.horn',
          eye: 'enemy.support.eye'
        }
      }
    },

    // Coronas de las variantes élite (día 31): encima de la cabeza del sprite.
    elite: { gold: 'vfx.gold', pale: 'vfx.fireHi' },

    // Jefes (día 31): mano, patas y tormenta, cada uno en fase 1 y fase 2 (`*2`).
    // Fotograma grande; los pies en (anchorX, anchorY) como el resto de sprites.
    bosses: {
      mano: {
        frame: { w: 64, h: 64, anchorX: 32, anchorY: 62 },
        kind: 'mano', phase2: false,
        palette: { body: 'boss.mano.body', body2: 'boss.mano.body2', horn: 'boss.mano.horn', eye: 'boss.mano.eye' }
      },
      mano2: {
        frame: { w: 64, h: 64, anchorX: 32, anchorY: 62 },
        kind: 'mano', phase2: true,
        palette: { body: 'boss.mano2.body', body2: 'boss.mano2.body2', horn: 'boss.mano2.horn', eye: 'boss.mano2.eye' }
      },
      patas: {
        frame: { w: 68, h: 54, anchorX: 34, anchorY: 52 },
        kind: 'patas', phase2: false,
        palette: { body: 'boss.patas.body', body2: 'boss.patas.body2', horn: 'boss.patas.horn', eye: 'boss.patas.eye' }
      },
      patas2: {
        frame: { w: 68, h: 54, anchorX: 34, anchorY: 52 },
        kind: 'patas', phase2: true,
        palette: { body: 'boss.patas2.body', body2: 'boss.patas2.body2', horn: 'boss.patas2.horn', eye: 'boss.patas2.eye' }
      },
      tormenta: {
        frame: { w: 52, h: 66, anchorX: 26, anchorY: 64 },
        kind: 'tormenta', phase2: false,
        palette: { body: 'boss.tormenta.body', body2: 'boss.tormenta.body2', horn: 'boss.tormenta.horn', eye: 'boss.tormenta.eye' }
      },
      tormenta2: {
        frame: { w: 52, h: 66, anchorX: 26, anchorY: 64 },
        kind: 'tormenta', phase2: true,
        palette: { body: 'boss.tormenta2.body', body2: 'boss.tormenta2.body2', horn: 'boss.tormenta2.horn', eye: 'boss.tormenta2.eye' }
      }
    },

    // Maniquí de entrenamiento (día 31): reposo, aviso, golpe y aturdido.
    dummyAnims: {
      idle: { frames: 2, msPerFrame: 420, loop: true },
      windup: { frames: 2, msPerFrame: 90, loop: true },
      strike: { frames: 2, msPerFrame: 80, loop: false },
      stunned: { frames: 1, msPerFrame: 300, loop: true }
    },
    dummies: {
      dummy: {
        frame: { w: 24, h: 28, anchorX: 12, anchorY: 27 },
        kind: 'dummy',
        palette: {
          post: 'dummy.post', straw: 'dummy.straw', straw2: 'dummy.straw2', rope: 'dummy.rope',
          head: 'dummy.head', target: 'dummy.target'
        }
      }
    },

    // Mapeo de la fase del ataque del jugador (CombatSystem.getPhase) a fotograma de 'attack'.
    attackPhaseFrame: { startup: 0, active: 1, recovery: 2 },

    // Duración del gesto de daño del jugador (ms) tras perder vida.
    hurtMs: 240,

    // Color blanco del destello al recibir daño (golpe/parpadeo).
    flash: '#ffffff'
  };
})(typeof window !== 'undefined' ? window : globalThis);
