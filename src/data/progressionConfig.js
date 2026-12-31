

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.PROGRESSION_CONFIG = {

    
    
    xp: {
      base: 30,
      growth: 1.32
    },

    enemyXp: {
      stalker: 14,
      brute: 26,
      harrier: 10,
      
      ambusher: 16,
      controller: 18,
      support: 12
    },

    cardsShown: 3, 

    

    fillers: [
      {
        id: 'venda_campo',
        name: 'Venda de campo',
        desc: 'Recupera 20 PV al elegirla. Sale cuando quedan pocas mejoras.',
        maxLevel: 1,
        repeatable: true,
        heal: 20
      },
      {
        id: 'balsamo_hierbas',
        name: 'Bálsamo de hierbas',
        desc: 'Recupera 30 PV al elegirla. Sale cuando quedan pocas mejoras.',
        maxLevel: 1,
        repeatable: true,
        heal: 30
      }
    ],

    cardKeys: [
      ['Digit1', 'Numpad1'],
      ['Digit2', 'Numpad2'],
      ['Digit3', 'Numpad3']
    ],

    

    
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
        desc: '+20 de resistencia de guardia máxima y rellena 20.',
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
      },

      {
        id: 'tajo_amplio',
        name: 'Tajo amplio',
        desc: '+20 % de ancho (área) en todos tus ataques.',
        maxLevel: 2,
        effect: { stat: 'areaMul', mul: 1.2 }
      },
      {
        id: 'sed_sangre',
        name: 'Sed de sangre',
        desc: '+1 de vida por cada demonio derrotado.',
        maxLevel: 3,
        effect: { stat: 'killHeal', add: 1 }
      },
      {
        id: 'piel_hierro',
        name: 'Piel de hierro',
        desc: '-10 % de daño recibido.',
        maxLevel: 3,
        effect: { stat: 'damageTakenMul', mul: 0.9 }
      },
      {
        id: 'reflejo_dorado',
        name: 'Reflejo dorado',
        desc: '+30 ms a la ventana de parry.',
        maxLevel: 2,
        effect: { stat: 'parryWindowAdd', add: 30 }
      },
      {
        id: 'viento_ligero',
        name: 'Viento en los talones',
        desc: '-15 % de enfriamiento de la esquiva.',
        maxLevel: 2,
        effect: { stat: 'dodgeCooldownMul', mul: 0.85 }
      },
      {
        id: 'ojo_experto',
        name: 'Ojo experto',
        desc: '+20 % de XP ganada.',
        maxLevel: 3,
        effect: { stat: 'xpMul', mul: 1.2 }
      },
      {
        id: 'dado_cargado',
        name: 'Dado cargado',
        desc: '+15 % de probabilidad de que la carta elegida suba 1 nivel extra.',
        maxLevel: 3,
        effect: { stat: 'luckChance', add: 0.15 }
      },
      {
        id: 'cazador_estrellas',
        name: 'Cazador de estrellas',
        desc: '+25 % de daño a demonios aturdidos.',
        maxLevel: 2,
        effect: { stat: 'stunnedDamageMul', mul: 1.25 }
      },
      {
        id: 'contragolpe',
        name: 'Contragolpe',
        desc: 'El primer golpe tras un parry hace +50 % de daño.',
        maxLevel: 2,
        effect: { stat: 'parryCounterMul', add: 0.5 }
      },
      {
        id: 'filo_largo',
        name: 'Filo largo',
        desc: '+15 % de alcance en los ataques ligeros.',
        maxLevel: 2,
        effect: { stat: 'lightReachMul', mul: 1.15 }
      },
      {
        id: 'guardia_eficiente',
        name: 'Guardia eficiente',
        desc: '-20 % de resistencia gastada al bloquear.',
        maxLevel: 2,
        effect: { stat: 'blockCostMul', mul: 0.8 }
      },
      {
        id: 'furia_ciega',
        name: 'Furia ciega',
        desc: '+25 % de daño hecho, pero +15 % de daño recibido.',
        maxLevel: 2,
        effects: [
          { stat: 'damageMul', add: 0.25 },
          { stat: 'damageTakenMul', add: 0.15 }
        ]
      },
      {
        id: 'pulso_firme',
        name: 'Pulso firme',
        desc: '+25 ms a la ventana de parry.',
        maxLevel: 2,
        effect: { stat: 'parryWindowAdd', add: 25 }
      },
      {
        id: 'estilo_depurado',
        name: 'Estilo depurado',
        desc: 'Solo con estilo base: +15 % de daño y +8 % de velocidad de movimiento.',
        maxLevel: 2,
        baseStyle: true,
        effects: [
          { stat: 'damageMul', mul: 1.15 },
          { stat: 'moveSpeed', mul: 1.08 }
        ]
      }
    ],

    
    
    synergies: [
      {
        id: 'corte_danzante',
        name: 'Corte danzante',
        desc: 'Filo afilado + Ritmo cortante: +10 % de daño extra.',
        requires: [{ id: 'filo_afilado', level: 1 }, { id: 'ritmo_cortante', level: 1 }],
        effects: [{ stat: 'damageMul', mul: 1.1 }]
      },
      {
        id: 'verdugo_estrellas',
        name: 'Verdugo de las estrellas',
        desc: 'Cazador de estrellas + Contraataque: +15 % de daño a aturdidos y +200 ms de aturdimiento del parry.',
        requires: [{ id: 'cazador_estrellas', level: 1 }, { id: 'contraataque', level: 1 }],
        effects: [{ stat: 'stunnedDamageMul', mul: 1.15 }, { stat: 'parryStunAdd', add: 200 }]
      },
      {
        id: 'muro_acero',
        name: 'Muro de acero',
        desc: 'Piel de hierro + Guardia firme: -10 % de daño recibido y +15 de resistencia máxima.',
        requires: [{ id: 'piel_hierro', level: 1 }, { id: 'guardia_firme', level: 1 }],
        effects: [{ stat: 'damageTakenMul', mul: 0.9 }, { stat: 'maxStamina', add: 15 }]
      },
      {
        id: 'baile_sombras',
        name: 'Baile de sombras',
        desc: 'Viento en los talones + Paso ligero: +10 % de velocidad y -10 % de enfriamiento de esquiva.',
        requires: [{ id: 'viento_ligero', level: 1 }, { id: 'paso_ligero', level: 1 }],
        effects: [{ stat: 'moveSpeed', mul: 1.1 }, { stat: 'dodgeCooldownMul', mul: 0.9 }]
      },
      {
        id: 'fortuna_cazador',
        name: 'Fortuna del cazador',
        desc: 'Ojo experto + Dado cargado: +10 % de XP y +10 % de probabilidad de carta doble.',
        requires: [{ id: 'ojo_experto', level: 1 }, { id: 'dado_cargado', level: 1 }],
        effects: [{ stat: 'xpMul', mul: 1.1 }, { stat: 'luckChance', add: 0.1 }]
      },
      {
        id: 'barrido_perfecto',
        name: 'Barrido perfecto',
        desc: 'Tajo amplio + Filo largo: +10 % de área y +10 % de alcance de los ataques ligeros.',
        requires: [{ id: 'tajo_amplio', level: 1 }, { id: 'filo_largo', level: 1 }],
        effects: [{ stat: 'areaMul', mul: 1.1 }, { stat: 'lightReachMul', mul: 1.1 }]
      },
      {
        id: 'paso_relampago',
        name: 'Paso relámpago',
        desc: 'Viento en los talones + Ritmo cortante: +10 % de velocidad de ataque y -10 % de enfriamiento de esquiva.',
        requires: [{ id: 'viento_ligero', level: 1 }, { id: 'ritmo_cortante', level: 1 }],
        effects: [{ stat: 'attackSpeed', mul: 1.1 }, { stat: 'dodgeCooldownMul', mul: 0.9 }]
      },
      {
        id: 'parry_maestro',
        name: 'Parry maestro',
        desc: 'Reflejo dorado + Contragolpe: +30 ms de ventana de parry y +25 % de daño del primer golpe tras un parry.',
        requires: [{ id: 'reflejo_dorado', level: 1 }, { id: 'contragolpe', level: 1 }],
        effects: [{ stat: 'parryWindowAdd', add: 30 }, { stat: 'parryCounterMul', add: 0.25 }]
      },
      {
        id: 'amanecer_cazador',
        name: 'Amanecer del cazador',
        desc: 'Marca solar equipada + Pulso firme: +15 % de daño.',
        style: 'tanjiro_sol',
        requires: [{ id: 'pulso_firme', level: 1 }],
        effects: [{ stat: 'damageMul', mul: 1.15 }]
      },
      {
        id: 'trueno_implacable',
        name: 'Trueno implacable',
        desc: 'Dios del Trueno equipado + Cazador de estrellas: +20 % de daño a aturdidos y +150 ms de aturdimiento del parry.',
        style: 'zenitsu_rayo',
        requires: [{ id: 'cazador_estrellas', level: 1 }],
        effects: [{ stat: 'stunnedDamageMul', mul: 1.2 }, { stat: 'parryStunAdd', add: 150 }]
      },
      {
        id: 'cuerpo_indomable',
        name: 'Cuerpo indomable',
        desc: 'Bestia indomable equipada + Piel de hierro: -10 % de daño recibido y +20 de vida máxima.',
        style: 'inosuke_bestia',
        requires: [{ id: 'piel_hierro', level: 1 }],
        effects: [{ stat: 'damageTakenMul', mul: 0.9 }, { stat: 'maxHp', add: 20 }]
      },
      {
        id: 'jardin_petalos',
        name: 'Jardín de pétalos',
        desc: 'Pétalos de amor equipada + Tajo amplio: +15 % de área y +10 % de alcance de los ataques ligeros.',
        style: 'mitsuri_petalos',
        requires: [{ id: 'tajo_amplio', level: 1 }],
        effects: [{ stat: 'areaMul', mul: 1.15 }, { stat: 'lightReachMul', mul: 1.1 }]
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
