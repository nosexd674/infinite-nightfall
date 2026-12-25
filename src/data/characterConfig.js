/* Personajes jugables (día 16): Tanjiro (referencia, valores actuales sin cambios), Zenitsu e
   Inosuke. Datos declarativos: estadísticas, cadena ligera propia, pesado, esquiva, guardia/parry
   y las habilidades H1/H2/ULT (los efectos de H1/H2/ULT llegan el día 17; aquí quedan sus datos).
   Tanjiro se construye copiando los valores de DS.COMBAT_CONFIG y DS.CONFIG.player para que la
   referencia no cambie aunque se retoquen los datos base. Decisiones D-071 a D-073. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  var CC = DS.COMBAT_CONFIG || {};
  var DEF = CC.defense || {};
  var PL = (DS.CONFIG && DS.CONFIG.player) || {};

  // Habilidades manuales (día 17). `kind` describe el efecto (ver CombatSystem.requestSkill);
  // `hitstop` y `knockback` se añadieron al programar los efectos (D-076). `armor` y
  // `postureDamage` quedan como datos reservados: no hay medidor de postura todavía (D-077).
  var SKILLS = {
    tanjiro: {
      h1: {
        id: 'corte_agua', name: 'Corte de Agua', kind: 'dash_arc',
        desc: 'Avance en arco', cooldownMs: 4000, startupMs: 120, activeMs: 160, recoveryMs: 260,
        damage: 18, advancePx: 44, reach: 42, width: 50, arc: 120, hitstop: 70, knockback: 160
      },
      h2: {
        id: 'danza_fuego', name: 'Danza del Dios del Fuego', kind: 'burst',
        desc: 'Ráfaga', cooldownMs: 6000, startupMs: 150, activeMs: 260, recoveryMs: 340,
        damage: 12, hits: 2, reach: 56, width: 48, arc: 180, hitstop: 45, knockback: 90
      },
      ult: {
        id: 'sol_mediodia', name: 'Sol de mediodía', kind: 'burst_area',
        desc: 'Ráfaga amplia alrededor', cooldownMs: 25000, startupMs: 300, activeMs: 500, recoveryMs: 520,
        damage: 30, hits: 3, radius: 96, hitstop: 60, knockback: 180
      }
    },
    zenitsu: {
      h1: {
        id: 'primera_forma', name: 'Primera Forma', kind: 'dash_line',
        desc: 'Desplazamiento relámpago', cooldownMs: 4000, startupMs: 70, activeMs: 180, recoveryMs: 240,
        damage: 20, advancePx: 84, reach: 34, width: 36, hitstop: 70, knockback: 140
      },
      h2: {
        id: 'contraataque', name: 'Contraataque instantáneo', kind: 'counter',
        desc: 'Contraataque tras esquiva o parry', cooldownMs: 5000, startupMs: 60, activeMs: 140, recoveryMs: 300,
        damage: 26, windowMs: 420, reach: 38, width: 42, arc: 120, hitstop: 90, knockback: 180
      },
      ult: {
        id: 'trueno_furia', name: 'Trueno y furia', kind: 'dash_multi',
        desc: 'Embestidas relámpago encadenadas', cooldownMs: 25000, startupMs: 120, activeMs: 520, recoveryMs: 480,
        damage: 22, hits: 5, advancePx: 70, reach: 38, width: 40, hitstop: 40, knockback: 80
      }
    },
    inosuke: {
      h1: {
        id: 'carga_bestial', name: 'Carga bestial', kind: 'dash_ram',
        desc: 'Embestida', cooldownMs: 4500, startupMs: 160, activeMs: 260, recoveryMs: 420,
        damage: 24, advancePx: 70, reach: 44, width: 50, hitstop: 90, knockback: 220, armor: true, postureDamage: 40
      },
      h2: {
        id: 'desgarro_doble', name: 'Desgarro doble', kind: 'area',
        desc: 'Área cercana con retroceso', cooldownMs: 6000, startupMs: 140, activeMs: 240, recoveryMs: 360,
        damage: 16, hits: 2, radius: 58, hitstop: 45, knockback: 240, postureDamage: 35
      },
      ult: {
        id: 'frenesi_colmillos', name: 'Frenesí de colmillos', kind: 'spin',
        desc: 'Giro de dos espadas alrededor', cooldownMs: 25000, startupMs: 220, activeMs: 640, recoveryMs: 560,
        damage: 18, hits: 6, radius: 72, hitstop: 35, knockback: 120, postureDamage: 60
      }
    }
  };

  var tanjiro = {
    id: 'tanjiro',
    name: 'Tanjiro Kamado',
    short: 'Tanjiro',
    desc: 'Equilibrado · alcance medio · combos fluidos y buen parry.',
    maxHp: DEF.maxHp || 100,
    stamina: (DEF.stamina && DEF.stamina.max) || 60,
    speed: PL.maxSpeed || 120,
    damageMul: 1,
    lightChain: clone(CC.lightChain || []),
    heavyAttack: clone(CC.heavyAttack || {}),
    dodge: clone(CC.dodge || {}),
    guard: clone((DEF.guard) || {}),
    parry: clone((DEF.parry) || {}),
    skills: SKILLS.tanjiro
  };

  DS.CHARACTER_CONFIG = {
    defaultId: 'tanjiro',
    order: ['tanjiro', 'zenitsu', 'inosuke'],
    characters: {
      tanjiro: tanjiro,

      // Zenitsu (D-071): velocidad explosiva (150 px/s), cadena de 4 golpes muy rápida, menos
      // vida (80) y algo menos de daño por golpe (×0,9); ventana de parry corta (130 ms) pero
      // recompensada (aturde 1050 ms) y esquiva más larga y con menos enfriamiento.
      zenitsu: {
        id: 'zenitsu',
        name: 'Zenitsu Agatsuma',
        short: 'Zenitsu',
        desc: 'Velocidad explosiva · ventanas cortas · castiga aperturas.',
        maxHp: 80,
        stamina: 50,
        speed: 150,
        damageMul: 0.9,
        lightChain: [
          { id: 'light1', damage: 7, startup: 45, active: 55, recovery: 110, reach: 30, width: 32, arc: 95, hitstop: 35, knockback: 55 },
          { id: 'light2', damage: 8, startup: 42, active: 55, recovery: 115, reach: 32, width: 34, arc: 105, hitstop: 38, knockback: 60 },
          { id: 'light3', damage: 9, startup: 45, active: 60, recovery: 125, reach: 34, width: 36, arc: 115, hitstop: 45, knockback: 70 },
          { id: 'light4', damage: 13, startup: 65, active: 75, recovery: 185, reach: 38, width: 42, arc: 140, hitstop: 65, knockback: 110 }
        ],
        heavyAttack: { id: 'heavy', damage: 22, startup: 200, active: 85, recovery: 320, reach: 44, width: 52, arc: 160, hitstop: 90, knockback: 200, moveFactor: 0.2 },
        dodge: { distance: 76, durationMs: 170, iframesMs: 150, cancelMs: 150, cooldownMs: 360 },
        guard: { damageReduction: 0.65, moveFactor: 0.55, releaseRecoveryMs: 100, guardBreak: { stunMs: 500 } },
        parry: { windowMs: 130, stunMs: 1050, failRecoveryMs: 280 },
        skills: SKILLS.zenitsu
      },

      // Inosuke (D-071): agresivo y resistente (120 PV), cadena de 5 golpes con más daño (×1,15),
      // alcance y ancho; algo más lento (108 px/s), esquiva más corta y enfriamiento mayor.
      inosuke: {
        id: 'inosuke',
        name: 'Inosuke Hashibira',
        short: 'Inosuke',
        desc: 'Agresivo · dos espadas · cadena larga y gran daño.',
        maxHp: 120,
        stamina: 65,
        speed: 108,
        damageMul: 1.15,
        lightChain: [
          { id: 'light1', damage: 9, startup: 80, active: 75, recovery: 180, reach: 35, width: 40, arc: 110, hitstop: 50, knockback: 80 },
          { id: 'light2', damage: 10, startup: 78, active: 75, recovery: 185, reach: 36, width: 42, arc: 120, hitstop: 52, knockback: 85 },
          { id: 'light3', damage: 11, startup: 82, active: 80, recovery: 195, reach: 38, width: 44, arc: 125, hitstop: 55, knockback: 95 },
          { id: 'light4', damage: 12, startup: 88, active: 85, recovery: 215, reach: 40, width: 48, arc: 135, hitstop: 60, knockback: 105 },
          { id: 'light5', damage: 18, startup: 120, active: 95, recovery: 300, reach: 46, width: 58, arc: 165, hitstop: 85, knockback: 150 }
        ],
        heavyAttack: { id: 'heavy', damage: 32, startup: 290, active: 110, recovery: 460, reach: 52, width: 66, arc: 190, hitstop: 120, knockback: 260, moveFactor: 0.12 },
        dodge: { distance: 50, durationMs: 230, iframesMs: 170, cancelMs: 195, cooldownMs: 520 },
        guard: { damageReduction: 0.6, moveFactor: 0.45, releaseRecoveryMs: 130, guardBreak: { stunMs: 600 } },
        parry: { windowMs: 140, stunMs: 900, failRecoveryMs: 360 },
        skills: SKILLS.inosuke
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
