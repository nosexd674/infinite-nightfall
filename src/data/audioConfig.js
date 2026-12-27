/* Audio original (día 24): recetas de efectos y patrones de música sintetizados por código con
   Web Audio (osciladores + ruido filtrado). No hay archivos de audio, ni red, ni material de
   terceros: todo se genera en el navegador. Ver docs/DECISIONES.md (D-105 en adelante).
   - `defaults`: volumen inicial de música y efectos (0..1) y silencio.
   - `sfx`: cada efecto es una lista de capas. Capa de tono: { wave, f0, f1, dur, gain, delay? }.
     Capa de ruido: { noise: true, f0, f1, dur, gain, delay?, q? } (filtro paso banda opcional).
   - `music`: cada pista tiene `stepDur` (segundos por paso), `steps` (pasos por bucle) y `tracks`.
     Cada pista de instrumento: { wave, gain, gate, notes: [midi o 0=descanso] }. MIDI 69 = La 440. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var SFX = {
    // Ataque ligero: filo rápido y agudo.
    attackLight: [
      { wave: 'triangle', f0: 660, f1: 260, dur: 0.07, gain: 0.22 },
      { noise: true, f0: 3200, f1: 1200, dur: 0.04, gain: 0.10, q: 0.9 }
    ],
    // Ataque pesado: hoja grave con cuerpo de ruido.
    attackHeavy: [
      { wave: 'sawtooth', f0: 200, f1: 70, dur: 0.17, gain: 0.26 },
      { noise: true, f0: 1100, f1: 260, dur: 0.13, gain: 0.16, q: 0.7 }
    ],
    // Habilidad: barrido ascendente con brillo.
    skill: [
      { wave: 'sawtooth', f0: 300, f1: 900, dur: 0.16, gain: 0.18, delay: 0.02 },
      { wave: 'sine', f0: 900, f1: 1500, dur: 0.12, gain: 0.12, delay: 0.08 }
    ],
    // Impacto normal: golpe seco.
    hit: [
      { noise: true, f0: 1400, f1: 400, dur: 0.06, gain: 0.26, q: 0.8 },
      { wave: 'square', f0: 320, f1: 150, dur: 0.05, gain: 0.12 }
    ],
    // Impacto pesado: más grave y con cola.
    hitHeavy: [
      { noise: true, f0: 700, f1: 180, dur: 0.11, gain: 0.32, q: 0.6 },
      { wave: 'triangle', f0: 180, f1: 60, dur: 0.12, gain: 0.22 }
    ],
    // Parry: campanada metálica de dos tonos.
    parry: [
      { wave: 'sine', f0: 1320, f1: 1760, dur: 0.16, gain: 0.24 },
      { wave: 'triangle', f0: 880, f1: 1320, dur: 0.20, gain: 0.16, delay: 0.02 },
      { noise: true, f0: 4200, f1: 2200, dur: 0.05, gain: 0.14, q: 1.2 }
    ],
    // Esquiva: soplo corto que baja.
    dodge: [
      { noise: true, f0: 1800, f1: 500, dur: 0.12, gain: 0.16, q: 0.5 },
      { wave: 'sine', f0: 520, f1: 240, dur: 0.09, gain: 0.10 }
    ],
    // Guardia: golpe bajo y apagado al bloquear.
    guard: [
      { wave: 'square', f0: 150, f1: 90, dur: 0.07, gain: 0.14 },
      { noise: true, f0: 600, f1: 300, dur: 0.05, gain: 0.14, q: 0.7 }
    ],
    // Daño al jugador: caída áspera.
    hurt: [
      { wave: 'sawtooth', f0: 380, f1: 110, dur: 0.18, gain: 0.24 },
      { noise: true, f0: 900, f1: 200, dur: 0.12, gain: 0.18, q: 0.6 }
    ],
    // Muerte de enemigo: desvanecido con caída final.
    enemyDeath: [
      { noise: true, f0: 1000, f1: 160, dur: 0.22, gain: 0.22, q: 0.5 },
      { wave: 'triangle', f0: 420, f1: 80, dur: 0.24, gain: 0.18, delay: 0.03 }
    ],
    // Aviso de ataque enemigo: doble pitido de alerta.
    telegraph: [
      { wave: 'square', f0: 980, f1: 980, dur: 0.05, gain: 0.10 },
      { wave: 'square', f0: 980, f1: 980, dur: 0.05, gain: 0.10, delay: 0.09 }
    ],
    // Nivel / mejora (carta): arpegio de tres notas.
    level: [
      { wave: 'triangle', f0: 523.25, f1: 523.25, dur: 0.10, gain: 0.18 },
      { wave: 'triangle', f0: 659.25, f1: 659.25, dur: 0.10, gain: 0.18, delay: 0.09 },
      { wave: 'triangle', f0: 783.99, f1: 783.99, dur: 0.16, gain: 0.20, delay: 0.18 }
    ],
    // Jefe (aparición o cambio de fase): golpe grave con resonancia.
    boss: [
      { wave: 'sawtooth', f0: 110, f1: 55, dur: 0.42, gain: 0.28 },
      { wave: 'square', f0: 220, f1: 82.5, dur: 0.30, gain: 0.12, delay: 0.05 },
      { noise: true, f0: 320, f1: 110, dur: 0.36, gain: 0.16, q: 0.4 }
    ],
    // Selección de menú: campanita breve.
    select: [
      { wave: 'sine', f0: 740, f1: 990, dur: 0.06, gain: 0.16 }
    ],
    // Oleada superada / aviso de oleada: tercer intervalo ascendente.
    wave: [
      { wave: 'triangle', f0: 440, f1: 440, dur: 0.09, gain: 0.14 },
      { wave: 'triangle', f0: 587.33, f1: 587.33, dur: 0.14, gain: 0.16, delay: 0.08 }
    ]
  };

  // Música original: dos bucles cortos (pentatónica menor de Re). El sintetizador programa las
  // notas del bucle y vuelve a empezar; sin archivos ni red.
  var MUSIC = {
    // Menú: sereno, 16 pasos de 0,30 s = 4,8 s por bucle.
    menu: {
      name: 'Noche de la Mariposa',
      stepDur: 0.30,
      steps: 16,
      tracks: [
        { wave: 'triangle', gain: 0.10, gate: 0.85, notes: [62, 0, 65, 69, 0, 67, 65, 0, 62, 0, 64, 67, 0, 65, 62, 0] },
        { wave: 'sine', gain: 0.14, gate: 0.9, notes: [38, 0, 0, 0, 0, 0, 0, 0, 36, 0, 0, 0, 0, 0, 0, 0] },
        { wave: 'sine', gain: 0.06, gate: 0.8, notes: [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 53, 0, 0, 0] }
      ]
    },
    // Partida: pulso rápido, 16 pasos de 0,15 s = 2,4 s por bucle.
    run: {
      name: 'Filo en la Niebla',
      stepDur: 0.15,
      steps: 16,
      tracks: [
        { wave: 'square', gain: 0.07, gate: 0.7, notes: [74, 0, 76, 74, 72, 0, 69, 0, 74, 0, 77, 76, 74, 72, 69, 0] },
        { wave: 'triangle', gain: 0.12, gate: 0.9, notes: [38, 38, 0, 38, 41, 0, 38, 0, 43, 43, 0, 43, 45, 0, 41, 0] },
        { wave: 'sine', gain: 0.10, gate: 0.9, notes: [50, 0, 50, 0, 53, 0, 50, 0, 55, 0, 55, 0, 57, 0, 53, 0] }
      ]
    }
  };

  var AUDIO_CONFIG = {
    version: 1,
    // Ganancia general del máster (la mezcla final = máster × bus × voz).
    masterGain: 0.8,
    // Ganancia de cada bus (música y efectos).
    busGain: 0.9,
    // Rango del volumen por bus.
    minGain: 0.0001,
    maxVol: 1,
    defaults: { music: 0.6, sfx: 0.8, muted: false },
    // Nombres visibles (para pruebas y depuración).
    sfxNames: Object.keys(SFX),
    musicIds: Object.keys(MUSIC),
    sfx: SFX,
    music: MUSIC,
    // Convierte una nota MIDI en frecuencia (La 4 = 69 = 440 Hz).
    midiToFreq: function (m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    }
  };

  DS.AUDIO_CONFIG = AUDIO_CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
