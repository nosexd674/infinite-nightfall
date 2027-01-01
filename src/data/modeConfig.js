

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.MODE_CONFIG = {
    defaultId: 'survival',
    order: ['survival', 'arcade', 'challenge', 'caceria', 'practice'],
    modes: {
      survival: {
        id: 'survival',
        name: 'Supervivencia infinita',
        short: 'Supervivencia',
        desc: 'Sin techo: aguanta todo lo que puedas. La oleada 10 es un hito y después siguen los jefes en la 20, 30… Récord de la sesión: la oleada más alta alcanzada.',
        kind: 'endless',
        labelUnit: 'Oleada',
        waves: 10,           
        milestoneWave: 10,
        endless: true,
        finalBoss: null,
        waveDirector: null,  
        record: {
          key: 'waveReached', order: 'desc',
          ties: [{ key: 'xpEarned', order: 'desc' }, { key: 'timeMs', order: 'asc' }]
        }
      },
      challenge: {
        id: 'challenge',
        name: 'Desafío',
        short: 'Desafío',
        desc: 'Misma partida para todos: semilla fija «infinite-nightfall-desafio». Sin techo, como Supervivencia, con récord propio por personaje.',
        kind: 'endless',
        labelUnit: 'Oleada',
        waves: 10,
        milestoneWave: 10,
        endless: true,
        finalBoss: null,
        seed: 'infinite-nightfall-desafio',
        waveDirector: null,  
        record: {
          key: 'waveReached', order: 'desc',
          ties: [{ key: 'xpEarned', order: 'desc' }, { key: 'timeMs', order: 'asc' }],
          perCharacter: true
        }
      },
      arcade: {
        id: 'arcade',
        name: 'Arcade',
        short: 'Arcade',
        desc: 'Noche corta con final: 5 rondas y el Demonio de la mano como jefe final. Si caes, la ronda a la que llegaste es tu marca; si ganas, cuenta el tiempo.',
        kind: 'arcade',
        labelUnit: 'Ronda',
        waves: 5,
        milestoneWave: 0,
        endless: false,
        finalBoss: 'mano',
        waveDirector: { waves: 5, bossFromWave: 5, bossEvery: 1000, bossCycle: ['mano'] },
        record: {
          key: 'completed', order: 'desc',
          ties: [{ key: 'waveReached', order: 'desc' }, { key: 'timeMs', order: 'asc' }, { key: 'xpEarned', order: 'desc' }]
        }
      },
      caceria: {
        id: 'caceria',
        name: 'Cacería',
        short: 'Cacería',
        desc: 'Seis rondas cortas en el Santuario de las Brasas, con la brasa viva empujando hacia la derecha todo el rato. Récord: completar las seis rondas o la ronda alcanzada.',
        kind: 'hunt',
        labelUnit: 'Ronda',
        waves: 6,
        milestoneWave: 0,
        endless: false,
        finalBoss: null,
        arena: 'santuario',
        event: 'brasa',
        waveDirector: { waves: 6, bossFromWave: 0, bossEvery: 0, bossCycle: [] },
        record: {
          key: 'completed', order: 'desc',
          ties: [{ key: 'waveReached', order: 'desc' }, { key: 'timeMs', order: 'asc' }, { key: 'xpEarned', order: 'desc' }]
        }
      },
      practice: {
        id: 'practice',
        name: 'Práctica',
        short: 'Práctica',
        desc: 'Sin récord y sin muerte: elige personaje, estilo y oleada inicial para probar controles, habilidades y sinergias. Los demonios atacan pero no te matan.',
        kind: 'endless',
        startWaves: [1, 5, 10, 15, 20],
        labelUnit: 'Oleada',
        waves: 10,
        milestoneWave: 10,
        endless: true,
        finalBoss: null,
        waveDirector: null,
        practice: true,
        record: null
      }
    }
  };

  var ModeConfig = {
    defaultId: function () { return DS.MODE_CONFIG.defaultId; },

    list: function () {
      var out = [];
      for (var i = 0; i < DS.MODE_CONFIG.order.length; i++) {
        var m = DS.MODE_CONFIG.modes[DS.MODE_CONFIG.order[i]];
        if (m) out.push(m);
      }
      return out;
    },
    has: function (id) { return !!(id && DS.MODE_CONFIG.modes[id]); },
    get: function (id) { return this.has(id) ? DS.MODE_CONFIG.modes[id] : null; },

    resolve: function (id) {
      return this.get(id) || DS.MODE_CONFIG.modes[DS.MODE_CONFIG.defaultId];
    },

    directorConfig: function (id) {
      var mode = this.resolve(id);
      var baseCfg = DS.SESSION_CONFIG.waveDirector || {};
      if (!mode.waveDirector && !mode.seed) return baseCfg;
      var out = {};
      var k;
      for (k in baseCfg) if (Object.prototype.hasOwnProperty.call(baseCfg, k)) out[k] = baseCfg[k];
      if (mode.waveDirector) {
        for (k in mode.waveDirector) if (Object.prototype.hasOwnProperty.call(mode.waveDirector, k)) out[k] = mode.waveDirector[k];
      }
      if (mode.seed) out.seed = mode.seed;
      return out;
    }
  };

  DS.ModeConfig = ModeConfig;
})(typeof window !== 'undefined' ? window : globalThis);
