

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  var CC = DS.COMBAT_CONFIG || {};
  var DEF = CC.defense || {};
  var PL = (DS.CONFIG && DS.CONFIG.player) || {};

  
  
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
    },
    mitsuri: {
      h1: {
        id: 'latigo_amor', name: 'Látigo de amor', kind: 'dash_arc',
        desc: 'Avance en arco largo', cooldownMs: 4500, startupMs: 130, activeMs: 190, recoveryMs: 280,
        damage: 22, advancePx: 40, reach: 66, width: 58, arc: 150, hitstop: 75, knockback: 190
      },
      h2: {
        id: 'enredo_amor', name: 'Enredo de amor', kind: 'area',
        desc: 'Barrido circular con retroceso', cooldownMs: 6500, startupMs: 150, activeMs: 270, recoveryMs: 370,
        damage: 15, hits: 2, radius: 74, hitstop: 50, knockback: 180, postureDamage: 40
      },
      ult: {
        id: 'ola_amor', name: 'Ola de amor', kind: 'burst_area',
        desc: 'Ola amplia alrededor', cooldownMs: 25000, startupMs: 290, activeMs: 520, recoveryMs: 520,
        damage: 27, hits: 3, radius: 110, hitstop: 62, knockback: 170
      }
    }
  };

  var STYLES = {
    zenitsu_rayo: {
      id: 'zenitsu_rayo', character: 'zenitsu', short: 'Dios del Trueno',
      name: 'Zenitsu · Dios del Trueno',
      desc: 'Estilo alternativo · Trueno dorado · más daño y alcance, parry más corto.',
      maxHp: 85, stamina: 55, speed: 142, damageMul: 1,
      lightChain: [
        { id: 'light1', damage: 8, startup: 48, active: 58, recovery: 115, reach: 34, width: 36, arc: 105, hitstop: 40, knockback: 65 },
        { id: 'light2', damage: 9, startup: 45, active: 58, recovery: 120, reach: 36, width: 38, arc: 115, hitstop: 42, knockback: 70 },
        { id: 'light3', damage: 10, startup: 48, active: 62, recovery: 130, reach: 38, width: 40, arc: 125, hitstop: 48, knockback: 80 },
        { id: 'light4', damage: 15, startup: 68, active: 78, recovery: 190, reach: 44, width: 46, arc: 150, hitstop: 70, knockback: 130 }
      ],
      heavyAttack: { id: 'heavy', damage: 27, startup: 210, active: 90, recovery: 330, reach: 50, width: 56, arc: 170, hitstop: 95, knockback: 230, moveFactor: 0.25 },
      parry: { windowMs: 120, stunMs: 1100, failRecoveryMs: 260 },
      sprite: 'zenitsu_trueno',
      skills: {
        h1: { id: 'corte_oro', name: 'Corte dorado', kind: 'dash_line', desc: 'Avance relámpago dorado', cooldownMs: 4500, startupMs: 80, activeMs: 200, recoveryMs: 260, damage: 24, advancePx: 74, reach: 38, width: 40, hitstop: 80, knockback: 170 },
        h2: { id: 'guardia_trueno', name: 'Guardia del trueno', kind: 'counter', desc: 'Contraataque tras esquiva o parry', cooldownMs: 5500, startupMs: 60, activeMs: 150, recoveryMs: 300, damage: 30, windowMs: 450, reach: 42, width: 46, arc: 130, hitstop: 90, knockback: 200 },
        ult: { id: 'dios_trueno', name: 'Dios del Trueno', kind: 'dash_multi', desc: 'Embestidas doradas encadenadas', cooldownMs: 25000, startupMs: 100, activeMs: 560, recoveryMs: 480, damage: 24, hits: 6, advancePx: 74, reach: 40, width: 44, hitstop: 40, knockback: 90 }
      }
    },
    inosuke_bestia: {
      id: 'inosuke_bestia', character: 'inosuke', short: 'Bestia indomable',
      name: 'Inosuke · Bestia indomable',
      desc: 'Estilo alternativo · hojas largas · más vida, alcance y daño; ataque más lento.',
      maxHp: 130, stamina: 70, speed: 102, damageMul: 1.2,
      lightChain: [
        { id: 'light1', damage: 11, startup: 88, active: 82, recovery: 190, reach: 40, width: 46, arc: 120, hitstop: 55, knockback: 90 },
        { id: 'light2', damage: 12, startup: 86, active: 84, recovery: 198, reach: 42, width: 48, arc: 130, hitstop: 58, knockback: 95 },
        { id: 'light3', damage: 14, startup: 92, active: 90, recovery: 212, reach: 45, width: 52, arc: 140, hitstop: 64, knockback: 110 },
        { id: 'light4', damage: 20, startup: 128, active: 100, recovery: 310, reach: 50, width: 60, arc: 175, hitstop: 92, knockback: 170 }
      ],
      heavyAttack: { id: 'heavy', damage: 38, startup: 310, active: 120, recovery: 480, reach: 58, width: 72, arc: 200, hitstop: 130, knockback: 300, moveFactor: 0.1 },
      parry: { windowMs: 150, stunMs: 1000, failRecoveryMs: 340 },
      sprite: 'inosuke_bestia',
      skills: {
        h1: { id: 'embestida_salvaje', name: 'Embestida salvaje', kind: 'dash_ram', desc: 'Embestida con aguante', cooldownMs: 5000, startupMs: 180, activeMs: 280, recoveryMs: 440, damage: 28, advancePx: 76, reach: 48, width: 54, hitstop: 95, knockback: 240, armor: true, postureDamage: 45 },
        h2: { id: 'tajo_circular', name: 'Tajo circular', kind: 'area', desc: 'Giro de hojas alrededor', cooldownMs: 6500, startupMs: 150, activeMs: 260, recoveryMs: 380, damage: 19, hits: 2, radius: 64, hitstop: 50, knockback: 260, postureDamage: 40 },
        ult: { id: 'furia_colmillos', name: 'Furia de colmillos', kind: 'spin', desc: 'Torbellino de dos hojas', cooldownMs: 25000, startupMs: 230, activeMs: 680, recoveryMs: 560, damage: 21, hits: 6, radius: 78, hitstop: 40, knockback: 140, postureDamage: 70 }
      }
    },
    tanjiro_sol: {
      id: 'tanjiro_sol', character: 'tanjiro', short: 'Marca solar',
      name: 'Tanjiro · Marca solar',
      desc: 'Estilo alternativo · marca solar · más daño y velocidad; menos vida y parry más corto.',
      maxHp: 95, stamina: 62, speed: 128, damageMul: 1.12,
      lightChain: [
        { id: 'light1', damage: 9, startup: 62, active: 64, recovery: 150, reach: 34, width: 38, arc: 110, hitstop: 44, knockback: 75 },
        { id: 'light2', damage: 10, startup: 60, active: 66, recovery: 160, reach: 36, width: 40, arc: 120, hitstop: 48, knockback: 85 },
        { id: 'light3', damage: 12, startup: 70, active: 74, recovery: 190, reach: 40, width: 46, arc: 135, hitstop: 58, knockback: 105 },
        { id: 'light4', damage: 18, startup: 96, active: 90, recovery: 270, reach: 46, width: 54, arc: 165, hitstop: 82, knockback: 160 }
      ],
      heavyAttack: { id: 'heavy', damage: 30, startup: 235, active: 95, recovery: 350, reach: 52, width: 62, arc: 180, hitstop: 110, knockback: 240, moveFactor: 0.2 },
      parry: { windowMs: 125, stunMs: 1150, failRecoveryMs: 300 },
      sprite: 'tanjiro_sol',
      skills: {
        h1: { id: 'corte_abrasador', name: 'Corte abrasador', kind: 'dash_arc', desc: 'Avance en arco con fuego', cooldownMs: 4500, startupMs: 110, activeMs: 170, recoveryMs: 280, damage: 21, advancePx: 56, reach: 46, width: 54, arc: 130, hitstop: 75, knockback: 180 },
        h2: { id: 'llamarada_giratoria', name: 'Llamarada giratoria', kind: 'burst', desc: 'Ráfaga de fuego en abanico', cooldownMs: 6500, startupMs: 140, activeMs: 280, recoveryMs: 360, damage: 14, hits: 2, reach: 60, width: 52, arc: 190, hitstop: 48, knockback: 110 },
        ult: { id: 'sol_naciente', name: 'Sol naciente', kind: 'burst_area', desc: 'Estallido solar alrededor', cooldownMs: 25000, startupMs: 280, activeMs: 540, recoveryMs: 500, damage: 33, hits: 3, radius: 100, hitstop: 65, knockback: 200 }
      }
    },
    mitsuri_petalos: {
      id: 'mitsuri_petalos', character: 'mitsuri', short: 'Pétalos de amor',
      name: 'Mitsuri · Pétalos de amor',
      desc: 'Estilo alternativo · látigo floral · más alcance, área y daño; menos vida y recuperación más lenta.',
      maxHp: 98, stamina: 76, speed: 112, damageMul: 1.12,
      lightChain: [
        { id: 'light1', damage: 10, startup: 78, active: 78, recovery: 180, reach: 58, width: 58, arc: 150, hitstop: 52, knockback: 80 },
        { id: 'light2', damage: 11, startup: 76, active: 82, recovery: 190, reach: 62, width: 64, arc: 165, hitstop: 56, knockback: 92 },
        { id: 'light3', damage: 13, startup: 82, active: 88, recovery: 210, reach: 68, width: 72, arc: 180, hitstop: 62, knockback: 105 },
        { id: 'light4', damage: 19, startup: 112, active: 104, recovery: 310, reach: 78, width: 86, arc: 220, hitstop: 88, knockback: 170 }
      ],
      heavyAttack: { id: 'heavy', damage: 34, startup: 290, active: 120, recovery: 450, reach: 88, width: 92, arc: 230, hitstop: 120, knockback: 250, moveFactor: 0.1 },
      parry: { windowMs: 130, stunMs: 1050, failRecoveryMs: 330 },
      sprite: 'mitsuri_petalos',
      skills: {
        h1: { id: 'latigo_petalos', name: 'Látigo de pétalos', kind: 'dash_arc', desc: 'Avance en arco ancho de pétalos', cooldownMs: 4500, startupMs: 120, activeMs: 210, recoveryMs: 290, damage: 24, advancePx: 46, reach: 78, width: 74, arc: 180, hitstop: 80, knockback: 200 },
        h2: { id: 'circulo_petalos', name: 'Círculo de pétalos', kind: 'area', desc: 'Barrido circular amplio', cooldownMs: 6500, startupMs: 150, activeMs: 290, recoveryMs: 380, damage: 17, hits: 2, radius: 92, hitstop: 52, knockback: 200, postureDamage: 45 },
        ult: { id: 'tormenta_amor', name: 'Tormenta de amor', kind: 'burst_area', desc: 'Tormenta amplia de pétalos alrededor', cooldownMs: 25000, startupMs: 280, activeMs: 580, recoveryMs: 520, damage: 30, hits: 3, radius: 128, hitstop: 66, knockback: 190 }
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
    order: ['tanjiro', 'zenitsu', 'inosuke', 'mitsuri'],
    styleOrder: ['zenitsu_rayo', 'inosuke_bestia', 'tanjiro_sol', 'mitsuri_petalos'],
    styles: STYLES,
    characters: {
      tanjiro: tanjiro,

      
      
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
      },

      
      mitsuri: {
        id: 'mitsuri',
        name: 'Mitsuri Kanroji',
        short: 'Mitsuri',
        desc: 'Alcance largo · látigo flexible · control de zona y mucha resistencia; recuperación lenta.',
        maxHp: 105,
        stamina: 70,
        speed: 116,
        damageMul: 1.05,
        lightChain: [
          { id: 'light1', damage: 9, startup: 72, active: 70, recovery: 165, reach: 48, width: 44, arc: 120, hitstop: 48, knockback: 75 },
          { id: 'light2', damage: 10, startup: 70, active: 72, recovery: 175, reach: 52, width: 48, arc: 130, hitstop: 50, knockback: 85 },
          { id: 'light3', damage: 11, startup: 74, active: 76, recovery: 195, reach: 56, width: 52, arc: 145, hitstop: 56, knockback: 95 },
          { id: 'light4', damage: 12, startup: 78, active: 80, recovery: 210, reach: 60, width: 56, arc: 160, hitstop: 62, knockback: 110 },
          { id: 'light5', damage: 16, startup: 104, active: 92, recovery: 290, reach: 66, width: 64, arc: 185, hitstop: 80, knockback: 150 }
        ],
        heavyAttack: { id: 'heavy', damage: 29, startup: 270, active: 110, recovery: 430, reach: 76, width: 70, arc: 200, hitstop: 110, knockback: 230, moveFactor: 0.12 },
        dodge: { distance: 62, durationMs: 205, iframesMs: 165, cancelMs: 175, cooldownMs: 470 },
        guard: { damageReduction: 0.62, moveFactor: 0.5, releaseRecoveryMs: 120, guardBreak: { stunMs: 560 } },
        parry: { windowMs: 135, stunMs: 1000, failRecoveryMs: 320 },
        skills: SKILLS.mitsuri
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
