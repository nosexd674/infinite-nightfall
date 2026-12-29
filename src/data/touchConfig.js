/* Ajustes de los controles táctiles (tamaño, opacidad, posición y zona de agarre).
   Se pueden cambiar aquí sin tocar código. Día 33: la opción «Tamaño táctil» del menú elige
   uno de los tamaños de `sizes` y se guarda en el guardado local (campo ux.touchSize). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  // Coordenadas en píxeles lógicos de la vista (384x216).
  DS.TOUCH_CONFIG = {
    opacity: 0.8,   // 0..1: opacidad de fondos de botones y joystick
    scale: 1,       // 0.75..1.25: tamaño base de los botones (lo multiplica el tamaño elegido)
    sizes: { small: 0.85, normal: 1, large: 1.2 }, // tamaños táctiles del menú (0.75..1.25)
    sizeLabels: { small: 'Pequeño', normal: 'Normal', large: 'Grande' },
    forceShow: false, // true = mostrar también en pantallas sin táctil (pruebas)
    zone: {
      widthRatio: 0.46,  // el joystick solo se agarra en la franja izquierda
      heightRatio: 0.72  // y en la parte inferior, lejos del centro donde está el personaje
    },
    joystick: {
      radius: 32,      // radio de la base
      knobRadius: 13,  // radio del pomo
      deadzone: 6,     // radio muerto: por debajo no hay movimiento
      restX: 62,       // centro de la base en reposo
      restY: 168
    },
    buttons: [
      { action: 'attackLight', label: 'A', aria: 'Ataque ligero', x: 348, y: 178, size: 40 },
      { action: 'attackHeavy', label: 'PES', aria: 'Ataque pesado', x: 304, y: 193, size: 36 },
      { action: 'guard', label: 'GRD', aria: 'Guardia y parry', x: 306, y: 150, size: 34 },
      { action: 'skill1', label: 'H1', aria: 'Habilidad 1', x: 262, y: 189, size: 32 },
      { action: 'skill2', label: 'H2', aria: 'Habilidad 2', x: 264, y: 148, size: 32 },
      { action: 'dodge', label: 'ESQ', aria: 'Esquiva', x: 350, y: 134, size: 34 },
      { action: 'ultimate', label: 'ULT', aria: 'Ultimate', x: 312, y: 104, size: 32 }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
