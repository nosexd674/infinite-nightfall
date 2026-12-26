/* Datos de los modos de juego P0 (día 21): «Supervivencia infinita» y «Arcade».
   Se carga después de sessionConfig.js (necesita DS.SESSION_CONFIG.waveDirector). Nada de DOM,
   azar ni reloj: solo datos y consultas.

   - survival (Supervivencia infinita): el modo de siempre. Sin techo: la oleada 10 es un hito y
     la partida sigue (jefes en 10, 20, 30… del ciclo). `waveDirector: null` -> usa tal cual la
     configuración de sesión, así que sus oleadas son exactamente las de siempre.
   - arcade (Arcade): noche corta con final. 5 rondas con los mismos datos base y la misma
     semilla que la supervivencia, pero con la curva (pesos de sorteo y tiempos de descanso y
     aparición) comprimida para llegar a su punto final en la ronda 5; rondas 1-3 con los
     mismos demonios que las oleadas 1-3 de la supervivencia. La ronda 5 es el jefe final: el
     Demonio de la mano (`waveDirector` del modo: waves 5, bossFromWave 5, bossEvery 1000,
     bossCycle ['mano']). Al superar la ronda 5 la partida termina con victoria; si caes antes,
     termina con derrota.

   Cada modo declara su récord en `record` (lógica en DS.ModeRecords): `key` es la marca
   principal y `order` ('desc' = más es mejor; 'asc' = menos es mejor) y `ties` los desempates
   en orden. `completed` vale 1 si la partida terminó en victoria y 0 si no.
     - Supervivencia: oleada alcanzada, luego más XP, luego menos tiempo.
     - Arcade: ganar (completed), luego ronda alcanzada, luego menos tiempo y luego más XP
       (entre victorias la ronda siempre es 5, así que decide el tiempo; entre derrotas decide
       la ronda y, a igual ronda, el tiempo). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.MODE_CONFIG = {
    defaultId: 'survival',
    order: ['survival', 'arcade'],
    modes: {
      survival: {
        id: 'survival',
        name: 'Supervivencia infinita',
        short: 'Supervivencia',
        desc: 'Sin techo: aguanta todo lo que puedas. La oleada 10 es un hito y después siguen los jefes en la 20, 30… Récord de la sesión: la oleada más alta alcanzada.',
        kind: 'endless',
        labelUnit: 'Oleada',
        waves: 10,           // hito de la sesión; el director sigue generando más allá
        milestoneWave: 10,
        endless: true,
        finalBoss: null,
        waveDirector: null,  // usa DS.SESSION_CONFIG.waveDirector tal cual
        record: {
          key: 'waveReached', order: 'desc',
          ties: [{ key: 'xpEarned', order: 'desc' }, { key: 'timeMs', order: 'asc' }]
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
      }
    }
  };

  var ModeConfig = {
    defaultId: function () { return DS.MODE_CONFIG.defaultId; },
    /** Lista de modos en el orden del menú (objetos completos). */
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
    /** Modo por id; un id desconocido o ausente cae al modo por defecto (supervivencia). */
    resolve: function (id) {
      return this.get(id) || DS.MODE_CONFIG.modes[DS.MODE_CONFIG.defaultId];
    },
    /** Configuración del director para el modo: la de sesión tal cual en supervivencia; en
        arcade, una copia de la de sesión con los cambios del modo (5 rondas, jefe en la 5).
        Misma semilla -> mismas oleadas. */
    directorConfig: function (id) {
      var mode = this.resolve(id);
      var baseCfg = DS.SESSION_CONFIG.waveDirector || {};
      if (!mode.waveDirector) return baseCfg;
      var out = {};
      var k;
      for (k in baseCfg) if (Object.prototype.hasOwnProperty.call(baseCfg, k)) out[k] = baseCfg[k];
      for (k in mode.waveDirector) if (Object.prototype.hasOwnProperty.call(mode.waveDirector, k)) out[k] = mode.waveDirector[k];
      return out;
    }
  };

  DS.ModeConfig = ModeConfig;
})(typeof window !== 'undefined' ? window : globalThis);
