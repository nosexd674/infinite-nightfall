/* Datos de enemigos (día 7): primer enemigo real y su variante más dura.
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
      stunSpinMs: 110      // velocidad del giro de las estrellas de aturdimiento
    },

    // Tipos de enemigo. La dificultad sube de 'stalker' a 'brute'.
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
        body: '#4a3a6e',
        body2: '#6b57a0',
        horn: '#221a35',
        eye: '#ff7a4a',
        mark: '#ff8a3c',
        palette: ['#ffd27a', '#ff7a3c', '#6b57a0', '#2a2040']
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
