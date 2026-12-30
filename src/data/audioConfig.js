

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var SFX = {
    
    attackLight: [
      { wave: 'triangle', f0: 660, f1: 260, dur: 0.07, gain: 0.22 },
      { noise: true, f0: 3200, f1: 1200, dur: 0.04, gain: 0.10, q: 0.9 }
    ],
    
    attackHeavy: [
      { wave: 'sawtooth', f0: 200, f1: 70, dur: 0.17, gain: 0.26 },
      { noise: true, f0: 1100, f1: 260, dur: 0.13, gain: 0.16, q: 0.7 }
    ],
    
    skill: [
      { wave: 'sawtooth', f0: 300, f1: 900, dur: 0.16, gain: 0.18, delay: 0.02 },
      { wave: 'sine', f0: 900, f1: 1500, dur: 0.12, gain: 0.12, delay: 0.08 }
    ],
    
    hit: [
      { noise: true, f0: 1400, f1: 400, dur: 0.06, gain: 0.26, q: 0.8 },
      { wave: 'square', f0: 320, f1: 150, dur: 0.05, gain: 0.12 }
    ],
    
    hitHeavy: [
      { noise: true, f0: 700, f1: 180, dur: 0.11, gain: 0.32, q: 0.6 },
      { wave: 'triangle', f0: 180, f1: 60, dur: 0.12, gain: 0.22 }
    ],
    
    parry: [
      { wave: 'sine', f0: 1320, f1: 1760, dur: 0.16, gain: 0.24 },
      { wave: 'triangle', f0: 880, f1: 1320, dur: 0.20, gain: 0.16, delay: 0.02 },
      { noise: true, f0: 4200, f1: 2200, dur: 0.05, gain: 0.14, q: 1.2 }
    ],
    
    dodge: [
      { noise: true, f0: 1800, f1: 500, dur: 0.12, gain: 0.16, q: 0.5 },
      { wave: 'sine', f0: 520, f1: 240, dur: 0.09, gain: 0.10 }
    ],
    
    guard: [
      { wave: 'square', f0: 150, f1: 90, dur: 0.07, gain: 0.14 },
      { noise: true, f0: 600, f1: 300, dur: 0.05, gain: 0.14, q: 0.7 }
    ],
    
    hurt: [
      { wave: 'sawtooth', f0: 380, f1: 110, dur: 0.18, gain: 0.24 },
      { noise: true, f0: 900, f1: 200, dur: 0.12, gain: 0.18, q: 0.6 }
    ],
    
    enemyDeath: [
      { noise: true, f0: 1000, f1: 160, dur: 0.22, gain: 0.22, q: 0.5 },
      { wave: 'triangle', f0: 420, f1: 80, dur: 0.24, gain: 0.18, delay: 0.03 }
    ],
    
    telegraph: [
      { wave: 'square', f0: 980, f1: 980, dur: 0.05, gain: 0.10 },
      { wave: 'square', f0: 980, f1: 980, dur: 0.05, gain: 0.10, delay: 0.09 }
    ],
    
    level: [
      { wave: 'triangle', f0: 523.25, f1: 523.25, dur: 0.10, gain: 0.18 },
      { wave: 'triangle', f0: 659.25, f1: 659.25, dur: 0.10, gain: 0.18, delay: 0.09 },
      { wave: 'triangle', f0: 783.99, f1: 783.99, dur: 0.16, gain: 0.20, delay: 0.18 }
    ],
    
    boss: [
      { wave: 'sawtooth', f0: 110, f1: 55, dur: 0.42, gain: 0.28 },
      { wave: 'square', f0: 220, f1: 82.5, dur: 0.30, gain: 0.12, delay: 0.05 },
      { noise: true, f0: 320, f1: 110, dur: 0.36, gain: 0.16, q: 0.4 }
    ],
    
    select: [
      { wave: 'sine', f0: 740, f1: 990, dur: 0.06, gain: 0.16 }
    ],
    
    wave: [
      { wave: 'triangle', f0: 440, f1: 440, dur: 0.09, gain: 0.14 },
      { wave: 'triangle', f0: 587.33, f1: 587.33, dur: 0.14, gain: 0.16, delay: 0.08 }
    ]
  };

  
  var MUSIC = {
    
    menu: {
      name: 'Noche de la Mariposa',
      stepDur: 0.30,
      steps: 16,
      tracks: [
        { wave: 'triangle', gain: 0.10, gate: 0.85, notes: [62, 0, 65, 69, 0, 67, 65, 0, 62, 0, 64, 67, 0, 65, 62, 0] },
        { wave: 'sine', gain: 0.14, gate: 0.9, notes: [38, 0, 0, 0, 0, 0, 0, 0, 36, 0, 0, 0, 0, 0, 0, 0] },
        { wave: 'sine', gain: 0.06, gate: 0.8, notes: [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 53, 0, 0, 0] }
      ]
    },
    
    run: {
      name: 'Filo en la Niebla',
      stepDur: 0.15,
      steps: 16,
      tracks: [
        { wave: 'square', gain: 0.07, gate: 0.7, notes: [74, 0, 76, 74, 72, 0, 69, 0, 74, 0, 77, 76, 74, 72, 69, 0] },
        { wave: 'triangle', gain: 0.12, gate: 0.9, notes: [38, 38, 0, 38, 41, 0, 38, 0, 43, 43, 0, 43, 45, 0, 41, 0] },
        { wave: 'sine', gain: 0.10, gate: 0.9, notes: [50, 0, 50, 0, 53, 0, 50, 0, 55, 0, 55, 0, 57, 0, 53, 0] }
      ]
    }
  };

  var AUDIO_CONFIG = {
    version: 1,
    
    masterGain: 0.8,
    
    busGain: 0.9,
    
    minGain: 0.0001,
    maxVol: 1,
    defaults: { music: 0.6, sfx: 0.8, muted: false },
    
    sfxNames: Object.keys(SFX),
    musicIds: Object.keys(MUSIC),
    sfx: SFX,
    music: MUSIC,
    
    midiToFreq: function (m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    }
  };

  DS.AUDIO_CONFIG = AUDIO_CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
