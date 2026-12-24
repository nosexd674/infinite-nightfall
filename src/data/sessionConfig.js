/* Datos de la sesión jugable (día 7, vertical slice): oleadas, aparición ordenada de enemigos,
   descanso entre oleadas y tiempos de cierre. Tiempos en milisegundos; posiciones en píxeles. */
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

    // Tres oleadas con dificultad creciente. Dentro de cada oleada los enemigos entran de uno
    // en uno: primero la marca en el suelo (enemyConfig.shared.spawnMarkMs) y luego el enemigo.
    // spawnGapMs = espera entre que aparece un enemigo y se coloca la marca del siguiente.
    // Día 10: entran los hostigadores (dardo telegrafiado a media distancia). Mismos 14 demonios
    // en total: 6 acechadores, 3 brutos y 5 hostigadores.
    waves: [
      // maxMelee = plazas de presión cuerpo a cuerpo a la vez en esa oleada (día 12): la oleada 1
      // empieza con 2 y crece de forma controlada hasta 3 en la oleada 3.
      { id: 'wave1', title: 'Oleada 1', enemies: ['stalker', 'stalker', 'stalker', 'harrier'], spawnGapMs: 450, maxMelee: 2 },
      { id: 'wave2', title: 'Oleada 2', enemies: ['stalker', 'harrier', 'brute', 'harrier', 'stalker'], spawnGapMs: 400, maxMelee: 2 },
      { id: 'wave3', title: 'Oleada 3', enemies: ['harrier', 'brute', 'stalker', 'harrier', 'brute'], spawnGapMs: 350, maxMelee: 3 }
    ],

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

    waveBreakMs: 1100,   // descanso entre oleadas
    waveClearHeal: 20,   // vida que recupera el jugador al despejar una oleada (salvo la última)
    victoryDelayMs: 900, // pausa breve antes de la pantalla de resultado (victoria)
    defeatDelayMs: 900   // pausa breve antes de la pantalla de derrota
  };
})(typeof window !== 'undefined' ? window : globalThis);
