

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.TOUCH_CONFIG = {
    opacity: 0.8,   
    scale: 1,       
    sizes: { small: 0.85, normal: 1, large: 1.2 }, 
    sizeLabels: { small: 'Pequeño', normal: 'Normal', large: 'Grande' },
    forceShow: false, 
    zone: {
      widthRatio: 0.46,  
      heightRatio: 0.72  
    },
    joystick: {
      radius: 32,      
      knobRadius: 13,  
      deadzone: 6,     
      restX: 62,       
      restY: 168
    },
    buttons: [
      { action: 'pause', label: 'II', aria: 'Pausa', x: 204, y: 186, size: 44, minSize: 44 },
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
