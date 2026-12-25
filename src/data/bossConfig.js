/* Datos del primer jefe (día 15): «Demonio de la mano».
   Todos los tiempos van en milisegundos; distancias y velocidades en píxeles de mundo.
   La vida, el daño, la velocidad y la XP base se escalan por el nivel de la partida con
   DS.LevelScaling (las mismas curvas que los demonios); alcances y avisos NO se escalan para
   que el jefe siga siendo legible. Nada de leer entradas: los patrones solo usan posiciones,
   estados y tiempos. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.BOSS_CONFIG = {
    // Jefe de la oleada-hito 10 (y de cada oleada múltiplo de 10: 10, 20, 30... ver
    // SESSION_CONFIG.waveDirector.bossEvery). El director marca la oleada con `boss: 'mano'`.
    id: 'mano',
    name: 'Demonio de la mano',
    maxHp: 300,          // vida base en el nivel 1 (se multiplica por la curva de vida)
    halfW: 18,           // media anchura de la caja de golpeo (36 x 40 px)
    halfH: 20,
    speed: 26,           // px/s al perseguir (lento: el jugador puede leer y rodearlo)
    xp: 140,             // XP base (se multiplica por la curva de XP; nivel 10 -> 227)
    attackRange: 64,     // distancia (centro a centro) a la que inicia un aviso
    firstDelayMs: 900,   // espera tras aparecer (fin de la marca) antes del primer aviso
    transitionMs: 800,   // pausa sin atacar al cambiar de fase (transición justa)
    stunCapMs: 1600,     // tope de aturdimiento por parry (el parry da 900 ms base)
    stunRecoverMs: 450,  // enfriamiento mínimo al salir de un aturdimiento
    deathMs: 600,        // animación de muerte antes de desaparecer
    knockbackScale: 0,   // no lo empuja el retroceso del jugador (es un jefe)
    hitFlashMs: 110,
    // Ataques base (fase 1). Cada fase puede sobrescribir alcance, anchura y aviso.
    attacks: {
      // Barrido amplio: se esquiva (i-frames o salir del arco) o se bloquea; el parry lo rechaza.
      sweep: {
        id: 'manoSweep',
        name: 'Barrido',
        damage: 22,
        activeMs: 120,
        recoveryMs: 780,
        knockback: 240,
        hitstop: 90,
        unblockable: false
      },
      // Agarre telegrafiado: NO se puede bloquear (daño completo aunque mantengas guardia);
      // se esquiva con i-frames o saliendo del carril y el parry lo rechaza (aturde al jefe).
      grab: {
        id: 'manoGrab',
        name: 'Agarre',
        damage: 30,
        activeMs: 100,
        recoveryMs: 920,
        knockback: 160,
        hitstop: 110,
        unblockable: true
      }
    },
    // Dos fases: al bajar del 50 % de vida entra la fase 2 (patrón más rápido y amplio, y
    // acechadores menores). El cambio de fase cancela cualquier aviso o golpe en curso.
    phases: {
      secondAtHpPct: 0.5,
      data: {
        1: {
          cooldownMs: 1250,
          sequence: ['sweep', 'grab', 'sweep'],
          sweep: { reach: 90, width: 92, telegraphMs: 760 },
          grab: { reach: 72, width: 24, telegraphMs: 820 }
        },
        2: {
          cooldownMs: 950,
          sequence: ['sweep', 'grab', 'sweep', 'grab'],
          sweep: { reach: 104, width: 118, telegraphMs: 640 },
          grab: { reach: 82, width: 26, telegraphMs: 700 }
        }
      }
    },
    // Adds menores (solo en la fase 2): acechadores, con tope de vivos y de totales, que
    // respetan el turno de ataque del coordinador (mientras el jefe avisa o golpea, esperan).
    adds: {
      type: 'stalker',
      fromPhase: 2,
      firstDelayMs: 1800,
      everyMs: 9000,
      maxAlive: 2,
      maxTotal: 4
    },
    // Colores provisionales (sin arte definitivo): fase 1 violácea; fase 2 roja y con ojo vivo.
    colors: {
      body: '#3b1b3f',
      body2: '#6d2f5e',
      horn: '#1a0c1e',
      eye: '#ffd75a',
      mark: '#d1344a',
      phase2Body: '#5a1622',
      phase2Body2: '#a83232',
      phase2Horn: '#2a0a10',
      phase2Eye: '#ff5a3c',
      sweep: '#ff5a6e',
      sweepFill: 'rgba(255, 90, 110, 0.20)',
      grab: '#ffb454',
      grabFill: 'rgba(255, 180, 84, 0.22)',
      palette: ['#ffd27a', '#ff5a3e', '#8e2a5a', '#2a1020']
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
