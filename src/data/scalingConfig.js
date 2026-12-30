

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SCALING_CONFIG = {
    minLevel: 1,
    maxLevel: 30,          
    step: 0.01,            
    curve: {

      hp: { lin: 0.05, quad: 0.0022, max: 4.8 },

      damage: { lin: 0.025, quad: 0.00045, max: 2.2 },
      
      speed: { lin: 0.006, quad: 0, max: 1.2 },
      
      xp: { lin: 0.06, quad: 0.001, max: 3.6 }
    },
    
    min: {
      hp: 1,
      damage: 1,
      speed: 1,
      xp: 1
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
