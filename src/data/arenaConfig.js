/* Datos de arenas y eventos temporales (día 18).
   - Dos arenas jugables: la de siempre (`patio`, la misma de `DS.CONFIG.arena`, sin cambios de
     balance) y `templo`, con cuatro columnas que cortan el paso y la línea de visión y un tema
     visual propio (colores en `theme`, dibujado con Canvas en RunScene). Cada arena trae sus
     puntos candidatos de aparición (`spawnPositions`), todos dentro de los muros y fuera de las
     columnas.
   - Eventos temporales: cada `everyWaves` oleadas (desde `firstWave`) se activa un modificador
     de `modifiers` según `rotation`, con un aviso de `warnMs` antes de aplicarse. Las oleadas
     de jefe no llevan evento (`skipBossWaves`) y la rotación salta los modificadores que son
     incompatibles con el anterior (`incompatible`), así que nunca se encadenan dos
     incompatibles. Los modificadores no anulan la evasión, la guardia ni el parry, no tocan los
     avisos de los enemigos (siguen entre 250 y 900 ms), no teletransportan a nadie y no añaden
     enemigos. Nada de leer entradas.
   Los datos se cargan después de `config.js` y `sessionConfig.js`. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  // Arena por defecto: el objeto de siempre (`DS.CONFIG.arena`) con su nombre, tema y puntos de
  // aparición. Se amplía aquí para que `DS.ARENA_CONFIG.arenas.patio === DS.CONFIG.arena` y la
  // arena de siempre no cambie de geometría ni de balance.
  var patio = (DS.CONFIG && DS.CONFIG.arena) || { width: 768, height: 432, tile: 24, wall: 12, obstacles: [] };
  patio.id = 'patio';
  patio.name = 'Patio de la Casa Mariposa';
  patio.short = 'Patio';
  patio.desc = 'La arena de siempre: abierta, sin columnas.';
  patio.spawnPositions = [
    [140, 110], [628, 110], [140, 322], [628, 322],
    [384, 90], [100, 216], [668, 216], [384, 342],
    [230, 150], [538, 150], [230, 282], [538, 282]
  ];
  patio.theme = {
    outer: '#07060c', floorA: '#1b1828', floorB: '#181523', line: '#221e33',
    wall: '#3a2f52', wallEdge: '#57457a',
    pillar: { top: '#4a3d66', face: '#2f2647', edge: '#6f5c94' }
  };

  var templo = {
    id: 'templo',
    name: 'Templo de la Niebla',
    short: 'Templo',
    desc: 'Cuatro columnas de piedra: cortan el paso y la visión.',
    width: 768,
    height: 432,
    tile: 24,
    wall: 12,
    // Columnas { x, y, w, h } en píxeles de mundo. Lejos del centro de inicio (384, 216) y con
    // pasillos de al menos 56 px entre columnas y muros para que siempre haya salida.
    obstacles: [
      { x: 192, y: 120, w: 40, h: 40 },
      { x: 536, y: 120, w: 40, h: 40 },
      { x: 192, y: 272, w: 40, h: 40 },
      { x: 536, y: 272, w: 40, h: 40 }
    ],
    // Puntos candidatos lejos del jugador; ninguno cae dentro de los muros ni de una columna.
    spawnPositions: [
      [140, 110], [628, 110], [140, 322], [628, 322],
      [384, 90], [100, 216], [668, 216], [384, 342],
      [270, 110], [498, 110], [270, 330], [498, 330]
    ],
    theme: {
      outer: '#05080a', floorA: '#141c22', floorB: '#10171c', line: '#1d2a30',
      wall: '#2b3a40', wallEdge: '#4f6a72',
      pillar: { top: '#5a6b70', face: '#314248', edge: '#8aa3a8' }
    }
  };

  DS.ARENA_CONFIG = {
    defaultId: 'patio',
    order: ['patio', 'templo'],
    arenas: { patio: patio, templo: templo },

    // --- Eventos temporales (modificadores de oleada) ---
    events: {
      firstWave: 2,          // la oleada 1 es fija (aprendizaje) y no lleva evento
      everyWaves: 2,         // una oleada con evento cada 2 oleadas: 2, 4, 6, 8, 12...
      warnMs: 1200,          // aviso en el HUD y en pantalla antes de que el evento actúe
      maxActive: 1,          // como mucho un evento activo a la vez
      skipBossWaves: true,   // las oleadas de jefe (10, 20, 30...) no llevan evento
      // Pares que nunca se encadenan (el siguiente salta al modificador compatible de la vuelta).
      incompatible: [['viento', 'frenesi']],
      rotation: ['niebla', 'frenesi', 'viento'],
      modifiers: {
        niebla: {
          id: 'niebla', name: 'Niebla densa', short: 'NIEBLA', color: '#9fb7d9',
          desc: 'La vista de los demonios se recorta un 30 %.',
          // Multiplicadores: la vista de los demonios baja, pero el oído y los avisos no cambian.
          effects: { enemyViewMul: 0.7 }
        },
        frenesi: {
          id: 'frenesi', name: 'Frenesí demoníaco', short: 'FRENESÍ', color: '#ff8a6e',
          desc: 'Los demonios se mueven un 15 % más rápido; sus avisos no cambian.',
          effects: { enemySpeedMul: 1.15 }
        },
        viento: {
          id: 'viento', name: 'Viento del este', short: 'VIENTO', color: '#a8e0d0',
          desc: 'El viento empuja a todos hacia la derecha.',
          // px/s de empuje constante en +x; la colisión de la arena (muros y columnas) lo frena.
          effects: { pushX: 28 }
        },
        // Día 34 (BUG-10): modificadores de la parte tardía (desde la oleada 20). No están en
        // la rotación temprana: los aplica la formación de la oleada (`wave.event`). Mismos
        // efectos justos que los de siempre: no tocan avisos, turno ni respiro.
        ceniza: {
          id: 'ceniza', name: 'Ceniza en el aire', short: 'CENIZA', color: '#c9b8a0',
          desc: 'La vista de los demonios se recorta un 35 %; sus avisos no cambian.',
          effects: { enemyViewMul: 0.65 }
        },
        marea: {
          id: 'marea', name: 'Marea de sangre', short: 'MAREA', color: '#d98a9f',
          desc: 'Los demonios se mueven un 10 % más rápido y ven un 20 % menos; sus avisos no cambian.',
          effects: { enemySpeedMul: 1.1, enemyViewMul: 0.8 }
        },
        vendaval: {
          id: 'vendaval', name: 'Vendaval', short: 'VENDAVAL', color: '#8fd0e8',
          desc: 'El viento empuja a todos hacia la derecha con más fuerza.',
          effects: { pushX: 40 }
        }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
