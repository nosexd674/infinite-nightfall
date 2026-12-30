

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SESSION_CONFIG = {
    start: { x: 384, y: 216 }, 
    maxAttackers: 1,           

    

    coordination: {
      turnGapMs: 380,          
      attacksBeforeBreath: 2,  
      breathMs: 1500,          
      standoffRadius: 52,      
      waitRadius: 96,          
      waitRadiusStep: 8,       
      slotHysteresis: 24,      
      defaultMaxMelee: 2
    },

    

    

    
    
    wavesCount: 10,           
    milestoneWave: 10,        
    waveDirector: {
      seed: 'infinite-nightfall', 
      waves: 10,                  
      intro: ['stalker', 'stalker', 'stalker', 'harrier'], 

      
      budget: { base: 6, step: 2.1, accel: 0.12 },
      budgetCap: 48,              

      
      cost: { stalker: 1, harrier: 2, brute: 4, ambusher: 2, controller: 3, support: 3 },

      
      newTypes: {
        ambusher: { fromWave: 11, weight: 3 },
        controller: { fromWave: 12, weight: 2 },
        support: { fromWave: 13, weight: 2 }
      },
      bruteFromWave: 2,           

      
      bossId: 'mano',
      
      bossCycle: ['mano', 'patas', 'tormenta'],
      bossFromWave: 10,
      bossEvery: 10,

      

      
      
      late: {
        fromWave: 20,
        powerBase: 60,
        powerCap: 64,
        rampWaves: 4,
        rotation: ['asedio', 'guardia', 'estela'],
        formations: {
          asedio: {
            name: 'Asedio',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'harrier', 'controller', 'controller', 'support', 'support'],
            pressure: 12,
            gapMul: 0.8,
            event: 'vendaval'
          },
          guardia: {
            name: 'Guardia',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'controller', 'controller', 'controller', 'support', 'support', 'support', 'ambusher', 'harrier', 'stalker'],
            pressure: 9,
            gapMul: 0.95,
            event: 'ceniza'
          },
          estela: {
            name: 'Estela',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'controller', 'controller', 'stalker', 'stalker', 'support'],
            pressure: 17,
            gapMul: 0.75,
            event: 'marea'
          }
        }
      },
      
      weights: {
        start: { stalker: 6, harrier: 2, brute: 0 },
        end: { stalker: 3, harrier: 4, brute: 4 }
      },
      maxEnemies: 16,             
      
      spawnGapMs: { first: 450, last: 280 }, 
      breakMs: { first: 1100, last: 900 },   
      clearHeal: { first: 20, last: 30 },    

      maxMelee: { base: 2, from: 3, every: 3, cap: 4 }
    },

    spawn: {
      minDistanceFromPlayer: 110,
      margin: 28,
      
      positions: [
        [140, 110], [628, 110], [140, 322], [628, 322],
        [384, 90], [100, 216], [668, 216], [384, 342],
        [230, 150], [538, 150], [230, 282], [538, 282]
      ]
    },

    waveBreakMs: 1100,   
    waveClearHeal: 20,   
    victoryDelayMs: 900, 
    defeatDelayMs: 900   
  };

  
  DS.SESSION_CONFIG.waves = new DS.WaveDirector(DS.SESSION_CONFIG.waveDirector).generate();
})(typeof window !== 'undefined' ? window : globalThis);
