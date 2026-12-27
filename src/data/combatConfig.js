/* Datos de combate (días 5-6): cadena ligera, ataque pesado, hitstop, retroceso, números de
   daño, defensa (esquiva, guardia, parry, resistencia), contador de combo y maniquí.
   Todos los tiempos van en milisegundos; distancias en píxeles de mundo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.COMBAT_CONFIG = {
    // Velocidad del jugador mientras ataca (1 = sin penalización).
    moveFactor: 0.35,

    // Cadena de ataque ligero: 3 golpes. Cada uno tiene anticipación, fase activa y recuperación.
    // La ventana de encadenado empieza al terminar la fase activa (startup + active) y dura
    // hasta el final de la recuperación. Una pulsación anterior se guarda (buffer) y encadena
    // en cuanto se abre la ventana.
    lightChain: [
      {
        id: 'light1',
        damage: 8,
        startup: 70,
        active: 70,
        recovery: 170,
        reach: 32,     // profundidad de la hitbox delante del jugador
        width: 34,     // ancho de la hitbox (eje perpendicular)
        arc: 100,      // arco visual del corte (grados)
        hitstop: 45,   // ms de congelación al impactar
        knockback: 70  // px/s de impulso al objetivo (retroceso leve)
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

    // Ataque pesado (día 6): más lento, más daño, más alcance y arco, hitstop mayor.
    // No forma parte de la cadena ligera y no encadena con ella.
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
      moveFactor: 0.15 // velocidad del jugador mientras carga el pesado
    },

    // Defensa del jugador (día 6).
    defense: {
      maxHp: 100,
      minHp: 1,            // el maniquí de práctica nunca mata al jugador
      stamina: {
        max: 60,
        blockCost: 30,     // resistencia que gasta cada golpe bloqueado
        regenDelayMs: 700, // espera antes de empezar a recuperar
        regenPerSec: 30    // resistencia recuperada por segundo
      },
      guard: {
        damageReduction: 0.7,   // 70 % menos daño al bloquear
        moveFactor: 0.5,        // velocidad del jugador mientras guarda
        releaseRecoveryMs: 120, // recuperación al soltar una guardia normal
        guardBreak: { stunMs: 550 } // aturdimiento al agotar la resistencia
      },
      parry: {
        windowMs: 150,        // ventana de parry desde la pulsación de guardia
        stunMs: 900,          // aturdimiento que recibe el atacante
        failRecoveryMs: 340   // castigo si se suelta antes de que acabe la ventana
      },
      feedbackMs: 450 // duración del aviso flotante ("¡PARRY!", "BLOQUEO", ...)
    },

    // Esquiva: desplazamiento corto con invulnerabilidad al principio.
    dodge: {
      distance: 58,     // px recorridos en total
      durationMs: 210,  // duración del desplazamiento
      iframesMs: 180,   // invulnerabilidad desde el inicio
      cancelMs: 180,    // desde aquí se puede cancelar con ataque ligero
      cooldownMs: 480   // tiempo mínimo entre dos esquivas (contado desde el inicio)
    },

    // Contador de combo: sube con cada golpe que impacta y se reinicia al vencer el tiempo.
    combo: {
      windowMs: 1800
    },

    // Efectos visuales del slice (día 7): estela de la katana, onda de agua, estallido de fuego,
    // partículas (pool fijo) y pausa breve al matar. Sin arte definitivo: formas y colores.
    effects: {
      killPauseMs: 110, // pausa breve del mundo al derrotar a un enemigo
      flashMs: 90,      // destello claro al derrotar a un enemigo
      particles: {
        poolSize: 96,   // máximo de partículas activas (no se crean objetos por frame)
        hitCount: 5,    // chispas por golpe normal
        hitCountHeavy: 9, // chispas por golpe pesado
        deathCount: 16, // partículas al derrotar a un enemigo
        lifeMs: 380,
        speedMin: 35,   // px/s
        speedMax: 120,
        size: 2,        // lado del píxel de partícula
        drag: 2.2       // frenado exponencial por segundo
      },
      trail: {
        max: 10,        // posiciones guardadas de la estela de la katana
        lifeMs: 170,
        width: 3,       // grosor del arco de estela (ligero)
        widthHeavy: 5,  // grosor del arco de estela (pesado)
        colors: ['#bfe9ff', '#ffd9b0'] // [ligero, pesado]
      },
      waterWave: {      // golpe de agua (Respiración de Agua) al acertar el 3.er golpe ligero
        lifeMs: 360,
        radiusStart: 12,
        radiusEnd: 46,
        extraReach: 6,  // el radio final cubre al menos el alcance del golpe + esto
        arcDeg: 135,
        colors: ['#e8fbff', '#57b7e8']
      },
      fireBurst: {      // estallido de fuego al acertar el ataque pesado
        lifeMs: 300,
        radius: 38,
        embers: 8,      // chispas naranjas extra
        colors: ['#ffe9a8', '#ff5a3c']
      },
      // Día 23 (VFX prioritarios, colores de la paleta `src/data/palette.js`):
      parry: {          // destello del parry: anillo, cruz de luz y chispas claras
        lifeMs: 280,
        radius: 18,
        sparks: 8,
        colors: ['#ffffff', '#8ff0ff']
      },
      deathWave: {      // anillo de muerte de un enemigo alrededor del cuerpo
        lifeMs: 320,
        radius: 20,
        colors: ['#ff5a3e', '#ffb454']
      }
    },

    // Números de daño flotantes (pool fijo: nunca se crean objetos por golpe).
    damageNumber: {
      poolSize: 24,
      lifeMs: 650,
      risePx: 16,
      jitterPx: 6,  // desplazamiento horizontal alterno para que no se solapen
      color: '#ffe9a8',
      outline: 'rgba(11, 10, 18, 0.9)'
    },

    // Maniquí de entrenamiento (interfaz de objetivo: getHurtbox / takeDamage / alive).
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
      // Ataque de prueba del maniquí (solo banco de pruebas, no es un enemigo real).
      // Telegraph claro antes de golpear; un golpe por swing; el jugador puede esquivarlo,
      // bloquearlo o hacer parry para aturdir al maniquí.
      attack: {
        id: 'dummySwing',
        telegraphMs: 600,   // aviso visual antes de golpear (el plan pide 250-900 ms)
        activeMs: 90,
        recoveryMs: 700,
        cooldownMs: 2400,   // espera tras terminar el golpe
        firstDelayMs: 1200, // espera inicial al entrar a la arena o al renacer
        triggerRange: 46,   // empieza el aviso si el jugador está a esta distancia o menos
        reach: 34,
        width: 34,
        damage: 20
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
