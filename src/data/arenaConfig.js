

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  
  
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

    obstacles: [
      { x: 192, y: 120, w: 40, h: 40 },
      { x: 536, y: 120, w: 40, h: 40 },
      { x: 192, y: 272, w: 40, h: 40 },
      { x: 536, y: 272, w: 40, h: 40 }
    ],
    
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

  var santuario = {
    id: 'santuario',
    name: 'Santuario de las Brasas',
    short: 'Santuario',
    desc: 'Cuatro pilares de brasa: la brasa viva del modo Cacería empuja a todos hacia la derecha.',
    width: 768,
    height: 432,
    tile: 24,
    wall: 12,
    obstacles: [
      { x: 200, y: 112, w: 36, h: 36 },
      { x: 532, y: 112, w: 36, h: 36 },
      { x: 200, y: 284, w: 36, h: 36 },
      { x: 532, y: 284, w: 36, h: 36 }
    ],
    spawnPositions: [
      [140, 110], [628, 110], [140, 322], [628, 322],
      [384, 90], [100, 216], [668, 216], [384, 342],
      [270, 110], [498, 110], [270, 330], [498, 330]
    ],
    theme: {
      outer: '#0c0705', floorA: '#241a16', floorB: '#201612', line: '#33231c',
      wall: '#4a2f24', wallEdge: '#7a4a36',
      pillar: { top: '#6b4a3a', face: '#3d2a21', edge: '#a06e52' }
    }
  };

  DS.ARENA_CONFIG = {
    defaultId: 'patio',
    order: ['patio', 'templo', 'santuario'],
    arenas: { patio: patio, templo: templo, santuario: santuario },

    events: {
      firstWave: 2,          
      everyWaves: 2,         
      warnMs: 1200,          
      maxActive: 1,          
      skipBossWaves: true,   
      
      incompatible: [['viento', 'frenesi']],
      rotation: ['niebla', 'frenesi', 'viento'],
      modifiers: {
        niebla: {
          id: 'niebla', name: 'Niebla densa', short: 'NIEBLA', color: '#9fb7d9',
          desc: 'La vista de los demonios se recorta un 30 %.',
          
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
          
          effects: { pushX: 28 }
        },

        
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
        },
        brasa: {
          id: 'brasa', name: 'Brasa viva', short: 'BRASA', color: '#ff9b5c',
          desc: 'El aire caliente del santuario empuja a todos hacia la derecha.',
          effects: { pushX: 34 }
        }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
