/* Datos de la sesión jugable (día 7, vertical slice; día 13: director de oleadas): oleadas
   (las genera DS.WaveDirector con semilla), aparición ordenada de enemigos, descanso entre
   oleadas y tiempos de cierre. Tiempos en milisegundos; posiciones en píxeles. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SESSION_CONFIG = {
    start: { x: 384, y: 216 }, // posición inicial del jugador (centro de la arena)
    maxAttackers: 1,           // token de ataque: solo un enemigo avisa o golpea a la vez (juego justo)

    // Coordinación entre enemigos (día 12). El token de ataque da el turno a un solo demonio
    // (también a los hostigadores), con un hueco entre ataque y ataque y un respiro real cada
    // cierto número de ataques. Además, solo `maxMelee` cuerpo a cuerpo por oleada pueden
    // presionar a la vez: el resto espera en ronda alrededor del jugador o se aparta.
    coordination: {
      turnGapMs: 380,          // hueco mínimo entre el fin de un ataque y el inicio del siguiente aviso
      attacksBeforeBreath: 2,  // ataques seguidos antes de una pausa de respiro
      breathMs: 1500,          // pausa real sin avisos ni ataques (respirar, moverse, leer la pantalla)
      standoffRadius: 52,      // px: los cuerpo a cuerpo con plaza pero sin turno se apartan hasta aquí
      waitRadius: 96,          // px: radio de la ronda de espera de los que no tienen plaza de presión
      waitRadiusStep: 8,       // px más por cada puesto de espera
      slotHysteresis: 24,      // px de ventaja para quien ya tenía plaza (evita parpadeos)
      defaultMaxMelee: 2
    },

    // Director de oleadas (día 13). Las oleadas de la sesión ya no son una lista fija: las
    // genera `DS.WaveDirector` (src/systems/WaveDirector.js) a partir de esta semilla y de la
    // curva de datos de abajo. Misma semilla -> mismas 10 oleadas, mismo orden y mismos tiempos.
    // La oleada 1 es fija (aprendizaje: 3 acechadores y 1 hostigador); de la 2 a la 10 el
    // presupuesto de amenaza crece y el sorteo se inclina a hostigadores y brutos.
    // El resultado se guarda en DS.SESSION_CONFIG.waves al cargar (abajo).
    // Día 14: la sesión ya no tiene techo. `wavesCount` / `milestoneWave` son el HITO de la
    // oleada 10 (al superarlo la partida sigue); el director genera oleadas 11, 12... sin
    // límite y el escalado por nivel (scalingConfig.js) se queda en el nivel 30.
    wavesCount: 10,           // hito de oleadas de la sesión (el director no se queda aquí)
    milestoneWave: 10,        // oleada-hito: al despejarla, hito y la partida continúa
    waveDirector: {
      seed: 'infinite-nightfall', // semilla por defecto (texto o número)
      waves: 10,                  // oleadas de referencia de la sesión (hito); generate() sigue
      intro: ['stalker', 'stalker', 'stalker', 'harrier'], // oleada 1 fija, en este orden
      // Presupuesto de amenaza de la oleada n: base + step*(n-1) + accel*(n-1)^2, con tope
      // `budgetCap` (48) para que la partida sin techo no desborde. Se gasta en demonios según
      // su coste; el sobrante menor que 1 punto se descarta.
      budget: { base: 6, step: 2.1, accel: 0.12 },
      budgetCap: 48,              // tope del presupuesto de amenaza (oleadas altas)
      // Coste en puntos de amenaza de cada tipo.
      // Día 19: coste de los tres arquetipos nuevos (todos ≤ coste del bruto: el tope de
      // amenaza de 16 demonios sigue siendo 16 × 4 = 64).
      cost: { stalker: 1, harrier: 2, brute: 4, ambusher: 2, controller: 3, support: 3 },
      // Día 19: arquetipos nuevos por oleada. Las oleadas 1 a 10 no cambian (misma semilla ->
      // mismas 10 oleadas de siempre); los nuevos entran en la parte sin techo: emboscador
      // desde la 11, controlador desde la 12 y apoyo desde la 13, con su peso de sorteo.
      newTypes: {
        ambusher: { fromWave: 11, weight: 3 },
        controller: { fromWave: 12, weight: 2 },
        support: { fromWave: 13, weight: 2 }
      },
      bruteFromWave: 2,           // los brutos empiezan a salir en la oleada 2
      // Jefes (día 15): la oleada n lleva jefe si n >= bossFromWave y (n - bossFromWave) es
      // múltiplo de bossEvery -> oleadas 10, 20, 30... (el hito y cada 10 oleadas sin techo).
      // La escena sustituye la tropa normal de esa oleada por el encuentro del jefe.
      bossId: 'mano',
      // Día 20: reparto de jefes por las oleadas-hito (10 mano, 20 patas, 30 tormenta, 40 mano...).
      bossCycle: ['mano', 'patas', 'tormenta'],
      bossFromWave: 10,
      bossEvery: 10,
      // Día 34 (BUG-10): parte tardía con variedad real. Desde `fromWave` las oleadas sin jefe
      // dejan de saturarse (12 brutos + 4 roles) y rotan entre tres formaciones con arquetipos
      // mezclados, una segunda acometida (`pulse`: el ritmo de aparición se acelera a mitad de
      // oleada con `gapMul`) y un modificador de arena propio (`event`, ver arenaConfig.js).
      // La dificultad efectiva es `power = amenaza + presión + rampa`, con tope `powerCap` (64):
      // sube de 58 (oleada 19) a 60 (jefe 20), 61, 62, 63 y 64 (desde la 24) y se queda en 64.
      // Las oleadas 1-19 no cambian: la formación solo se aplica desde la 20.
      late: {
        fromWave: 20,
        powerBase: 60,
        powerCap: 64,
        rampWaves: 4,
        rotation: ['asedio', 'guardia', 'estela'],
        formations: {
          asedio: {
            name: 'Asedio',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'harrier', 'controller', 'controller', 'support', 'support'],
            pressure: 12,
            gapMul: 0.8,
            event: 'vendaval'
          },
          guardia: {
            name: 'Guardia',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'controller', 'controller', 'controller', 'support', 'support', 'support', 'ambusher', 'harrier', 'stalker'],
            pressure: 9,
            gapMul: 0.95,
            event: 'ceniza'
          },
          estela: {
            name: 'Estela',
            enemies: ['brute', 'brute', 'brute', 'brute', 'brute', 'ambusher', 'ambusher', 'ambusher', 'ambusher', 'harrier', 'harrier', 'controller', 'controller', 'stalker', 'stalker', 'support'],
            pressure: 17,
            gapMul: 0.75,
            event: 'marea'
          }
        }
      },
      // Pesos de sorteo de cada tipo al principio y al final de la sesión; se interpolan.
      weights: {
        start: { stalker: 6, harrier: 2, brute: 0 },
        end: { stalker: 3, harrier: 4, brute: 4 }
      },
      maxEnemies: 16,             // tope de demonios por oleada (también tope del suelo de crecimiento)
      // Ritmo, descanso y curación al despejar: se interpolan de la oleada 1 a la 10.
      spawnGapMs: { first: 450, last: 280 }, // espera entre la aparición de un demonio y la marca del siguiente
      breakMs: { first: 1100, last: 900 },   // descanso entre oleadas
      clearHeal: { first: 20, last: 30 },    // vida que recupera al despejar (también en la 10: hito)
      // Plazas de presión cuerpo a cuerpo (día 12): 2 al inicio, +1 desde la oleada 3 y otra
      // cada 3 oleadas, con tope 4 -> [2, 2, 3, 3, 3, 4, 4, 4, 4, 4].
      maxMelee: { base: 2, from: 3, every: 3, cap: 4 }
    },

    // Aparición ordenada: nunca encima del jugador y lejos de los muros.
    spawn: {
      minDistanceFromPlayer: 110,
      margin: 28,
      // Puntos candidatos dentro de la arena (768x432). Se elige el más lejano al jugador.
      positions: [
        [140, 110], [628, 110], [140, 322], [628, 322],
        [384, 90], [100, 216], [668, 216], [384, 342],
        [230, 150], [538, 150], [230, 282], [538, 282]
      ]
    },

    waveBreakMs: 1100,   // descanso de la oleada 1 (cada oleada trae el suyo en waves[i].breakMs)
    waveClearHeal: 20,   // curación base al despejar (cada oleada trae la suya en waves[i].clearHeal)
    victoryDelayMs: 900, // pausa breve antes de la pantalla de resultado (victoria)
    defeatDelayMs: 900   // pausa breve antes de la pantalla de derrota
  };

  // Oleadas por defecto de la sesión: las genera el director con la semilla configurada.
  // (WaveDirector.js se carga antes que este archivo; ver index.html y tests/helpers/load.js.)
  DS.SESSION_CONFIG.waves = new DS.WaveDirector(DS.SESSION_CONFIG.waveDirector).generate();
})(typeof window !== 'undefined' ? window : globalThis);
