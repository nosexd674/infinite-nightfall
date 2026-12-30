

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.COMBAT_CONFIG = {
    
    moveFactor: 0.35,

    

    lightChain: [
      {
        id: 'light1',
        damage: 8,
        startup: 70,
        active: 70,
        recovery: 170,
        reach: 32,     
        width: 34,     
        arc: 100,      
        hitstop: 45,   
        knockback: 70  
      },
      {
        id: 'light2',
        damage: 10,
        startup: 65,
        active: 70,
        recovery: 180,
        reach: 34,
        width: 38,
        arc: 115,
        hitstop: 50,
        knockback: 80
      },
      {
        id: 'light3',
        damage: 14,
        startup: 95,
        active: 85,
        recovery: 260,
        reach: 40,
        width: 46,
        arc: 140,
        hitstop: 70,
        knockback: 120
      }
    ],

    
    heavyAttack: {
      id: 'heavy',
      damage: 26,
      startup: 260,
      active: 100,
      recovery: 430,
      reach: 48,
      width: 58,
      arc: 170,
      hitstop: 105,
      knockback: 220,
      moveFactor: 0.15 
    },

    defense: {
      maxHp: 100,
      minHp: 1,            
      stamina: {
        max: 60,
        blockCost: 30,     
        regenDelayMs: 700, 
        regenPerSec: 30    
      },
      guard: {
        damageReduction: 0.7,   
        moveFactor: 0.5,        
        releaseRecoveryMs: 120, 
        guardBreak: { stunMs: 550 } 
      },
      parry: {
        windowMs: 150,        
        stunMs: 900,          
        failRecoveryMs: 340   
      },
      feedbackMs: 450 
    },

    dodge: {
      distance: 58,     
      durationMs: 210,  
      iframesMs: 180,   
      cancelMs: 180,    
      cooldownMs: 480   
    },

    combo: {
      windowMs: 1800
    },

    
    effects: {
      killPauseMs: 110, 
      flashMs: 90,      
      particles: {
        poolSize: 96,   
        hitCount: 5,    
        hitCountHeavy: 9, 
        deathCount: 16, 
        lifeMs: 380,
        speedMin: 35,   
        speedMax: 120,
        size: 2,        
        drag: 2.2       
      },
      trail: {
        max: 10,        
        lifeMs: 170,
        width: 3,       
        widthHeavy: 5,  
        colors: ['#bfe9ff', '#ffd9b0'] 
      },
      waterWave: {      
        lifeMs: 360,
        radiusStart: 12,
        radiusEnd: 46,
        extraReach: 6,  
        arcDeg: 135,
        colors: ['#e8fbff', '#57b7e8']
      },
      fireBurst: {      
        lifeMs: 300,
        radius: 38,
        embers: 8,      
        colors: ['#ffe9a8', '#ff5a3c']
      },
      
      parry: {          
        lifeMs: 280,
        radius: 18,
        sparks: 8,
        colors: ['#ffffff', '#8ff0ff']
      },
      deathWave: {      
        lifeMs: 320,
        radius: 20,
        colors: ['#ff5a3e', '#ffb454']
      }
    },

    damageNumber: {
      poolSize: 24,
      lifeMs: 650,
      risePx: 16,
      jitterPx: 6,  
      color: '#ffe9a8',
      outline: 'rgba(11, 10, 18, 0.9)'
    },

    dummy: {
      id: 'dummy',
      x: 448,
      y: 216,
      halfW: 9,
      halfH: 11,
      maxHp: 40,
      blinkMs: 110,
      respawnMs: 1500,
      friction: 900,

      
      attack: {
        id: 'dummySwing',
        telegraphMs: 600,   
        activeMs: 90,
        recoveryMs: 700,
        cooldownMs: 2400,   
        firstDelayMs: 1200, 
        triggerRange: 46,   
        reach: 34,
        width: 34,
        damage: 20
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
