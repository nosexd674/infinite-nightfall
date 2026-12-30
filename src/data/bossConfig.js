

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.BOSS_CONFIG = {

    id: 'mano',
    name: 'Demonio de la mano',
    maxHp: 300,          
    halfW: 18,           
    halfH: 20,
    speed: 26,           
    xp: 140,             
    attackRange: 64,     
    firstDelayMs: 900,   
    transitionMs: 800,   
    stunCapMs: 1600,     
    stunRecoverMs: 450,  
    deathMs: 600,        
    knockbackScale: 0,   
    hitFlashMs: 110,
    
    attacks: {
      
      sweep: {
        id: 'manoSweep',
        name: 'Barrido',
        damage: 22,
        activeMs: 120,
        recoveryMs: 780,
        knockback: 240,
        hitstop: 90,
        unblockable: false
      },

      grab: {
        id: 'manoGrab',
        name: 'Agarre',
        damage: 30,
        activeMs: 100,
        recoveryMs: 920,
        knockback: 160,
        hitstop: 110,
        unblockable: true
      }
    },

    phases: {
      secondAtHpPct: 0.5,
      data: {
        1: {
          cooldownMs: 1250,
          sequence: ['sweep', 'grab', 'sweep'],
          sweep: { reach: 90, width: 92, telegraphMs: 760 },
          grab: { reach: 72, width: 24, telegraphMs: 820 }
        },
        2: {
          cooldownMs: 950,
          sequence: ['sweep', 'grab', 'sweep', 'grab'],
          sweep: { reach: 104, width: 118, telegraphMs: 640 },
          grab: { reach: 82, width: 26, telegraphMs: 700 }
        }
      }
    },

    adds: {
      type: 'stalker',
      fromPhase: 2,
      firstDelayMs: 1800,
      everyMs: 9000,
      maxAlive: 2,
      maxTotal: 4
    },
    
    colors: {
      body: '#3b1b3f',
      body2: '#6d2f5e',
      horn: '#1a0c1e',
      eye: '#ffd75a',
      mark: '#d1344a',
      phase2Body: '#5a1622',
      phase2Body2: '#a83232',
      phase2Horn: '#2a0a10',
      phase2Eye: '#ff5a3c',
      sweep: '#ff5a6e',
      sweepFill: 'rgba(255, 90, 110, 0.20)',
      grab: '#ffb454',
      grabFill: 'rgba(255, 180, 84, 0.22)',
      palette: ['#ffd27a', '#ff5a3e', '#8e2a5a', '#2a1020']
    },

    

    patas: {
      id: 'patas',
      name: 'Demonio de las patas',
      shape: 'patas',
      maxHp: 320, 
      halfW: 22,
      halfH: 18,
      speed: 38,
      xp: 170,
      attackRange: 74,
      firstDelayMs: 750,
      transitionMs: 700,
      stunCapMs: 1500,
      stunRecoverMs: 420,
      deathMs: 600,
      knockbackScale: 0,
      hitFlashMs: 110,
      attacks: {
        pinza: {
          id: 'patasPinza',
          name: 'Pinza cruzada',
          kind: 'cross',
          damage: 20,
          activeMs: 110,
          recoveryMs: 780,
          knockback: 240,
          hitstop: 90,
          unblockable: false,
          colors: { line: '#5ff2d0', fill: 'rgba(95, 242, 208, 0.20)' }
        },
        embestida: {
          id: 'patasEmbestida',
          name: 'Embestida',
          kind: 'line',
          damage: 28,
          activeMs: 260,
          recoveryMs: 860,
          knockback: 220,
          hitstop: 110,
          unblockable: true,
          dashSpeed: 470,
          hudWarning: '¡EMBESTIDA! ESQUIVA O PARRY',
          colors: { line: '#ff8a3c', fill: 'rgba(255, 138, 60, 0.22)' }
        }
      },
      phases: {
        secondAtHpPct: 0.5,
        data: {
          1: {
            cooldownMs: 1150,
            sequence: ['pinza', 'embestida'],
            pinza: { reach: 84, width: 20, telegraphMs: 760 },
            embestida: { reach: 130, width: 26, telegraphMs: 820, dashSpeed: 470 }
          },
          2: {
            cooldownMs: 880,
            sequence: ['pinza', 'embestida', 'pinza'],
            pinza: { reach: 96, width: 22, telegraphMs: 600 },
            embestida: { reach: 180, width: 30, telegraphMs: 640, dashSpeed: 560 }
          }
        }
      },
      adds: {
        type: 'ambusher',
        fromPhase: 2,
        firstDelayMs: 2200,
        everyMs: 9500,
        maxAlive: 2,
        maxTotal: 3
      },
      colors: {
        body: '#1e3a36',
        body2: '#2f6d63',
        horn: '#0c1a18',
        eye: '#9be36a',
        mark: '#4fd1c5',
        phase2Body: '#3a1a20',
        phase2Body2: '#7a2f42',
        phase2Horn: '#20090f',
        phase2Eye: '#ff8a3c',
        sweep: '#5ff2d0',
        sweepFill: 'rgba(95, 242, 208, 0.20)',
        grab: '#ff8a3c',
        grabFill: 'rgba(255, 138, 60, 0.22)',
        palette: ['#5ff2d0', '#ff8a3c', '#2f6d63', '#0c1a18']
      }
    },

    

    
    tormenta: {
      id: 'tormenta',
      name: 'Demonio de la tormenta',
      shape: 'tormenta',
      maxHp: 250,
      halfW: 16,
      halfH: 20,
      speed: 24,
      xp: 175,
      attackRange: 220,
      firstDelayMs: 800,
      transitionMs: 750,
      stunCapMs: 1600,
      stunRecoverMs: 450,
      deathMs: 600,
      knockbackScale: 0,
      hitFlashMs: 110,
      attacks: {
        orbe: {
          id: 'tormentaOrbe',
          name: 'Orbe de tormenta',
          kind: 'orb',
          damage: 16,
          activeMs: 80,
          recoveryMs: 700,
          knockback: 140,
          hitstop: 80,
          unblockable: false,
          shotSpeed: 190,
          shotRange: 320,
          shotRadius: 4,
          orbs: 1,
          spreadDeg: 22,
          colors: { line: '#8fd3ff', fill: 'rgba(143, 211, 255, 0.22)' }
        },
        onda: {
          id: 'tormentaOnda',
          name: 'Onda de choque',
          kind: 'nova',
          damage: 20,
          activeMs: 110,
          recoveryMs: 800,
          knockback: 300,
          hitstop: 90,
          unblockable: false,
          colors: { line: '#c39bff', fill: 'rgba(195, 155, 255, 0.22)' }
        }
      },
      phases: {
        secondAtHpPct: 0.5,
        data: {
          1: {
            cooldownMs: 1250,
            sequence: ['orbe', 'onda'],
            orbe: { telegraphMs: 640, orbs: 1, shotSpeed: 180 },
            onda: { reach: 56, width: 112, telegraphMs: 760 }
          },
          2: {
            cooldownMs: 900,
            sequence: ['orbe', 'orbe', 'onda'],
            orbe: { telegraphMs: 520, orbs: 3, spreadDeg: 20, shotSpeed: 210 },
            onda: { reach: 68, width: 136, telegraphMs: 600 }
          }
        }
      },
      colors: {
        body: '#2a1b4d',
        body2: '#4f37a8',
        horn: '#140c28',
        eye: '#8fd3ff',
        mark: '#7c5cff',
        phase2Body: '#4d1b3a',
        phase2Body2: '#a8327a',
        phase2Horn: '#281028',
        phase2Eye: '#ff7ad9',
        sweep: '#8fd3ff',
        sweepFill: 'rgba(143, 211, 255, 0.22)',
        grab: '#c39bff',
        grabFill: 'rgba(195, 155, 255, 0.22)',
        palette: ['#8fd3ff', '#c39bff', '#4f37a8', '#140c28']
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
