/* Datos de enemigos (días 7 y 10): acechador, bruto y hostigador.
   Todos los tiempos van en milisegundos; distancias y velocidades en píxeles de mundo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.ENEMY_CONFIG = {
    // Valores comunes a todos los enemigos.
    shared: {
      spawnMarkMs: 800,    // marca visible en el suelo antes de aparecer (entrada ordenada)
      hitFlashMs: 110,     // parpadeo blanco al recibir daño
      knockFriction: 800,  // frenado del retroceso (px/s²)
      deathMs: 380,        // animación de muerte antes de desaparecer
      separationRange: 20, // los enemigos se empujan si están más cerca que esto
      separationForce: 90, // px/s de empuje entre enemigos
      hpBarWidth: 18,      // barra de vida sobre la cabeza
      hpBarHeight: 2,
      stunSpinMs: 110,     // velocidad del giro de las estrellas de aturdimiento
      // Percepción y memoria (día 11). Cada tipo añade su `visionRange`, `hearRange`,
      // `reactionMs` y `searchMs`.
      memoryArriveRadius: 10, // px: se da por llegado a la última posición conocida
      searchRadius: 30,       // px: radio del pequeño registro alrededor de la última posición vista
      searchStepMs: 650       // ms entre puntos del registro de búsqueda
    },

    // Tipos de enemigo: acechador (cuerpo a cuerpo rápido), bruto (lento y duro) y hostigador
    // (a media distancia, dispara dardos telegrafiados).
    types: {
      // Demonio acechador: rápido, frágil, golpe corto.
      stalker: {
        id: 'stalker',
        name: 'Demonio acechador',
        maxHp: 50,
        halfW: 7,
        halfH: 9,
        speed: 48,          // px/s al perseguir
        attackTrigger: 34,  // distancia a la que inicia el aviso
        telegraphMs: 620,   // aviso antes de golpear (entre 250 y 900 ms)
        activeMs: 90,
        recoveryMs: 640,
        cooldownMs: 1500,
        firstDelayMs: 450,  // espera antes de su primer ataque tras aparecer
        reach: 34,
        width: 30,
        damage: 12,
        knockback: 150,     // px/s que empuja al jugador si acierta
        hitstop: 60,        // ms de congelación al aciertar
        knockbackScale: 1,  // cuánto le afecta el retroceso recibido
        visionRange: 190,   // px: distancia a la que ve al jugador (además hace falta línea de visión)
        hearRange: 36,      // px: lo oye aunque no lo vea (a quemarropa)
        reactionMs: 130,    // ms de reacción antes de responder a lo que ve
        searchMs: 2400,     // ms buscando alrededor de la última posición vista antes de volver a su zona
        body: '#5a2e48',
        body2: '#7c3f60',
        horn: '#2a1424',
        eye: '#ffe36e',
        mark: '#d1344a',
        palette: ['#ffb454', '#ff5a3e', '#8e2a5a', '#3a1c3a']
      },
      // Demonio bruto: lento, resistente, golpe amplio y más daño.
      brute: {
        id: 'brute',
        name: 'Demonio bruto',
        maxHp: 90,
        halfW: 10,
        halfH: 12,
        speed: 32,
        attackTrigger: 40,
        telegraphMs: 850,
        activeMs: 110,
        recoveryMs: 900,
        cooldownMs: 1900,
        firstDelayMs: 700,
        reach: 46,
        width: 44,
        damage: 18,
        knockback: 220,
        hitstop: 80,
        knockbackScale: 0.45,
        visionRange: 170,
        hearRange: 32,
        reactionMs: 240,    // el bruto tarda más en reaccionar
        searchMs: 2600,
        body: '#4a3a6e',
        body2: '#6b57a0',
        horn: '#221a35',
        eye: '#ff7a4a',
        mark: '#ff8a3c',
        palette: ['#ffd27a', '#ff7a3c', '#6b57a0', '#2a2040']
      },
      // Demonio hostigador: frágil, se queda a media distancia y hostiga con dardos rápidos.
      // Aviso corto (380 ms) y disparo en línea cardinal; el dardo se puede esquivar, bloquear
      // o parar con parry (que lo aturde). Si el jugador se acerca, retrocede; acorralado, sigue
      // disparando. No lee las entradas del jugador: solo mira dónde está.
      harrier: {
        id: 'harrier',
        name: 'Demonio hostigador',
        maxHp: 36,
        halfW: 6,
        halfH: 8,
        speed: 44,             // px/s al acercarse si el jugador está lejos
        retreatSpeed: 52,      // px/s al retroceder si el jugador se acerca
        keepMin: 92,           // si el jugador está más cerca que esto, retrocede
        attackTrigger: 150,    // distancia máxima a la que dispara
        telegraphMs: 380,      // aviso antes de disparar (entre 250 y 900 ms)
        activeMs: 70,
        recoveryMs: 320,
        cooldownMs: 950,       // ritmo rápido: un dardo cada ~1,7 s
        firstDelayMs: 600,
        reach: 190,            // alcance del dardo (y fondo de la línea de tiro)
        width: 24,
        damage: 9,
        knockback: 90,
        hitstop: 40,
        knockbackScale: 1.1,   // más liviano: el retroceso lo mueve más
        ranged: true,
        shotSpeed: 210,        // px/s del dardo
        shotRange: 190,        // px que recorre antes de apagarse
        shotRadius: 4,         // medio lado del dardo para el choque
        visionRange: 205,
        hearRange: 36,
        reactionMs: 180,
        searchMs: 2400,
        body: '#27485c',
        body2: '#3c6c86',
        horn: '#12222c',
        eye: '#8ff0ff',
        mark: '#3fb8ff',
        palette: ['#bff6ff', '#4ac8ff', '#3c6c86', '#14222c']
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
