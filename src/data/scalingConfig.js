/* Datos del escalado por nivel (día 14). Todos los números del escalado viven aquí; el
   sistema (src/systems/LevelScaling.js) solo los aplica y la escena solo los consume.

   Nivel de la partida (L): es el número de oleada, del 1 al 30 (`minLevel`..`maxLevel`).
   La oleada 1 es el nivel 1 y no escala (multiplicador 1: los valores base de enemyConfig y
   progressionConfig no cambian). Por encima del nivel 30 el escalado se queda en los valores
   del nivel 30: el crecimiento es acotado y estable, sin NaN, Infinity ni desbordes, aunque
   la partida siga eternamente.

   Forma de la curva (por qué): valor(L) = 1 + lin*(L-1) + quad*(L-1)^2, redondeado a
   `step` (tramos de 0,01 para que la curva sea legible en una tabla).
   - La parte lineal da el crecimiento constante que el jugador nota oleada a oleada.
   - La parte cuadrática es pequeña al principio y pesa más al final: los primeros niveles
     (1-10) suben suave para que la sesión inicial siga siendo justa y jugable, y los niveles
     altos (11-30) aprietan de verdad, que es donde el jugador ya tiene mejoras y sinergias.
   - Cada magnitud tiene un tope (`max`) por si se cambia la fórmula en el futuro.
   - Vida y XP crecen más que daño y velocidad: el juego debe seguir siendo legible (telegraphs
     y tiempos de reacción no se escalan) y el jugador debe poder responder; la presión sube
     sobre todo por aguante enemigo y por recompensa, no por golpes imposibles de esquivar. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SCALING_CONFIG = {
    minLevel: 1,
    maxLevel: 30,          // tope de escalado: más allá se repiten los valores del nivel 30
    step: 0.01,            // los multiplicadores se redondean a tramos de 0,01
    curve: {
      // Multiplicador de vida máxima (y por tanto de la vida total de la oleada).
      // Día 36: quad 0.0025 -> 0.0022 (curva algo más suave desde la oleada 14; ver D-160).
      hp: { lin: 0.05, quad: 0.0022, max: 4.8 },
      // Multiplicador de daño de los golpes y dardos.
      // Día 36: quad 0.0006 -> 0.00045 (golpes algo menos duros desde la oleada 14; ver D-160).
      damage: { lin: 0.025, quad: 0.00045, max: 2.2 },
      // Multiplicador de velocidad de movimiento (persecución, retroceso y dardos).
      speed: { lin: 0.006, quad: 0, max: 1.2 },
      // Multiplicador de XP que da cada demonio derrotado (recompensa de los enemigos).
      xp: { lin: 0.06, quad: 0.001, max: 3.6 }
    },
    // Mínimos: nada escala a cero ni a negativo (daño mínimo 1, velocidad mínima 1 px/s...).
    min: {
      hp: 1,
      damage: 1,
      speed: 1,
      xp: 1
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
