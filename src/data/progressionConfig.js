/* Datos de progresión (día 8): curva de XP, XP por tipo de demonio y mejoras (cartas).
   Todos los números viven aquí; el sistema (src/systems/Progression.js) solo los aplica. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.PROGRESSION_CONFIG = {
    // Curva de XP: lo que cuesta pasar del nivel L al L+1 es
    //   round(base * growth^(L-1))
    // El nivel 2 llega rápido (base 30) y cada nivel cuesta un 32 % más; no hay tope duro:
    // la curva sigue creciendo indefinidamente.
    xp: {
      base: 30,
      growth: 1.32
    },

    // XP que da cada demonio al ser derrotado.
    enemyXp: {
      stalker: 14,
      brute: 26
    },

    cardsShown: 3, // cartas válidas y distintas que se ofrecen al subir de nivel

    // Teclas para elegir carta (1, 2, 3; también del bloque numérico).
    cardKeys: [
      ['Digit1', 'Numpad1'],
      ['Digit2', 'Numpad2'],
      ['Digit3', 'Numpad3']
    ],

    // Mejoras: cada una tiene id, nombre, descripción corta, nivel máximo y UN efecto.
    // effect.stat es el nombre del valor en los modificadores que calcula Progression.getModifiers():
    //   mul -> multiplica (por nivel acumulado); add -> suma (por nivel acumulado).
    // Todos los efectos se aplican en un solo lugar: Progression.applyTo().
    upgrades: [
      {
        id: 'filo_afilado',
        name: 'Filo afilado',
        desc: '+20 % de daño con todos los ataques.',
        maxLevel: 3,
        effect: { stat: 'damageMul', mul: 1.2 }
      },
      {
        id: 'ritmo_cortante',
        name: 'Ritmo cortante',
        desc: '+12 % de velocidad de ataque.',
        maxLevel: 2,
        effect: { stat: 'attackSpeed', mul: 1.12 }
      },
      {
        id: 'golpe_pesado',
        name: 'Golpe de montaña',
        desc: '+15 % de alcance en el ataque pesado.',
        maxLevel: 2,
        effect: { stat: 'heavyReachMul', mul: 1.15 }
      },
      {
        id: 'respiracion_profunda',
        name: 'Pulmón de acero',
        desc: '+25 de vida máxima y te cura 25 al elegirla.',
        maxLevel: 3,
        effect: { stat: 'maxHp', add: 25 }
      },
      {
        id: 'paso_ligero',
        name: 'Paso ligero',
        desc: '+10 % de velocidad de movimiento.',
        maxLevel: 3,
        effect: { stat: 'moveSpeed', mul: 1.1 }
      },
      {
        id: 'guardia_firme',
        name: 'Guardia firme',
        desc: '+20 de resistencia de guardia máxima.',
        maxLevel: 2,
        effect: { stat: 'maxStamina', add: 20 }
      },
      {
        id: 'contraataque',
        name: 'Contraataque',
        desc: 'El parry aturde 300 ms más a los demonios.',
        maxLevel: 2,
        effect: { stat: 'parryStunAdd', add: 300 }
      },
      {
        id: 'segundo_aliento',
        name: 'Segundo aliento',
        desc: '+10 de vida al despejar cada oleada.',
        maxLevel: 2,
        effect: { stat: 'waveHeal', add: 10 }
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
