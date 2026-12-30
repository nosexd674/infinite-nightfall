/* Datos de los jefes: «Demonio de la mano» (día 15), «Demonio de las patas» y «Demonio de la
   tormenta» (día 20).
   Todos los tiempos van en milisegundos; distancias y velocidades en píxeles de mundo.
   La vida, el daño, la velocidad y la XP base se escalan por el nivel de la partida con
   DS.LevelScaling (las mismas curvas que los demonios); alcances y avisos NO se escalan para
   que el jefe siga siendo legible. Nada de leer entradas: los patrones solo usan posiciones,
   estados y tiempos.

   Estructura: el objeto raíz ES el jefe «mano» (id, name, attacks, phases, adds, colors) y
   además lleva un jefe por id en sus propiedades `patas` y `tormenta` (DS.Boss los busca con
   `configFor(id)`). Cada ataque puede declarar `kind`:
     - (sin kind) / 'rect': rectángulo cardinal delante del jefe (barrido, agarre, onda).
     - 'cross': dos rectángulos perpendiculares (la pinza de las patas): se esquiva en diagonal.
     - 'line': carril largo + embestida del jefe a lo largo de él (no bloqueable).
     - 'orb': orbes a distancia desde el jefe (el abanico y la velocidad salen de la fase).
     - 'nova': cuadrado centrado en el jefe (onda de choque alrededor).
   `hudWarning` es el texto del HUD durante el aviso (si falta: el nombre en mayúsculas; el
   agarre de la mano conserva su texto de siempre). */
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
    },

    // --- Día 20 · Jefe 2: «Demonio de las patas» (oleada 20 y luego cada 3 jefes) -----------
    // Arácnido rápido y de cuerpo a cuerpo: pinza en cruz (se esquiva en diagonal, se bloquea
    // o se para con parry) y embestida por un carril (no bloqueable: se esquiva con la esquiva
    // o saliendo del carril; el parry la rechaza y lo aturde). En la fase 2 pide emboscadores.
    patas: {
      id: 'patas',
      name: 'Demonio de las patas',
      shape: 'patas',
      maxHp: 320, // día 36: 340 -> 320 (-5,9 %); con el escalado nuevo, nivel 20: 969 -> 877 PV
      halfW: 22,
      halfH: 18,
      speed: 38,
      xp: 170,
      attackRange: 74,
      firstDelayMs: 750,
      transitionMs: 700,
      stunCapMs: 1500,
      stunRecoverMs: 420,
      deathMs: 600,
      knockbackScale: 0,
      hitFlashMs: 110,
      attacks: {
        pinza: {
          id: 'patasPinza',
          name: 'Pinza cruzada',
          kind: 'cross',
          damage: 20,
          activeMs: 110,
          recoveryMs: 780,
          knockback: 240,
          hitstop: 90,
          unblockable: false,
          colors: { line: '#5ff2d0', fill: 'rgba(95, 242, 208, 0.20)' }
        },
        embestida: {
          id: 'patasEmbestida',
          name: 'Embestida',
          kind: 'line',
          damage: 28,
          activeMs: 260,
          recoveryMs: 860,
          knockback: 220,
          hitstop: 110,
          unblockable: true,
          dashSpeed: 470,
          hudWarning: '¡EMBESTIDA! ESQUIVA O PARRY',
          colors: { line: '#ff8a3c', fill: 'rgba(255, 138, 60, 0.22)' }
        }
      },
      phases: {
        secondAtHpPct: 0.5,
        data: {
          1: {
            cooldownMs: 1150,
            sequence: ['pinza', 'embestida'],
            pinza: { reach: 84, width: 20, telegraphMs: 760 },
            embestida: { reach: 130, width: 26, telegraphMs: 820, dashSpeed: 470 }
          },
          2: {
            cooldownMs: 880,
            sequence: ['pinza', 'embestida', 'pinza'],
            pinza: { reach: 96, width: 22, telegraphMs: 600 },
            embestida: { reach: 180, width: 30, telegraphMs: 640, dashSpeed: 560 }
          }
        }
      },
      adds: {
        type: 'ambusher',
        fromPhase: 2,
        firstDelayMs: 2200,
        everyMs: 9500,
        maxAlive: 2,
        maxTotal: 3
      },
      colors: {
        body: '#1e3a36',
        body2: '#2f6d63',
        horn: '#0c1a18',
        eye: '#9be36a',
        mark: '#4fd1c5',
        phase2Body: '#3a1a20',
        phase2Body2: '#7a2f42',
        phase2Horn: '#20090f',
        phase2Eye: '#ff8a3c',
        sweep: '#5ff2d0',
        sweepFill: 'rgba(95, 242, 208, 0.20)',
        grab: '#ff8a3c',
        grabFill: 'rgba(255, 138, 60, 0.22)',
        palette: ['#5ff2d0', '#ff8a3c', '#2f6d63', '#0c1a18']
      }
    },

    // --- Día 20 · Jefe 3: «Demonio de la tormenta» (oleada 30 y luego cada 3 jefes) ---------
    // Espíritu a distancia: lanza orbes apuntados (se esquivan saliendo del carril, se bloquean
    // o se paran con parry, que lo aturde) y, si te acercas, una onda de choque a su alrededor
    // (bloqueable; se esquiva con la esquiva o saliendo del radio). En la fase 2 dispara un
    // abanico de tres orbes y la onda es mayor; no pide adds.
    tormenta: {
      id: 'tormenta',
      name: 'Demonio de la tormenta',
      shape: 'tormenta',
      maxHp: 250,
      halfW: 16,
      halfH: 20,
      speed: 24,
      xp: 175,
      attackRange: 220,
      firstDelayMs: 800,
      transitionMs: 750,
      stunCapMs: 1600,
      stunRecoverMs: 450,
      deathMs: 600,
      knockbackScale: 0,
      hitFlashMs: 110,
      attacks: {
        orbe: {
          id: 'tormentaOrbe',
          name: 'Orbe de tormenta',
          kind: 'orb',
          damage: 16,
          activeMs: 80,
          recoveryMs: 700,
          knockback: 140,
          hitstop: 80,
          unblockable: false,
          shotSpeed: 190,
          shotRange: 320,
          shotRadius: 4,
          orbs: 1,
          spreadDeg: 22,
          colors: { line: '#8fd3ff', fill: 'rgba(143, 211, 255, 0.22)' }
        },
        onda: {
          id: 'tormentaOnda',
          name: 'Onda de choque',
          kind: 'nova',
          damage: 20,
          activeMs: 110,
          recoveryMs: 800,
          knockback: 300,
          hitstop: 90,
          unblockable: false,
          colors: { line: '#c39bff', fill: 'rgba(195, 155, 255, 0.22)' }
        }
      },
      phases: {
        secondAtHpPct: 0.5,
        data: {
          1: {
            cooldownMs: 1250,
            sequence: ['orbe', 'onda'],
            orbe: { telegraphMs: 640, orbs: 1, shotSpeed: 180 },
            onda: { reach: 56, width: 112, telegraphMs: 760 }
          },
          2: {
            cooldownMs: 900,
            sequence: ['orbe', 'orbe', 'onda'],
            orbe: { telegraphMs: 520, orbs: 3, spreadDeg: 20, shotSpeed: 210 },
            onda: { reach: 68, width: 136, telegraphMs: 600 }
          }
        }
      },
      colors: {
        body: '#2a1b4d',
        body2: '#4f37a8',
        horn: '#140c28',
        eye: '#8fd3ff',
        mark: '#7c5cff',
        phase2Body: '#4d1b3a',
        phase2Body2: '#a8327a',
        phase2Horn: '#281028',
        phase2Eye: '#ff7ad9',
        sweep: '#8fd3ff',
        sweepFill: 'rgba(143, 211, 255, 0.22)',
        grab: '#c39bff',
        grabFill: 'rgba(195, 155, 255, 0.22)',
        palette: ['#8fd3ff', '#c39bff', '#4f37a8', '#140c28']
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
