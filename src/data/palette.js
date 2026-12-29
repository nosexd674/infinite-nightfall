/* Paleta unificada del juego (día 23): nombres, valores y qué usa cada color.
   Arte original y procedural: no hay imágenes ni recursos externos. Toda la paleta vive aquí;
   `DS.Palette.hex(nombre)` devuelve el valor y `DS.Palette.list()` la lista para pruebas y docs
   (`docs/PALETA.md`). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.PALETTE = {
    name: 'Noche de la Mariposa',
    colors: {
      // --- Escenario (suelo, muros, noche) ---
      'ink': { hex: '#0b0a12', use: 'contorno oscuro, texto con sombra, fondo de barras' },
      'night': { hex: '#07060c', use: 'fondo exterior de la arena' },
      'floorA': { hex: '#1b1828', use: 'baldosa clara del suelo' },
      'floorB': { hex: '#181523', use: 'baldosa oscura del suelo' },
      'guide': { hex: '#221e33', use: 'líneas de guía del centro de la arena' },
      'wall': { hex: '#3a2f52', use: 'muros del borde de la arena' },
      'wallEdge': { hex: '#57457a', use: 'borde iluminado de los muros' },
      'shadow': { hex: 'rgba(0, 0, 0, 0.35)', use: 'sombra bajo el jugador, enemigos y maniquí' },
      'shadowSoft': { hex: 'rgba(0, 0, 0, 0.28)', use: 'sombra de pilares y obstáculos' },

      // --- Jugador: tonos compartidos ---
      'skin': { hex: '#f0c8a0', use: 'piel de Tanjiro y Zenitsu' },
      'skinShade': { hex: '#d9a87e', use: 'sombra de la piel (cuello, manos)' },
      'eye': { hex: '#1b1420', use: 'ojos de Tanjiro y Zenitsu' },
      'blade': { hex: '#d8e6f2', use: 'filo de la katana (jugador)' },
      'bladeEdge': { hex: '#ffffff', use: 'brillo del filo al atacar' },
      'hilt': { hex: '#1e2a3a', use: 'empuñadura de la katana' },
      'hiltGold': { hex: '#ffd75a', use: 'tsuba (guarda) dorada de la katana' },

      // --- Tanjiro: haori verde a cuadros, pelo castaño rojizo ---
      'tanjiro.haori': { hex: '#2f7a5f', use: 'haori verde de Tanjiro (base)' },
      'tanjiro.haoriLight': { hex: '#3d9a78', use: 'cuadros claros del haori de Tanjiro' },
      'tanjiro.hair': { hex: '#3a1c1c', use: 'pelo castaño rojizo de Tanjiro' },
      'tanjiro.belt': { hex: '#1c2a3a', use: 'cinturón oscuro de Tanjiro' },
      'tanjiro.scar': { hex: '#c85a3c', use: 'marca de la frente de Tanjiro' },
      'tanjiro.earring': { hex: '#f3ead9', use: 'pendiente hanafuda de Tanjiro' },

      // --- Zenitsu: haori amarillo con triángulos, pelo amarillo ---
      'zenitsu.haori': { hex: '#e8a33d', use: 'haori amarillo anaranjado de Zenitsu' },
      'zenitsu.triangle': { hex: '#f7e6c4', use: 'triángulos crema del haori de Zenitsu' },
      'zenitsu.hair': { hex: '#f2c14e', use: 'pelo amarillo de Zenitsu' },
      'zenitsu.hairShade': { hex: '#c97a2b', use: 'puntas y sombra del pelo de Zenitsu' },
      'zenitsu.belt': { hex: '#8e5a1f', use: 'cinturón de Zenitsu' },

      // --- Inosuke: torso desnudo, pantalón de piel, máscara de jabalí ---
      'inosuke.skin': { hex: '#e8b58c', use: 'torso y brazos de Inosuke' },
      'inosuke.pants': { hex: '#2e3350', use: 'pantalón de piel de Inosuke' },
      'inosuke.pantsHi': { hex: '#4a5178', use: 'brillo del pantalón de Inosuke' },
      'inosuke.mask': { hex: '#8d9bbd', use: 'máscara de jabalí de Inosuke' },
      'inosuke.maskShade': { hex: '#6c79a0', use: 'sombra y orejas de la máscara de Inosuke' },
      'inosuke.snout': { hex: '#e8b0a0', use: 'hocico de la máscara de Inosuke' },
      'inosuke.blade': { hex: '#aab4c8', use: 'las dos espadas de Inosuke' },

      // --- Enemigos principales ---
      'enemy.stalker.body': { hex: '#5a2e48', use: 'cuerpo del acechador' },
      'enemy.stalker.body2': { hex: '#7c3f60', use: 'hombros y lomo del acechador' },
      'enemy.stalker.horn': { hex: '#2a1424', use: 'cuernos y garras del acechador' },
      'enemy.stalker.eye': { hex: '#ffe36e', use: 'ojos y carga del aviso del acechador' },
      'enemy.stalker.mark': { hex: '#d1344a', use: 'marca de aparición y aviso del acechador' },
      'enemy.brute.body': { hex: '#4a3a6e', use: 'cuerpo del bruto' },
      'enemy.brute.body2': { hex: '#6b57a0', use: 'hombros y placas del bruto' },
      'enemy.brute.horn': { hex: '#221a35', use: 'cuernos y puños del bruto' },
      'enemy.brute.eye': { hex: '#ff7a4a', use: 'ojos y aviso del bruto' },
      'enemy.brute.mark': { hex: '#ff8a3c', use: 'marca de aparición del bruto' },
      'enemy.harrier.body': { hex: '#27485c', use: 'cuerpo del hostigador' },
      'enemy.harrier.body2': { hex: '#3c6c86', use: 'hombros y brazo del hostigador' },
      'enemy.harrier.horn': { hex: '#12222c', use: 'cuernos y garras del hostigador' },
      'enemy.harrier.eye': { hex: '#8ff0ff', use: 'ojo, punto de mira y dardo del hostigador' },
      'enemy.harrier.mark': { hex: '#3fb8ff', use: 'marca de aparición y línea de tiro del hostigador' },

      // --- Enemigos nuevos del día 19 con sprite del día 31 ---
      'enemy.ambusher.body': { hex: '#2f3d2b', use: 'capa y cuerpo del emboscador' },
      'enemy.ambusher.body2': { hex: '#41573a', use: 'capucha y hombros del emboscador' },
      'enemy.ambusher.horn': { hex: '#141c12', use: 'hojas cortas y sombra del emboscador' },
      'enemy.ambusher.eye': { hex: '#c8ff6e', use: 'franja de ojo del emboscador' },
      'enemy.controller.body': { hex: '#4a2a5e', use: 'túnica del controlador' },
      'enemy.controller.body2': { hex: '#6d3f8a', use: 'capucha y vuelo del controlador' },
      'enemy.controller.horn': { hex: '#1d0f29', use: 'bastón del controlador' },
      'enemy.controller.eye': { hex: '#d9a0ff', use: 'ojos y orbe del controlador' },
      'enemy.support.body': { hex: '#33505a', use: 'túnica del demonio de apoyo' },
      'enemy.support.body2': { hex: '#4f7a86', use: 'halo y hombros del demonio de apoyo' },
      'enemy.support.horn': { hex: '#15252b', use: 'talismán del demonio de apoyo' },
      'enemy.support.eye': { hex: '#b8ffd9', use: 'ojos y luz del demonio de apoyo' },

      // --- Jefes (fase 1 y fase 2), sprites del día 31 ---
      'boss.mano.body': { hex: '#3b1b3f', use: 'palma del Demonio de la mano (fase 1)' },
      'boss.mano.body2': { hex: '#6d2f5e', use: 'muñeca y nudillos de la mano (fase 1)' },
      'boss.mano.horn': { hex: '#1a0c1e', use: 'garras, cuernos y pupila de la mano (fase 1)' },
      'boss.mano.eye': { hex: '#ffd75a', use: 'ojo de la mano (fase 1)' },
      'boss.mano2.body': { hex: '#5a1622', use: 'palma de la mano en fase 2' },
      'boss.mano2.body2': { hex: '#a83232', use: 'muñeca y nudillos de la mano en fase 2' },
      'boss.mano2.horn': { hex: '#2a0a10', use: 'garras y cuernos de la mano en fase 2' },
      'boss.mano2.eye': { hex: '#ff5a3c', use: 'ojos de la mano en fase 2' },
      'boss.patas.body': { hex: '#1e3a36', use: 'caparazón del Demonio de las patas (fase 1)' },
      'boss.patas.body2': { hex: '#2f6d63', use: 'placas dorsales de las patas (fase 1)' },
      'boss.patas.horn': { hex: '#0c1a18', use: 'patas y pinzas de las patas (fase 1)' },
      'boss.patas.eye': { hex: '#9be36a', use: 'ojos de las patas (fase 1)' },
      'boss.patas2.body': { hex: '#3a1a20', use: 'caparazón de las patas en fase 2' },
      'boss.patas2.body2': { hex: '#7a2f42', use: 'placas dorsales de las patas en fase 2' },
      'boss.patas2.horn': { hex: '#20090f', use: 'patas y pinzas en fase 2' },
      'boss.patas2.eye': { hex: '#ff8a3c', use: 'ojos de las patas en fase 2' },
      'boss.tormenta.body': { hex: '#2a1b4d', use: 'manto del Demonio de la tormenta (fase 1)' },
      'boss.tormenta.body2': { hex: '#4f37a8', use: 'núcleo y banda del manto (fase 1)' },
      'boss.tormenta.horn': { hex: '#140c28', use: 'capucha y jirones del manto (fase 1)' },
      'boss.tormenta.eye': { hex: '#8fd3ff', use: 'ojos, núcleo y chispas de la tormenta (fase 1)' },
      'boss.tormenta2.body': { hex: '#4d1b3a', use: 'manto de la tormenta en fase 2' },
      'boss.tormenta2.body2': { hex: '#a8327a', use: 'núcleo y banda del manto en fase 2' },
      'boss.tormenta2.horn': { hex: '#281028', use: 'capucha y jirones en fase 2' },
      'boss.tormenta2.eye': { hex: '#ff7ad9', use: 'ojos y chispas de la tormenta en fase 2' },

      // --- Maniquí de entrenamiento (sprite del día 31) ---
      'dummy.post': { hex: '#6b4a2e', use: 'poste y base del maniquí' },
      'dummy.straw': { hex: '#c9a25c', use: 'cuerpo de paja del maniquí' },
      'dummy.straw2': { hex: '#a8834a', use: 'sombras y brazos de paja del maniquí' },
      'dummy.rope': { hex: '#3a2a1c', use: 'cuerdas del maniquí' },
      'dummy.head': { hex: '#d8c08a', use: 'cabeza del maniquí' },
      'dummy.target': { hex: '#b3384a', use: 'diana y marcas del maniquí' },

      // --- VFX (prioritarios del día 23) ---
      'vfx.trailLight': { hex: '#bfe9ff', use: 'estela de la katana (ataque ligero)' },
      'vfx.trailHeavy': { hex: '#ffd9b0', use: 'estela de la katana (ataque pesado)' },
      'vfx.waterHi': { hex: '#e8fbff', use: 'onda de agua, borde claro' },
      'vfx.waterLo': { hex: '#57b7e8', use: 'onda de agua, borde azul' },
      'vfx.fireHi': { hex: '#ffe9a8', use: 'estallido de fuego, chispa clara y números de daño' },
      'vfx.fireLo': { hex: '#ff5a3c', use: 'estallido de fuego, borde naranja' },
      'vfx.spark': { hex: '#ffffff', use: 'chispas del impacto y destello del parry' },
      'vfx.parry': { hex: '#8ff0ff', use: 'anillo y destello del parry' },
      'vfx.warning': { hex: '#ff5a6e', use: 'aviso rojo de ataque enemigo y «!»' },
      'vfx.telegraph': { hex: 'rgba(209, 52, 74, 0.4)', use: 'arco tenue del aviso cuerpo a cuerpo' },
      'vfx.telegraphSoft': { hex: 'rgba(255, 120, 80, 0.6)', use: 'arco tenue del aviso de ataque pesado' },
      'vfx.telegraphGold': { hex: 'rgba(240, 195, 90, 0.55)', use: 'arco tenue del aviso de ataque ligero' },
      'vfx.warningAmber': { hex: '#ffb454', use: 'aviso ámbar y chispas de muerte' },
      'vfx.gold': { hex: '#ffd75a', use: 'estrellas de aturdimiento, aura élite y «?»' },
      'vfx.deathRed': { hex: '#ff5a3e', use: 'partículas de muerte, rojo' },
      'vfx.deathPurple': { hex: '#8e2a5a', use: 'partículas de muerte, violeta' },
      'vfx.deathDark': { hex: '#3a1c3a', use: 'partículas de muerte, oscuro' },
      'vfx.slash': { hex: '#f3ead9', use: 'texto de avisos («¡PARRY!») y bordes claros' },

      // --- Interfaz en Canvas ---
      'hud.hpBg': { hex: 'rgba(11, 10, 18, 0.85)', use: 'fondo de la barra de vida enemiga' },
      'hud.hpHigh': { hex: '#ff8a3c', use: 'barra de vida enemiga (> 40 %)' },
      'hud.hpLow': { hex: '#ff4a5e', use: 'barra de vida enemiga (≤ 40 %)' }
    }
  };

  DS.Palette = {
    has: function (name) {
      return !!(DS.PALETTE && DS.PALETTE.colors && Object.prototype.hasOwnProperty.call(DS.PALETTE.colors, name));
    },
    hex: function (name) {
      var c = DS.PALETTE && DS.PALETTE.colors && DS.PALETTE.colors[name];
      return c ? c.hex : '#ff00ff';
    },
    use: function (name) {
      var c = DS.PALETTE && DS.PALETTE.colors && DS.PALETTE.colors[name];
      return c ? c.use : '';
    },
    list: function () {
      var out = [];
      var cols = (DS.PALETTE && DS.PALETTE.colors) || {};
      for (var k in cols) {
        if (Object.prototype.hasOwnProperty.call(cols, k)) out.push({ name: k, hex: cols[k].hex, use: cols[k].use });
      }
      return out;
    },
    /** Lista de valores hex de un prefijo (p. ej. 'vfx.') para comprobar que un color es de paleta. */
    values: function () {
      var out = {};
      var cols = (DS.PALETTE && DS.PALETTE.colors) || {};
      for (var k in cols) {
        if (Object.prototype.hasOwnProperty.call(cols, k)) out[String(cols[k].hex).toLowerCase()] = k;
      }
      return out;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
