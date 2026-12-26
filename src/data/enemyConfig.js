/* Datos de enemigos (días 7 y 10; día 19: emboscador, controlador, apoyo y variantes élite).
   Todos los tiempos van en milisegundos; distancias y velocidades en píxeles de mundo.
   Día 19: seis arquetipos con roles distintos (acechador, bruto y hostigador de los días 7-10
   + emboscador, controlador y apoyo) y variantes élite declaradas en `elites`. */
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
      },
      // --- Día 19: tres arquetipos nuevos -------------------------------------------------
      // Demonio emboscador: rápido y frágil, acecha. Mientras no ve al jugador corre hacia la
      // última posición conocida a `sprintMul` × su velocidad; cuando lo descubre reacciona muy
      // rápido (90 ms) y avisa en 450 ms (entre 250 y 900). Cuerpo a cuerpo, ocupa plaza.
      ambusher: {
        id: 'ambusher',
        name: 'Demonio emboscador',
        shape: 'ambusher',
        maxHp: 40,
        halfW: 6,
        halfH: 8,
        speed: 60,             // px/s al perseguir
        sprintMul: 1.45,       // × al acechar (ir a la última posición conocida sin ver al jugador)
        attackTrigger: 30,
        telegraphMs: 450,
        activeMs: 70,
        recoveryMs: 520,
        cooldownMs: 1200,
        firstDelayMs: 350,
        reach: 30,
        width: 26,
        damage: 9,
        knockback: 120,
        hitstop: 45,
        knockbackScale: 1.15,
        visionRange: 150,      // vista corta: se acerca mucho antes de descubrirte
        hearRange: 34,
        reactionMs: 90,        // reacciona muy rápido al descubrirte (sorpresa)
        searchMs: 2200,
        body: '#2f3d2b',
        body2: '#41573a',
        horn: '#141c12',
        eye: '#c8ff6e',
        mark: '#9be36a',
        palette: ['#d8ff9a', '#8fd85a', '#41573a', '#16200f']
      },
      // Demonio controlador: a media distancia, lanza una onda ralentizante (violeta) lenta y
      // legible. El impacto aplicar `slow` (movimiento ×0,7 durante 2200 ms) con daño bajo
      // (5). Contrajuuego: la esquiva (i-frames) la anula, la guardia la bloquea (sin efecto) y
      // el parry la rechaza y aturde al controlador. Nunca toca esquiva, guardia ni parry.
      controller: {
        id: 'controller',
        name: 'Demonio controlador',
        shape: 'controller',
        maxHp: 44,
        halfW: 7,
        halfH: 9,
        speed: 40,
        retreatSpeed: 46,
        keepMin: 100,
        attackTrigger: 160,
        telegraphMs: 700,
        activeMs: 70,
        recoveryMs: 420,
        cooldownMs: 1600,
        firstDelayMs: 700,
        reach: 170,
        width: 24,
        damage: 5,
        knockback: 40,
        hitstop: 30,
        knockbackScale: 1.1,
        ranged: true,
        shotSpeed: 170,
        shotRange: 170,
        shotRadius: 5,
        lineColor: 'rgba(176, 108, 255, 0.28)',
        chargeColor: '#d9a0ff',
        effect: { type: 'slow', moveMul: 0.7, ms: 2200 },
        visionRange: 200,
        hearRange: 34,
        reactionMs: 200,
        searchMs: 2400,
        body: '#4a2a5e',
        body2: '#6d3f8a',
        horn: '#1d0f29',
        eye: '#d9a0ff',
        mark: '#b06cff',
        palette: ['#e6c1ff', '#b06cff', '#6d3f8a', '#24102f']
      },
      // Demonio de apoyo: no ataca al jugador; se queda a distancia y canaliza una cura sobre el
      // aliado más herido que tenga a `supportRange` (aviso de 700 ms con haz visible y «+»;
      // al terminar, cura `healAmount`). Respeta el turno del coordinador (solo canaliza cuando
      // se le concede y hay un aliado herido; si no, espera y se posiciona). No cura al jefe ni
      // a otros demonios de apoyo, y no lee las entradas del jugador.
      support: {
        id: 'support',
        name: 'Demonio de apoyo',
        shape: 'support',
        maxHp: 38,
        halfW: 6,
        halfH: 8,
        speed: 42,
        retreatSpeed: 50,
        keepMin: 100,
        attackTrigger: 150,
        telegraphMs: 700,
        activeMs: 60,
        recoveryMs: 360,
        cooldownMs: 2400,
        firstDelayMs: 800,
        reach: 170,
        width: 24,
        damage: 0,             // no hace daño al jugador
        knockback: 0,
        hitstop: 0,
        knockbackScale: 1.1,
        ranged: true,
        support: true,
        supportRange: 170,
        healAmount: 14,        // vida que cura al terminar el aviso (escala con el nivel y la élite)
        visionRange: 195,
        hearRange: 34,
        reactionMs: 200,
        searchMs: 2400,
        body: '#33505a',
        body2: '#4f7a86',
        horn: '#15252b',
        eye: '#b8ffd9',
        mark: '#7df0aa',
        palette: ['#d8fff0', '#7df0aa', '#4f7a86', '#173038']
      }
    },

    // Variantes élite (día 19): se marcan en los datos de la oleada (`wave.elites`, índices de
    // `wave.enemies`) y las aplica DS.LevelScaling/Enemy. Una élite tiene más vida, daño y XP
    // (y cura más si es de apoyo), se dibuja con aura dorada y se anuncia en el objetivo con el
    // sufijo «· ÉLITE». No cambia el número de demonios (tope 16) ni la coordinación: es el
    // mismo arquetipo con un multiplicador. Cada 5 oleadas desde la 5 (GDD): oleadas 5, 15,
    // 25...; las oleadas de jefe no llevan élites. El índice 0 nunca es élite (la primera
    // aparición de una oleada es siempre normal). A partir de `lateFromWave` puede haber
    // `perWaveLate`. El multiplicador no toca avisos, alcance ni tiempos.
    elites: {
      enabled: true,
      fromWave: 5,
      everyWaves: 5,
      perWave: 1,
      perWaveLate: 2,
      lateFromWave: 25,
      hpMul: 1.4,
      damageMul: 1.15,
      speedMul: 1,
      xpMul: 2,
      nameSuffix: ' · ÉLITE',
      aura: '#ffd75a'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
