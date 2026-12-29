/* Sprites del día 23 (arte original 100 % procedural, sin PNG ni red).
   Cada hoja (spritesheet) se genera por código en `buildSheet`: fotogramas de píxeles en forma de
   rectángulos (`runs`) con colores de `src/data/palette.js`. Si hay DOM, cada fotograma se
   pre-renderiza una vez en un canvas pequeño y se dibuja con `drawImage`; si no (pruebas en Node,
   contexto simulado), se dibuja con `fillRect`. Las hojas se construyen de forma perezosa (la
   primera vez que se dibuja ese sprite) y `prewarm()` las prepara después del arranque sin
   bloquearlo. Especificaciones en `src/data/spriteConfig.js`. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function hex(name) { return DS.Palette ? DS.Palette.hex(name) : '#ff00ff'; }

  // --- Pintor de píxeles: junta rectángulos y fusiona los contiguos del mismo color ---
  function Painter(w, h, mirror) {
    this.w = w;
    this.h = h;
    this.mirror = !!mirror;
    this.runs = [];
  }
  Painter.prototype.rect = function (x, y, w, h, color) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    if (this.mirror) x = this.w - x - w;
    var x0 = Math.max(0, x), y0 = Math.max(0, y);
    var x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    if (x1 <= x0 || y1 <= y0) return;
    var r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, color: color };
    // Fusiona con el rectángulo anterior si comparte fila y altura y es contiguo.
    var last = this.runs.length ? this.runs[this.runs.length - 1] : null;
    if (last && last.color === color && last.y === r.y && last.h === r.h && last.x + last.w === r.x) {
      last.w += r.w;
      return;
    }
    this.runs.push(r);
  };
  Painter.prototype.px = function (x, y, color) { this.rect(x, y, 1, 1, color); };

  // ============================ JUGADOR ============================
  // Pose por animación y fotograma. Devuelve { bob, crouch, step, lean } y datos para el arma.
  function playerPose(anim, f) {
    switch (anim) {
      case 'run': {
        var steps = [1, 0, -1, 0];
        return { bob: (f % 2), crouch: 0, step: steps[f % 4], lean: 1 };
      }
      case 'dodge': return { bob: 0, crouch: 2, step: 0, lean: 0 };
      case 'guard': return { bob: 0, crouch: 1, step: 0, lean: 0 };
      case 'parry': return { bob: 0, crouch: 1, step: 0, lean: 0 };
      case 'attack': return { bob: 0, crouch: f === 2 ? 1 : 0, step: 0, lean: 1 };
      case 'hurt': return { bob: 0, crouch: 1, step: 0, lean: 0 };
      default: return { bob: (f % 2), crouch: 0, step: 0, lean: 0 };
    }
  }

  // Dibuja el cuerpo (sin arma) de un personaje en un fotograma 16x20.
  function paintHumanoid(p, spec, dir, anim, f) {
    var c = spec.palette;
    var pose = playerPose(anim, f);
    var cx = 8;
    var top = 1 + pose.bob + pose.crouch;           // fila superior de la cabeza
    var torsoT = top + 7;                           // 7 filas de cabeza
    var legsT = torsoT + 7;                         // 7 filas de torso
    var haori = hex(c.haori), haori2 = hex(c.haori2), hair = hex(c.hair), hair2 = hex(c.hair2);
    var skin = hex(c.skin), skin2 = hex(c.skin2), belt = hex(c.belt), ink = hex('ink');
    var pants = c.pants ? hex(c.pants) : belt;
    var side = (dir === 'left' || dir === 'right');
    var torsoW = side ? 7 : 10;
    var tx = side ? cx - 3 : cx - 5;
    var hurt = anim === 'hurt';

    // --- Piernas ---
    if (side) {
      var off = pose.step;
      p.rect(cx - 2 - off, legsT, 3, 19 - legsT, pants);
      p.rect(cx - 1 + off, legsT + 1, 3, 18 - legsT, pants);
      p.rect(cx - 2 - off, 18, 3, 1, c.boots ? hex(c.boots) : belt);
    } else {
      var lh = (19 - legsT) - (pose.step > 0 ? 1 : 0);
      var rh = (19 - legsT) - (pose.step < 0 ? 1 : 0);
      p.rect(cx - 3, legsT, 3, lh, pants);
      p.rect(cx + 1, legsT, 3, rh, pants);
      if (c.pants) p.rect(cx - 3, legsT, 3, 1, hex(c.belt));
    }

    // --- Torso ---
    p.rect(tx, torsoT, torsoW, 7, haori);
    if (spec.checkered) {
      // Haori a cuadros verdes de Tanjiro: damero de 2x2.
      for (var ry = 0; ry < 3; ry++) {
        for (var rx = 0; rx < (side ? 2 : 3); rx++) {
          var sx = tx + 1 + rx * 3 - (ry % 2 ? 1 : 0);
          if (sx + 2 <= tx + torsoW) p.rect(sx, torsoT + 1 + ry * 2, 2, 2, haori2);
        }
      }
    } else if (spec.triangles) {
      // Triángulos crema del haori de Zenitsu.
      for (var k = 0; k < (side ? 2 : 3); k++) {
        var bx = tx + 1 + k * 3;
        if (bx + 2 <= tx + torsoW) {
          p.rect(bx, torsoT + 3, 2, 1, haori2);
          p.rect(bx + 1, torsoT + 4, 1, 1, haori2);
        }
      }
    } else if (spec.torso === 'skin') {
      // Inosuke: torso desnudo con sombra en los costados y pantalón de piel.
      p.rect(tx, torsoT, 1, 7, skin2);
      p.rect(tx + torsoW - 1, torsoT, 1, 7, skin2);
      p.rect(tx, torsoT + 5, torsoW, 2, pants);
      p.rect(tx, torsoT + 5, torsoW, 1, hex(c.belt));
    }
    if (spec.torso !== 'skin') p.rect(tx, torsoT + 6, torsoW, 1, belt);

    // --- Brazos ---
    if (side) {
      // Un brazo visible delante (hacia donde mira) con la mano.
      p.rect(cx - 4, torsoT + 1, 2, 5, spec.torso === 'skin' ? skin : haori);
      p.rect(cx - 4, torsoT + 6, 2, 1, skin2);
    } else {
      var armCol = spec.torso === 'skin' ? skin : haori;
      var armLift = anim === 'attack' ? 0 : (anim === 'parry' || anim === 'guard' ? 1 : 0);
      p.rect(cx - 5, torsoT + 1 - armLift, 2, 5, armCol);
      p.rect(cx + 3, torsoT + 1 - armLift, 2, 5, armCol);
      p.rect(cx - 5, torsoT + 6 - armLift, 2, 1, skin2);
      p.rect(cx + 3, torsoT + 6 - armLift, 2, 1, skin2);
    }

    // --- Cabeza (7 filas, 8 de ancho como mucho) ---
    var hy = top;
    var hx = side ? cx - 4 : cx - 4;
    if (dir === 'up') {
      // Espalda de la cabeza: todo pelo (o parte trasera de la máscara).
      if (spec.mask) {
        p.rect(hx, hy, 8, 7, hex(spec.mask));
        p.rect(hx, hy + 4, 8, 2, hex(spec.maskShade));
        p.rect(cx - 5, hy, 2, 2, hex(spec.maskShade));
        p.rect(cx + 3, hy, 2, 2, hex(spec.maskShade));
      } else {
        p.rect(hx, hy, 8, 7, hair);
        p.rect(hx, hy, 8, 2, hair2 === hair ? hair : hair);
        p.rect(hx, hy + 5, 1, 2, hair);
        p.rect(hx + 7, hy + 5, 1, 2, hair);
        if (spec.hairSpikes) {
          p.rect(hx, hy, 1, 1, hair2); p.rect(hx + 7, hy, 1, 1, hair2);
          p.rect(cx - 1, hy - 1 + 1, 2, 1, hair);
          p.rect(hx + 1, hy + 2, 2, 1, hair2);
          p.rect(hx + 5, hy + 3, 2, 1, hair2);
        } else {
          p.rect(hx + 2, hy + 2, 2, 1, hair2);
        }
        p.rect(hx + 1, hy + 6, 6, 1, skin); // nuca
      }
    } else if (side) {
      // Perfil mirando a la izquierda (la derecha se genera en espejo).
      if (spec.mask) {
        p.rect(hx, hy, 8, 7, hex(spec.mask));
        p.rect(hx + 2, hy + 4, 5, 2, hex(spec.snout));
        p.rect(hx + 5, hy, 3, 7, hex(spec.maskShade));
        p.rect(hx + 5, hy + 4, 4, 2, hex(spec.snout));
        p.rect(hx + 1, hy + 2, 1, 1, ink);
      } else {
        p.rect(hx + 1, hy, 7, 7, hair);                 // pelo (lado de atrás)
        p.rect(hx, hy + 2, 5, 5, skin);                 // cara
        p.rect(hx, hy + 2, 5, 2, hair);                 // flequillo
        p.rect(hx + 1, hy + 4, 1, 1, hurt ? skin2 : ink); // ojo
        p.rect(hx + 6, hy + 5, 2, 2, hair);             // nuca
        if (spec.hairSpikes) {
          p.rect(hx + 7, hy, 1, 2, hair2);
          p.rect(hx + 5, hy + 1, 2, 1, hair2);
          p.rect(hx, hy + 1, 1, 1, hair2);
        } else {
          p.rect(hx + 4, hy, 3, 1, hair2);
        }
        if (spec.accessory === 'earring') p.rect(hx + 2, hy + 5, 1, 2, hex(spec.accessoryColor));
      }
    } else {
      // De frente (down).
      if (spec.mask) {
        p.rect(hx, hy, 8, 7, hex(spec.mask));
        p.rect(cx - 5, hy, 2, 2, hex(spec.maskShade));
        p.rect(cx + 3, hy, 2, 2, hex(spec.maskShade));
        p.rect(cx - 2, hy + 4, 4, 2, hex(spec.snout));
        p.rect(cx - 2, hy + 6, 4, 1, hex(spec.snout));
        p.rect(cx - 2, hy + 5, 1, 1, ink);
        p.rect(cx + 1, hy + 5, 1, 1, ink);
        p.rect(cx - 4, hy + 2, 2, 2, ink);
        p.rect(cx + 2, hy + 2, 2, 2, ink);
      } else {
        p.rect(hx, hy, 8, 7, skin);
        p.rect(hx, hy, 8, 2, hair);
        p.rect(hx, hy + 2, 1, 4, hair);
        p.rect(hx + 7, hy + 2, 1, 4, hair);
        if (spec.hairSpikes) {
          p.rect(hx, hy, 1, 1, hair2); p.rect(hx + 7, hy, 1, 1, hair2);
          p.rect(cx - 3, hy, 1, 1, hair2); p.rect(cx + 2, hy, 1, 1, hair2);
          p.rect(hx + 2, hy + 2, 2, 1, hair2);
          p.rect(hx + 5, hy + 2, 1, 1, hair2);
        } else {
          p.rect(hx + 2, hy + 2, 3, 1, hair2);
        }
        // Ojos (cerrados en el gesto de daño).
        if (hurt) {
          p.rect(cx - 3, hy + 4, 2, 1, skin2);
          p.rect(cx + 1, hy + 4, 2, 1, skin2);
        } else {
          p.rect(cx - 3, hy + 4, 1, 1, ink);
          p.rect(cx + 2, hy + 4, 1, 1, ink);
        }
        if (spec.accessory === 'earring') {
          p.rect(cx - 5, hy + 4, 1, 2, hex(spec.accessoryColor));
          p.rect(cx + 4, hy + 4, 1, 2, hex(spec.accessoryColor));
        }
        if (spec.accessory === 'earring') p.rect(cx - 2, hy + 1, 2, 1, hex(c.accent)); // marca de la frente
      }
    }
    return { top: top, torsoT: torsoT, cx: cx, pose: pose };
  }

  // Arma (katana de Tanjiro/Zenitsu o las dos espadas de Inosuke) según animación y dirección.
  function paintWeapon(p, spec, dir, anim, f, info) {
    var c = spec.palette;
    var blade = hex(c.weapon), edge = hex('bladeEdge'), hilt = hex('hilt'), gold = hex('hiltGold');
    var cx = info.cx, t = info.torsoT, pose = info.pose;
    var ink = hex('ink');
    var side = (dir === 'left' || dir === 'right');
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);

    function katana(x0, y0, dx, dy, len, withEdge) {
      // Hoja de píxeles gruesos (2x2) desde la empuñadura.
      p.rect(x0, y0, 2, 2, hilt);
      if (withEdge) p.px(x0, y0, gold);
      for (var i = 1; i <= len; i++) {
        p.rect(x0 + dx * i * 2, y0 + dy * i * 2, 2, 2, blade);
      }
      if (withEdge) p.rect(x0 + dx * len * 2, y0 + dy * len * 2, 2, 2, edge);
    }

    if (spec.dualBlades) {
      // Inosuke: dos espadas cortas a los lados (o delante al atacar).
      if (anim === 'guard' || anim === 'parry') {
        if (side) {
          p.rect(cx - 6 + fx * 1, t - 1 + (f ? 0 : 1), 2, 8, blade);
          p.rect(cx - 6 + fx * 1, t + 7, 2, 2, hilt);
        } else {
          p.rect(cx - 4, t - 1 + (f ? 0 : 1), 2, 8, blade);
          p.rect(cx + 2, t - 1 + (f ? 0 : 1), 2, 8, blade);
          p.px(cx - 4, t + 7, gold);
          p.px(cx + 2, t + 7, gold);
        }
        if (anim === 'parry') {
          var dgx = side ? cx - 6 + fx * 1 : cx - 1;
          p.px(dgx + (f ? 2 : -1), t + 1, hex('vfx.parry'));
          p.px(dgx + (f ? -1 : 2), t + 3, hex('vfx.spark'));
          p.px(dgx + (f ? 1 : 0), t + (f ? -1 : 4), hex('vfx.parry'));
        }
        return;
      }
      if (anim === 'attack') {
        if (f === 0) { katana(cx - 7, t + 2, 0, 1, 2, false); katana(cx + 5, t + 2, 0, 1, 2, false); }
        else if (f === 1) { katana(cx - 8 + 0, t + 4, 1, 0, 2, true); katana(cx + 6, t + 6, -1, 0, 2, true); }
        else { katana(cx - 7, t + 6, 1, 0, 2, false); katana(cx + 5, t + 7, -1, 0, 2, false); }
      } else if (side) {
        katana(cx - 3 + fx * 4, t + 6, fx, 0, 2, false);
      } else {
        katana(cx - 6, t + 3, 0, fy < 0 ? -1 : 1, 2, false);
        katana(cx + 4, t + 3, 0, fy < 0 ? -1 : 1, 2, false);
      }
      return;
    }

    if (anim === 'attack') {
      if (!side) {
        if (f === 0) {
          // Aviso: katana en alto a un lado.
          katana(cx + 4 * (fy > 0 ? 1 : -1), t + 5, 0, -1, 3, true);
        } else if (f === 1) {
          // Golpe: barrido horizontal delante.
          p.rect(cx - 7, t + 3, 2, 2, hilt);
          p.rect(cx - 5, t + 3, 10, 2, blade);
          p.rect(cx + 5, t + 3, 2, 2, edge);
          if (fy > 0) p.rect(cx - 6, t + 5, 11, 1, edge);
          else p.rect(cx - 6, t + 2, 11, 1, edge);
        } else {
          // Recuperación: katana abajo a un lado.
          p.rect(cx - 6, t + 6, 7, 2, blade);
          p.rect(cx - 8, t + 6, 2, 2, hilt);
        }
      } else {
        if (f === 0) {
          katana(cx - 1 + fx * 2, t + 5, 0, -1, 3, true);
        } else if (f === 1) {
          p.rect(cx - 2 + fx * 2, t + 3, 2, 2, hilt);
          p.rect(cx - 2 + fx * 2 + fx * 2, t + 3, 7, 2, blade);
          p.rect(cx - 2 + fx * 2 + fx * 9, t + 3, 2, 2, edge);
        } else {
          p.rect(cx - 2 + fx * 3, t + 6, 6, 2, blade);
          p.rect(cx - 1 + fx * 1, t + 6, 2, 2, hilt);
        }
      }
      return;
    }

    if (anim === 'guard' || anim === 'parry') {
      // Katana vertical delante (o en el costado) y destello del parry.
      if (side) {
        p.rect(cx - 6 + fx * 1, t - 1 + (f ? 0 : 1), 2, 9, blade);
        p.rect(cx - 6 + fx * 1, t + 8, 2, 2, hilt);
      } else {
        p.rect(cx - 1, t - 2 + (f ? 0 : 1), 2, 9, blade);
        p.rect(cx - 1, t + 7, 2, 2, hilt);
        p.px(cx - 1, t + 7, gold);
      }
      if (anim === 'parry') {
        var gx = side ? cx - 6 + fx * 1 : cx - 1;
        var gy = t + 1;
        p.px(gx + (f ? 2 : -1), gy, hex('vfx.parry'));
        p.px(gx + (f ? -1 : 2), gy + 2, hex('vfx.spark'));
        p.px(gx + (f ? 1 : 0), gy + (f ? -2 : 3), hex('vfx.parry'));
      }
      return;
    }

    if (anim === 'dodge') return; // la esquiva oculta el arma bajo el cuerpo

    // Reposo / correr / daño: katana a un lado.
    if (side) {
      p.rect(cx - 7 + fx * 1, t + 6, 2, 2, hilt);
      p.rect(cx - 7 + fx * 3, t + 6, 4, 2, blade);
    } else {
      var wy = t + 4;
      var wx = fy > 0 ? cx + 4 : cx - 6;
      p.rect(wx, wy, 2, 2, hilt);
      var dirY = fy > 0 ? -1 : 1;
      p.rect(wx, wy + dirY * 2, 2, 2, blade);
      p.rect(wx, wy + dirY * 4, 2, 2, blade);
      p.rect(wx, wy + dirY * 6, 2, 2, edge);
    }
    void ink;
  }

  function paintPlayerFrame(p, spec, dir, anim, f) {
    var info = paintHumanoid(p, spec, dir, anim, f);
    paintWeapon(p, spec, dir, anim, f, info);
    if (anim === 'dodge') {
      // Estela de la esquiva: líneas claras detrás del cuerpo, más largas en el 2.º fotograma.
      var cx = info.cx, t = info.torsoT;
      var len = f ? 6 : 3;
      if (dir === 'left') {
        p.rect(cx + 4, t + 2, len, 1, hex('vfx.trailLight'));
        p.rect(cx + 3, t + 5, len - 1, 1, hex('vfx.slash'));
      } else if (dir === 'right') {
        p.rect(cx - 4 - len, t + 2, len, 1, hex('vfx.trailLight'));
        p.rect(cx - 3 - (len - 1), t + 5, len - 1, 1, hex('vfx.slash'));
      } else {
        p.rect(cx - 6, t + 3, 2, 1, hex('vfx.trailLight'));
        p.rect(cx + 4, t + 3, 2, 1, hex('vfx.trailLight'));
        p.rect(cx - 5, t + 6, 2, 1, hex('vfx.slash'));
        p.rect(cx + 3, t + 6, 2, 1, hex('vfx.slash'));
      }
    }
    if (anim === 'hurt') {
      // Gesto de daño: destello rojizo tenue en el costado.
      p.px(info.cx - 6, info.torsoT + 2, hex('vfx.warning'));
      p.px(info.cx + 5, info.torsoT + 4, hex('vfx.warning'));
    }
  }

  // ============================ ENEMIGOS ============================
  // Acechador (imp): pequeño, encorvado, cuernos y garras.
  function paintStalker(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 10;
    var side = (dir === 'left' || dir === 'right');
    var step = [1, 0, -1, 0][f % 4];
    var bob = anim === 'run' ? (f % 2) : (anim === 'idle' ? (f % 2) : 0);
    var crouch = anim === 'windup' ? 2 : (anim === 'stunned' ? 3 : (anim === 'dying' ? 5 : (anim === 'strike' ? 1 : 0)));
    var top = 4 + bob + crouch;
    var torsoW = side ? 12 : 14;
    var tx = side ? cx - 5 : cx - 7;
    var torsoT = top + 6;
    var torsoH = 8 - Math.min(4, crouch);
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var push = anim === 'strike' ? 3 : 0;

    // Piernas
    var legsT = torsoT + torsoH;
    if (side) {
      p.rect(cx - 2 - step, legsT, 3, 21 - legsT, body2);
      p.rect(cx - 0 + step, legsT, 3, 20 - legsT, body);
    } else {
      p.rect(cx - 5, legsT, 3, 21 - legsT - (step > 0 ? 1 : 0), body2);
      p.rect(cx + 2, legsT, 3, 21 - legsT - (step < 0 ? 1 : 0), body);
    }

    // Torso encorvado y lomo más claro
    p.rect(tx, torsoT, torsoW, torsoH, body);
    p.rect(tx + 1, torsoT, torsoW - 2, 2, body2);
    p.rect(tx + Math.floor(torsoW / 2) - 2, torsoT + torsoH - 2, 4, 2, body2);

    // Brazos con garras
    var armY = torsoT + (anim === 'windup' ? -2 : 1) - (anim === 'dying' ? 2 : 0);
    var armX = anim === 'strike' ? 3 : 0;
    p.rect(tx - 2 + fx * armX, armY + Math.max(0, fy * armX), 2, 5, body);
    p.rect(tx + torsoW + fx * armX, armY + Math.max(0, fy * armX), 2, 5, body);
    p.rect(tx - 3 + fx * (armX + 1), armY + 4 + Math.max(0, fy * armX), 2, 2, horn);
    p.rect(tx + torsoW + 1 + fx * (armX + 1), armY + 4 + Math.max(0, fy * armX), 2, 2, horn);

    // Cabeza con cuernos y ojos
    var hx = side ? cx - 4 : cx - 5;
    var hy = top;
    p.rect(hx, hy, 8, 6, body);
    p.rect(hx + 1, hy, 2, 3, horn);
    p.rect(hx + 5, hy, 2, 3, horn);
    p.rect(hx, hy + 4, 8, 2, body2);
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(hx + 2, hy + 3, eye); p.px(hx + 4, hy + 2, eye);
        p.px(hx + 5, hy + 3, eye); p.px(hx + 3, hy + 2, eye);
      } else if (side) {
        p.rect(hx + (fx < 0 ? 1 : 4), hy + 2, 2, 2, anim === 'dying' ? body2 : eye);
      } else {
        p.rect(hx + 1, hy + 2, 2, 2, anim === 'dying' ? body2 : eye);
        p.rect(hx + 5, hy + 2, 2, 2, anim === 'dying' ? body2 : eye);
      }
    } else {
      p.rect(hx + 1, hy + 4, 6, 2, body2);
    }
    if (anim === 'windup') {
      p.px(hx + 1, hy - 2, eye); p.px(hx + 6, hy - 2, eye);
    }
    if (anim === 'strike' && dir !== 'up') {
      p.rect(hx + torsoW - 2 + fx * 2, hy + 2, 2, 1, eye);
    }
    void push;
  }

  // Bruto: grande, hombros anchos, puños enormes.
  function paintBrute(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 14;
    var side = (dir === 'left' || dir === 'right');
    var step = [1, 0, -1, 0][f % 4];
    var bob = anim === 'run' ? (f % 2) : (anim === 'idle' ? (f % 2) : 0);
    var crouch = anim === 'windup' ? 2 : (anim === 'stunned' ? 4 : (anim === 'dying' ? 7 : 0));
    var top = 4 + bob + crouch;
    var torsoW = side ? 18 : 22;
    var tx = cx - Math.floor(torsoW / 2);
    var torsoT = top + 6;
    var torsoH = 12 - Math.min(5, crouch);
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var legsT = torsoT + torsoH;

    // Piernas gruesas
    if (side) {
      p.rect(cx - 6 - step, legsT, 5, 29 - legsT, body2);
      p.rect(cx + 1 + step, legsT, 5, 28 - legsT, body);
    } else {
      p.rect(cx - 8, legsT, 5, 29 - legsT - (step > 0 ? 1 : 0), body2);
      p.rect(cx + 3, legsT, 5, 29 - legsT - (step < 0 ? 1 : 0), body);
    }

    // Torso enorme y placas del pecho / lomo
    p.rect(tx, torsoT, torsoW, torsoH, body);
    p.rect(tx + 1, torsoT, torsoW - 2, 4, body2);
    p.rect(tx + 3, torsoT + torsoH - 4, torsoW - 6, 2, body2);

    // Brazos y puños
    var armY = torsoT + (anim === 'windup' ? -3 : 2) - (anim === 'dying' ? 4 : 0);
    var reach = anim === 'strike' ? 4 : 0;
    var laX = tx - 4 + fx * reach, raX = tx + torsoW + fx * reach;
    var laY = armY + (fy > 0 ? Math.max(0, fy * reach * 0) : 0);
    p.rect(laX, laY, 4, 9, body);
    p.rect(raX, laY, 4, 9, body);
    p.rect(laX - 1, laY + 8, 5, 5, horn);
    p.rect(raX, laY + 8, 5, 5, horn);
    if (anim === 'strike') {
      p.rect(laX + fx * 2, laY + 9 + fy * 2, 5, 4, horn);
      p.rect(raX + fx * 2, laY + 9 + fy * 2, 5, 4, horn);
    }

    // Cabeza pequeña con cuernos grandes
    var hx = side ? cx - 4 : cx - 5;
    var hy = top - 1;
    p.rect(hx, hy, 10, 7, body);
    p.rect(hx + 1, hy, 3, 4, horn);
    p.rect(hx + 6, hy, 3, 4, horn);
    p.rect(hx + 1, hy + 5, 8, 2, body2);
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.rect(hx + 2, hy + 3, 2, 1, eye); p.rect(hx + 6, hy + 3, 2, 1, eye);
        p.px(hx + 2, hy + 2, eye); p.px(hx + 7, hy + 2, eye);
      } else if (side) {
        p.rect(hx + (fx < 0 ? 1 : 6), hy + 3, 3, 2, anim === 'dying' ? body2 : eye);
      } else {
        p.rect(hx + 2, hy + 3, 2, 2, anim === 'dying' ? body2 : eye);
        p.rect(hx + 6, hy + 3, 2, 2, anim === 'dying' ? body2 : eye);
      }
    }
    if (anim === 'windup') {
      p.rect(hx + 1, hy - 3, 2, 1, eye); p.rect(hx + 7, hy - 3, 2, 1, eye);
    }
  }

  // Hostigador: delgado, un ojo grande y brazo largo que apunta (dispara dardos).
  function paintHarrier(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 10;
    var side = (dir === 'left' || dir === 'right');
    var step = [1, 0, -1, 0][f % 4];
    var bob = anim === 'run' ? (f % 2) : (anim === 'idle' ? (f % 2) : 0);
    var crouch = anim === 'windup' ? 1 : (anim === 'stunned' ? 3 : (anim === 'dying' ? 6 : 0));
    var top = 3 + bob + crouch;
    var torsoW = side ? 6 : 8;
    var tx = cx - Math.floor(torsoW / 2);
    var torsoT = top + 6;
    var torsoH = 8 - Math.min(4, crouch);
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var legsT = torsoT + torsoH;

    // Piernas finas
    if (side) {
      p.rect(cx - 1 - step, legsT, 2, 21 - legsT, body2);
      p.rect(cx + 1 + step, legsT, 2, 20 - legsT, body);
    } else {
      p.rect(cx - 3, legsT, 2, 21 - legsT - (step > 0 ? 1 : 0), body2);
      p.rect(cx + 1, legsT, 2, 21 - legsT - (step < 0 ? 1 : 0), body);
    }

    // Torso estrecho con cresta en el lomo
    p.rect(tx, torsoT, torsoW, torsoH, body);
    p.rect(tx + 1, torsoT, torsoW - 2, 3, body2);
    p.rect(tx + 1, torsoT + torsoH - 2, torsoW - 2, 1, body2);

    // Brazo largo que apunta y dispara
    var aimX = tx + torsoW + (fx !== 0 ? fx * 5 : 0);
    var aimY = torsoT + 2 + (fy > 0 ? 3 : (fy < 0 ? -3 : 0));
    if (fx !== 0) {
      p.rect(Math.min(tx + torsoW - 1, aimX), torsoT + 3, 6, 2, body);
      p.rect(aimX + (fx > 0 ? 4 : -1), torsoT + 2, 2, 2, eye);
    } else if (fy !== 0) {
      p.rect(tx + Math.floor(torsoW / 2) - 1, aimY, 2, 5, body);
      p.rect(tx + Math.floor(torsoW / 2) - 1, aimY + (fy > 0 ? 4 : -2), 2, 2, eye);
    }
    // Otro brazo corto
    p.rect(tx - 1, torsoT + 2, 2, 4, body2);
    p.rect(tx + torsoW - 1, torsoT + 2 + (fx === 0 ? 1 : 0), 2, 4, body2);

    // Cabeza: un ojo grande y cresta
    var hx = side ? cx - 3 : cx - 4;
    var hy = top;
    p.rect(hx, hy, 7, 6, body);
    p.rect(hx + 1, hy, 2, 2, horn);
    p.rect(hx + 4, hy, 2, 2, horn);
    p.rect(hx, hy + 4, 7, 2, body2);
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.rect(hx + 2, hy + 2, 3, 1, eye);
        p.px(hx + 2, hy + 3, eye); p.px(hx + 4, hy + 3, eye);
      } else if (side) {
        p.rect(hx + (fx < 0 ? 0 : 4), hy + 2, 3, 2, anim === 'dying' ? body2 : eye);
      } else {
        p.rect(hx + 2, hy + 2, 3, 2, anim === 'dying' ? body2 : eye);
      }
    }
    if (anim === 'strike') {
      // Fogonazo del disparo delante del brazo.
      var gx = cx + (fx !== 0 ? fx * 8 : 0);
      var gy = torsoT + 3 + (fy * 5);
      p.rect(gx - 1 + (fx !== 0 ? 0 : 0), gy - 1 + (fy < 0 ? -1 : 0), 3, 3, eye);
      p.px(gx + (fx !== 0 ? fx : 0), gy + (fy !== 0 ? fy : 0), hex('vfx.spark'));
    }
    if (anim === 'windup' && f === 1) {
      // Punto de mira que se carga.
      var px = cx + (fx !== 0 ? fx * 9 : 0);
      var py = torsoT + 3 + (fy * 6);
      p.px(px, py, hex('vfx.warning'));
      p.px(px + 1, py - 1, eye);
    }
  }

  // ============================ ARQUETIPOS NUEVOS (día 31) ============================
  // Emboscador: agazapado, capucha, una franja de ojo y dos hojas cortas.
  function paintAmbusher(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 10;
    var side = (dir === 'left' || dir === 'right');
    var step = [1, 0, -1, 0][f % 4];
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var crouch = anim === 'windup' ? 2 : (anim === 'stunned' ? 3 : (anim === 'dying' ? 5 : (anim === 'strike' ? 1 : 0)));
    var top = 4 + bob + crouch;
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    // Piernas cortas y agazapadas
    var legsT = top + 13;
    if (side) {
      p.rect(cx - 2 - step, legsT, 3, 21 - legsT, body2);
      p.rect(cx + step, legsT, 3, 21 - legsT, body);
    } else {
      p.rect(cx - 4, legsT, 3, 21 - legsT - (step > 0 ? 1 : 0), body2);
      p.rect(cx + 1, legsT, 3, 21 - legsT - (step < 0 ? 1 : 0), body);
    }
    // Capa y capucha
    var cloakW = side ? 8 : 10;
    var cloakX = cx - Math.floor(cloakW / 2);
    p.rect(cloakX, top + 6, cloakW, 10 - Math.min(4, crouch), body);
    p.rect(cloakX, top + 6, cloakW, 2, body2);
    p.rect(cloakX + 1, top + 13 - Math.min(4, crouch), cloakW - 2, 2, horn);
    p.rect(cx - 4, top, 8, 7, body2);
    p.rect(cx - 2, top - 1, 4, 2, body2);
    p.rect(cx - 4, top + 5, 8, 2, body);
    // Franja de ojo (no se ve de espaldas)
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(cx - 3, top + 3, eye); p.px(cx + 2, top + 3, eye);
        p.px(cx - 2, top + 2, eye); p.px(cx + 1, top + 2, eye);
      } else if (side) {
        p.rect(cx + (fx < 0 ? -4 : 1), top + 3, 3, 1, anim === 'dying' ? horn : eye);
      } else {
        p.rect(cx - 3, top + 3, 6, 1, anim === 'dying' ? horn : eye);
      }
    }
    // Dos hojas cortas
    var hy = top + 10;
    if (anim === 'windup') {
      p.rect(cx - 6, hy - 4, 2, 5, horn); p.rect(cx + 4, hy - 4, 2, 5, horn);
      p.px(cx - 6, hy - 5, eye); p.px(cx + 5, hy - 5, eye);
    } else if (anim === 'strike') {
      if (fx !== 0) {
        p.rect(cx + fx * 5 - (fx < 0 ? 4 : 0), hy, 5, 2, horn);
        p.rect(cx + fx * 9 - (fx < 0 ? 4 : 0), hy, 4, 2, eye);
      } else {
        var sy0 = hy + (fy > 0 ? 6 : -8);
        p.rect(cx - 2, sy0, 2, 5, horn);
        p.rect(cx + 1, sy0, 2, 5, horn);
        p.rect(cx - 2, sy0 + (fy > 0 ? 4 : -2), 2, 2, eye);
        p.rect(cx + 1, sy0 + (fy > 0 ? 4 : -2), 2, 2, eye);
      }
    } else {
      p.rect(cx - 7, hy, 2, 4, horn);
      p.rect(cx + 5, hy, 2, 4, horn);
      if (anim === 'dying') { p.rect(cx - 6, hy + 4, 2, 2, horn); p.rect(cx + 4, hy + 4, 2, 2, horn); }
    }
  }

  // Controlador: túnica alta y bastón con orbe violeta al lado.
  function paintController(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 11;
    var side = (dir === 'left' || dir === 'right');
    var step = [1, 0, -1, 0][f % 4];
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var crouch = anim === 'windup' ? 1 : (anim === 'stunned' ? 3 : (anim === 'dying' ? 6 : 0));
    var top = 2 + bob + crouch;
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    // Túnica hasta los pies
    p.rect(cx - 5, top + 7, 10, 23 - (top + 7), body);
    p.rect(cx - 6, top + 16, 12, 3, body2);
    p.rect(cx - 5, 21, 10, 2, body2);
    if (anim === 'run') p.rect(cx - 6 - step, 21, 3, 2, horn);
    // Capucha y hombros
    p.rect(cx - 4, top, 8, 7, body2);
    p.rect(cx - 5, top + 4, 10, 3, body);
    // Ojos
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(cx - 3, top + 4, eye); p.px(cx + 2, top + 4, eye);
        p.px(cx - 2, top + 3, eye); p.px(cx + 1, top + 3, eye);
      } else if (side) {
        p.rect(cx + (fx < 0 ? -4 : 1), top + 4, 3, 2, anim === 'dying' ? body2 : eye);
      } else {
        p.rect(cx - 3, top + 4, 2, 2, anim === 'dying' ? body2 : eye);
        p.rect(cx + 1, top + 4, 2, 2, anim === 'dying' ? body2 : eye);
      }
    }
    // Bastón con orbe (se adelanta al golpear)
    var sh = anim === 'strike' ? 4 : 0;
    var stx = cx + (side ? fx * (7 + sh) : 8);
    var sty = top + 1 + (anim === 'windup' ? 2 : 0);
    p.rect(stx, sty, 2, 16, horn);
    var orbY = sty - 3 + (fy < 0 ? -2 : 0) + (fy > 0 ? 2 : 0);
    if (anim === 'windup') {
      p.rect(stx - 1, orbY - 1, 4, 4, eye);
      p.px(stx, orbY, hex('vfx.spark'));
    } else if (anim === 'stunned') {
      p.rect(stx - 1, orbY + 1, 4, 3, body2);
    } else {
      p.rect(stx - 1, orbY, 4, 4, eye);
      p.px(stx, orbY + 1, hex('vfx.spark'));
    }
    // Vuelo de la túnica al correr o al morir
    if (anim === 'run' || anim === 'dying') p.rect(cx - 7, top + 10, 2, 6, body2);
  }

  // Demonio de apoyo: túnica flotante clara, halo y talismán; sin patas visibles.
  function paintSupport(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 11;
    var side = (dir === 'left' || dir === 'right');
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var float = 3 + bob;
    var crouch = anim === 'windup' ? 1 : (anim === 'stunned' ? 3 : (anim === 'dying' ? 6 : 0));
    var top = 2 + bob + crouch;
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    // Halo
    p.rect(cx - 5, top - 1, 10, 2, body2);
    p.px(cx - 6, top, eye); p.px(cx + 5, top, eye);
    // Túnica flotante
    p.rect(cx - 4, top + 3, 8, 4, body2);
    p.rect(cx - 6, top + 7, 12, 9 - Math.min(3, crouch), body);
    p.rect(cx - 7, top + 15 - Math.min(3, crouch), 14, 2, body2);
    p.rect(cx - 5, 23 - float, 10, 2, body);
    // Ojos
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(cx - 3, top + 5, eye); p.px(cx + 2, top + 5, eye);
      } else if (side) {
        p.rect(cx + (fx < 0 ? -3 : 1), top + 5, 2, 2, anim === 'dying' ? body2 : eye);
      } else {
        p.rect(cx - 3, top + 5, 2, 2, anim === 'dying' ? body2 : eye);
        p.rect(cx + 1, top + 5, 2, 2, anim === 'dying' ? body2 : eye);
      }
    }
    // Talismán en el pecho y luz al canalizar
    p.rect(cx - 1, top + 9, 2, 5, horn);
    if (anim === 'windup') {
      p.rect(cx - 1, top + 8, 2, 1, eye);
      p.px(cx - 4, top + 7, eye); p.px(cx + 3, top + 7, eye);
    }
    if (anim === 'strike') { p.rect(cx - 2, top + 18 - float, 4, 2, eye); p.px(cx, top + 20 - float, eye); }
    if (anim === 'dying') p.rect(cx - 6, top + 18, 12, 2, horn);
  }

  // Corona dorada de las variantes élite (misma tubería que el cuerpo del sprite).
  function paintElite(p, spec, dir, anim, f) {
    var E = DS.SPRITE_CONFIG.elite || {};
    var gold = hex(E.gold || 'vfx.gold');
    var pale = hex(E.pale || 'vfx.fireHi');
    var cx = spec.frame.w / 2;
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var drop = anim === 'windup' ? 1 : (anim === 'stunned' ? 2 : (anim === 'dying' ? 3 : 0));
    var top = (spec.eliteTop || 4) + bob + drop;
    if (top < 5) top = 5; // marcos con la capucha muy arriba: la corona se apoya sobre la cabeza
    var w = spec.frame.w >= 26 ? 6 : 4;
    p.rect(cx - w, top - 2, w * 2, 2, gold);
    p.rect(cx - w, top - 4, 2, 2, gold);
    p.rect(cx - 1, top - 5, 2, 3, gold);
    p.rect(cx + w - 2, top - 4, 2, 2, gold);
    p.px(cx - w + 1, top - 2, pale);
    p.px(cx + w - 2, top - 2, pale);
    if (w > 4) {
      p.rect(cx - w - 2, top - 1, 2, 1, gold);
      p.rect(cx + w, top - 1, 2, 1, gold);
    }
  }

  // ============================ JEFES (día 31) ============================
  // Demonio de la mano: palma grande, cuatro dedos con garra, muñeca y cuernos.
  function paintMano(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 32;
    var side = (dir === 'left' || dir === 'right');
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var sink = anim === 'stunned' ? 6 : (anim === 'dying' ? 9 : (anim === 'windup' ? 2 : 0));
    var push = anim === 'strike' ? 1 : 0;
    var px = cx + fx * push * 4;
    var py = 36 + bob + sink + fy * push * 3;
    // Muñeca y palma
    if (py + 16 < 62) p.rect(px - 12, py + 16, 24, Math.min(10, 62 - (py + 16)), body2);
    p.rect(px - 18, py - 16, 36, 34, body);
    p.rect(px - 16, py - 14, 32, 5, body2);
    p.rect(px - 12, py + 8, 24, 4, body2);
    // Cuatro dedos con garra encima (más largos al avisar)
    var fLen = 14 + (anim === 'windup' ? 4 : 0) - (anim === 'stunned' ? 5 : 0) - (anim === 'dying' ? 7 : 0) + (anim === 'strike' ? 2 : 0);
    for (var i = 0; i < 4; i++) {
      var fxp = px - 17 + i * 9;
      var fy0 = py - 16 - fLen;
      p.rect(fxp, fy0, 6, fLen, body);
      p.rect(fxp + 1, fy0 - 5, 4, 5, horn);
      if (push && fy !== 0) p.rect(fxp + 1, fy0 - 9, 4, 4, horn);
    }
    // Cuernos laterales
    p.rect(px - 22, py - 12, 5, 8, horn);
    p.rect(px + 17, py - 12, 5, 8, horn);
    // Ojo (de espaldas no se ve) y nudillos
    if (dir === 'up') {
      for (var k = 0; k < 3; k++) p.rect(px - 12 + k * 9, py - 8, 6, 4, body2);
      p.rect(px - 1, py + 16, 2, 6, body2);
    } else {
      var ex = px + (side ? fx * 7 : 0);
      if (anim === 'stunned') {
        p.rect(ex - 6, py - 1, 4, 2, eye); p.rect(ex + 2, py - 1, 4, 2, eye);
      } else if (anim === 'strike') {
        p.rect(ex - 6, py - 3, 12, 6, eye);
        p.rect(ex - 4, py - 1, 3, 2, horn); p.rect(ex + 1, py - 1, 3, 2, horn);
      } else {
        p.rect(ex - 6, py - 3, 12, 6, eye);
        p.rect(ex - 1, py - 2, 3, 4, horn);
      }
      p.rect(px - 1, py - 13, 2, 5, spec.phase2 ? eye : horn);
    }
    if (anim === 'dying') p.rect(px - 18, py - 2, 36, 2, horn);
  }

  // Demonio de las patas: arácnido bajo con placas dorsales, patas y pinzas.
  function paintPatas(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 34;
    var side = (dir === 'left' || dir === 'right');
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var sink = anim === 'stunned' ? 5 : (anim === 'dying' ? 8 : (anim === 'windup' ? 3 : 0));
    var push = anim === 'strike' ? 1 : 0;
    var px = cx + fx * push * 5;
    var py = 30 + bob + sink + fy * push * 2;
    var spread = anim === 'windup' ? 3 : (spec.phase2 ? 2 : 0);
    // Patas: tres a cada lado
    for (var l = 0; l < 3; l++) {
      var ly = py - 8 + l * 8;
      var lx = 6 + spread;
      p.rect(px - 22 - lx, ly, lx + 2, 3, horn);
      p.rect(px + 20, ly, lx + 2, 3, horn);
      p.rect(px - 22 - lx - 2, ly + (l === 1 ? 4 : 0), 3, 5, horn);
      p.rect(px + 21 + lx, ly + (l === 1 ? 4 : 0), 3, 5, horn);
    }
    // Caparazón y placas
    p.rect(px - 22, py - 13, 44, 26, body);
    p.rect(px - 20, py - 15, 40, 5, body2);
    p.rect(px - 17, py - 3, 34, 4, body2);
    p.rect(px - 12, py + 10, 24, 3, horn);
    // Pinzas (delante; de espaldas no se ven)
    if (dir !== 'up') {
      var open = anim === 'windup' ? 3 : 0;
      var reach = anim === 'strike' ? 4 : 0;
      p.rect(px - 19 - reach, py - 19 - open, 5, 9 + open, horn);
      p.rect(px + 14 + reach, py - 19 - open, 5, 9 + open, horn);
      p.rect(px - 21 - reach, py - 22 - open, 4, 4, horn);
      p.rect(px + 17 + reach, py - 22 - open, 4, 4, horn);
    }
    // Ojos (cuatro en fase 2) y marca dorsal
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(px - 7, py - 1, eye); p.px(px + 6, py - 1, eye);
        p.rect(px - 5, py - 2, 1, 1, eye); p.rect(px + 4, py - 2, 1, 1, eye);
      } else if (side) {
        p.rect(px + (fx < 0 ? -10 : 3), py - 2, 7, 4, anim === 'dying' ? body2 : eye);
        if (spec.phase2) p.rect(px + (fx < 0 ? -3 : 1), py - 5, 3, 2, eye);
      } else {
        p.rect(px - 9, py - 2, 5, 4, anim === 'dying' ? body2 : eye);
        p.rect(px + 4, py - 2, 5, 4, anim === 'dying' ? body2 : eye);
        if (spec.phase2) { p.rect(px - 15, py - 5, 4, 2, eye); p.rect(px + 11, py - 5, 4, 2, eye); }
      }
      p.rect(px - 1, py + 5, 2, 5, spec.phase2 ? eye : horn);
    }
  }

  // Demonio de la tormenta: manto flotante con capucha, núcleo y chispas.
  function paintTormenta(p, spec, dir, anim, f) {
    var c = spec.palette;
    var body = hex(c.body), body2 = hex(c.body2), horn = hex(c.horn), eye = hex(c.eye);
    var cx = 26;
    var side = (dir === 'left' || dir === 'right');
    var fx = dir === 'right' ? 1 : (dir === 'left' ? -1 : 0);
    var fy = dir === 'down' ? 1 : (dir === 'up' ? -1 : 0);
    var bob = (anim === 'run' || anim === 'idle') ? (f % 2) : 0;
    var sink = anim === 'stunned' ? 5 : (anim === 'dying' ? 10 : (anim === 'windup' ? -2 : 0));
    var push = anim === 'strike' ? 1 : 0;
    var px = cx + fx * push * 4;
    var py = 34 + bob + sink + fy * push * 2;
    // Capucha y manto
    p.rect(px - 18, py - 16, 36, 6, horn);
    p.rect(px - 16, py - 12, 32, 30, body);
    p.rect(px - 14, py - 10, 28, 5, body2);
    p.rect(px - 13, py - 20, 26, 5, body);
    p.rect(px - 12, py - 15, 24, 2, body2);
    // Jirones del manto (más largos en fase 2)
    var tat = 8 + (spec.phase2 ? 4 : 0) - sink;
    for (var t = 0; t < 3; t++) p.rect(px - 14 + t * 10, py + 17, 6, Math.max(2, tat), horn);
    // Ojos y núcleo (de espaldas, solo el manto)
    if (dir !== 'up') {
      if (anim === 'stunned') {
        p.px(px - 7, py - 6, eye); p.px(px + 6, py - 6, eye);
        p.rect(px - 5, py - 7, 1, 1, eye); p.rect(px + 4, py - 7, 1, 1, eye);
      } else {
        var ex = px + (side ? fx * 6 : 0);
        p.rect(ex - 8, py - 8, 5, 4, anim === 'dying' ? body2 : eye);
        p.rect(ex + 3, py - 8, 5, 4, anim === 'dying' ? body2 : eye);
      }
      p.rect(px - 4, py + 2, 8, 8, body2);
      p.rect(px - 2, py + 4, 4, 4, anim === 'dying' ? body2 : eye);
      p.rect(px - 1, py - 22, 2, 4, spec.phase2 ? eye : horn);
    }
    // Chispas alrededor (más al avisar y en fase 2)
    var n = (spec.phase2 ? 4 : 2) + (anim === 'windup' ? 2 : 0);
    var sparks = [[-20, -8], [17, 2], [-16, 9], [15, -12], [-21, 0], [19, 12]];
    for (var s = 0; s < n && s < sparks.length; s++) {
      var spx = px + sparks[s][0], spy = py + sparks[s][1] + (anim === 'windup' ? -2 : 0);
      p.rect(spx, spy, 3, 3, anim === 'stunned' ? body2 : eye);
    }
    if (anim === 'strike') {
      p.rect(px - 3, py - 26, 6, 4, eye);
      p.px(px, py - 23, hex('vfx.spark'));
    }
  }

  // ============================ MANIQUÍ (día 31) ============================
  // Maniquí de entrenamiento: saco de paja sobre un poste con diana, brazos de paja.
  function paintDummy(p, spec, dir, anim, f) {
    var c = spec.palette;
    var post = hex(c.post), straw = hex(c.straw), straw2 = hex(c.straw2);
    var rope = hex(c.rope), head = hex(c.head), target = hex(c.target);
    var cx = 12;
    var bob = anim === 'idle' ? (f % 2) : 0;
    var tilt = anim === 'stunned' ? 2 : (anim === 'windup' ? 1 : 0);
    // Poste y base
    p.rect(cx - 2, 12, 4, 15, post);
    p.rect(cx - 5, 25, 10, 2, post);
    // Cuerpo de paja
    p.rect(cx - 8, 9 + bob, 16, 11, straw);
    p.rect(cx - 8, 9 + bob, 16, 2, straw2);
    p.rect(cx - 6, 19 + bob, 12, 2, straw2);
    // Cuerdas
    p.rect(cx - 8, 12 + bob, 16, 1, rope);
    p.rect(cx - 8, 16 + bob, 16, 1, rope);
    // Cabeza
    var hy = 4 + bob;
    p.rect(cx - 5 + tilt, hy, 10, 6, head);
    p.rect(cx - 5 + tilt, hy, 10, 1, straw2);
    // Diana
    p.rect(cx - 1 + tilt, hy + 2, 2, 3, target);
    // Brazos de paja según la animación
    if (anim === 'strike') {
      p.rect(cx - 12, 13, 4, 2, straw2); p.rect(cx + 8, 13, 4, 2, straw2);
    } else if (anim === 'windup') {
      p.rect(cx - 10, 10 + bob, 2, 4, straw2); p.rect(cx + 8, 10 + bob, 2, 4, straw2);
    } else {
      p.rect(cx - 10, 13 + bob, 2, 3, straw2); p.rect(cx + 8, 13 + bob, 2, 3, straw2);
    }
    if (anim === 'stunned') {
      p.rect(cx + 4, hy - 1, 2, 1, target);
      p.px(cx - 6, hy + 2, target);
    }
  }

  var PAINTERS = {
    imp: paintStalker, brute: paintBrute, harrier: paintHarrier,
    ambusher: paintAmbusher, controller: paintController, support: paintSupport
  };
  var BOSS_PAINTERS = { mano: paintMano, patas: paintPatas, tormenta: paintTormenta };

  function specFor(kind, id) {
    var SC = DS.SPRITE_CONFIG;
    var map = kind === 'player' ? SC.players : (kind === 'boss' ? SC.bosses : (kind === 'dummy' ? SC.dummies : SC.enemies));
    return (map || {})[id] || null;
  }
  function animsFor(kind) {
    var SC = DS.SPRITE_CONFIG;
    return kind === 'player' ? SC.playerAnims : (kind === 'dummy' ? SC.dummyAnims : SC.enemyAnims);
  }

  // ============================ HOJAS ============================
  var sheets = {};

  function buildSheet(kind, id) {
    var SC = DS.SPRITE_CONFIG;
    if (!SC) return null;
    var spec = specFor(kind, id);
    if (!spec) return null;
    var animsCfg = animsFor(kind);
    var specFrame = spec.frame || (kind === 'player' ? SC.playerFrame : { w: 20, h: 22, anchorX: 10, anchorY: 21 });
    var sheet = {
      kind: kind, id: id, frame: specFrame, anims: {}, dirs: SC.dirs.slice(), useCanvas: false
    };
    for (var anim in animsCfg) {
      if (!Object.prototype.hasOwnProperty.call(animsCfg, anim)) continue;
      var ac = animsCfg[anim];
      var a = { frames: ac.frames, msPerFrame: ac.msPerFrame, loop: !!ac.loop, dirs: {} };
      for (var d = 0; d < SC.dirs.length; d++) {
        var dir = SC.dirs[d];
        var frames = [];
        for (var f = 0; f < ac.frames; f++) {
          var mirror = dir === 'right';
          var genDir = mirror ? 'left' : dir;
          var p = new Painter(specFrame.w, specFrame.h, mirror);
          if (kind === 'player') paintPlayerFrame(p, spec, genDir, anim, f);
          else if (kind === 'boss') {
            var bfn = BOSS_PAINTERS[spec.kind];
            if (bfn) bfn(p, spec, genDir, anim, f);
          } else if (kind === 'dummy') paintDummy(p, spec, genDir, anim, f);
          else {
            var fn = PAINTERS[spec.kind];
            if (fn) fn(p, spec, genDir, anim, f);
            else paintStalker(p, spec, genDir, anim, f);
          }
          // Día 31: corona élite por fotograma (se dibuja encima con opts.elite).
          var eliteRuns = null;
          if (kind === 'enemy' && SC.elite) {
            var pe = new Painter(specFrame.w, specFrame.h, mirror);
            paintElite(pe, spec, genDir, anim, f);
            eliteRuns = pe.runs;
          }
          frames.push({ w: specFrame.w, h: specFrame.h, ax: specFrame.anchorX, ay: specFrame.anchorY, runs: p.runs, eliteRuns: eliteRuns, canvas: null, canvasTried: false });
        }
        a.dirs[dir] = frames;
      }
      sheet.anims[anim] = a;
    }
    return sheet;
  }

  function getSheet(kind, id) {
    var key = kind + ':' + id;
    if (!Object.prototype.hasOwnProperty.call(sheets, key)) {
      var sh = buildSheet(kind, id);
      if (!sh) return null;
      sheets[key] = sh;
    }
    return sheets[key];
  }

  function getFrame(kind, id, anim, dir, index) {
    var sheet = getSheet(kind, id);
    if (!sheet) return null;
    var a = sheet.anims[anim] || sheet.anims.idle;
    if (!a) return null;
    var d = a.dirs[dir] || a.dirs.down || a.dirs[sheet.dirs[0]];
    if (!d || !d.length) return null;
    var i = index | 0;
    if (i < 0) i = 0;
    if (i >= d.length) i = a.loop ? (i % d.length) : (d.length - 1);
    return d[i];
  }

  // Pre-renderiza un fotograma en un canvas pequeño (una sola vez). Devuelve null sin DOM.
  function ensureCanvas(frame) {
    if (frame.canvas) return frame.canvas;
    if (frame.canvasTried) return null;
    frame.canvasTried = true;
    try {
      var doc = root.document;
      if (!doc || typeof doc.createElement !== 'function') return null;
      var cv = doc.createElement('canvas');
      cv.width = frame.w;
      cv.height = frame.h;
      var c = cv.getContext && cv.getContext('2d');
      if (!c) return null;
      for (var i = 0; i < frame.runs.length; i++) {
        var r = frame.runs[i];
        c.fillStyle = r.color;
        c.fillRect(r.x, r.y, r.w, r.h);
      }
      frame.canvas = cv;
      return cv;
    } catch (e) {
      return null;
    }
  }

  var Sprites = {
    /** Índice de fotograma para una animación y un tiempo en ms. */
    frameIndex: function (kind, anim, ms) {
      var SC = DS.SPRITE_CONFIG;
      var cfg = ((kind === 'player' ? SC.playerAnims : (kind === 'dummy' ? SC.dummyAnims : SC.enemyAnims)) || {})[anim] || { frames: 1, msPerFrame: 200, loop: true };
      var n = cfg.frames || 1;
      var i = Math.floor((ms > 0 ? ms : 0) / (cfg.msPerFrame || 100));
      if (cfg.loop) return i % n;
      return Math.max(0, Math.min(n - 1, i));
    },
    dirFromVector: function (dx, dy, fallback) {
      if (!dx && !dy) return fallback || 'down';
      if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
      return dy > 0 ? 'down' : 'up';
    },
    has: function (kind, id) {
      var SC = DS.SPRITE_CONFIG;
      if (!SC) return false;
      return !!specFor(kind, id);
    },
    getSheet: getSheet,
    getFrame: getFrame,
    /** Dibuja un fotograma con los pies en (sx, sy). opts: { flash: true } → silueta blanca. */
    draw: function (ctx, kind, id, anim, dir, index, sx, sy, opts) {
      var frame = getFrame(kind, id, anim, dir, index);
      if (!frame) return false;
      var dx = Math.round(sx) - frame.ax;
      var dy = Math.round(sy) - frame.ay;
      var flash = !!(opts && opts.flash);
      if (!flash && typeof ctx.drawImage === 'function') {
        var cv = ensureCanvas(frame);
        if (cv) {
          ctx.drawImage(cv, dx, dy);
          return true;
        }
      }
      var col = flash ? (DS.SPRITE_CONFIG.flash || '#ffffff') : '';
      for (var i = 0; i < frame.runs.length; i++) {
        var r = frame.runs[i];
        ctx.fillStyle = flash ? col : r.color;
        ctx.fillRect(dx + r.x, dy + r.y, r.w, r.h);
      }
      // Día 31: corona dorada de la variante élite encima del cuerpo.
      if (!flash && opts && opts.elite && frame.eliteRuns) {
        for (var e = 0; e < frame.eliteRuns.length; e++) {
          var er = frame.eliteRuns[e];
          ctx.fillStyle = er.color;
          ctx.fillRect(dx + er.x, dy + er.y, er.w, er.h);
        }
      }
      return true;
    },
    /** Construye (en diferido) las hojas del jugador y de los enemigos principales. */
    prewarm: function () {
      if (!root.document || !DS.SPRITE_CONFIG) return false;
      try {
        root.setTimeout(function () {
          var i, ids = DS.SPRITE_CONFIG.players || {}, eids = DS.SPRITE_CONFIG.enemies || {}, dids = DS.SPRITE_CONFIG.dummies || {};
          for (i in ids) if (Object.prototype.hasOwnProperty.call(ids, i)) getSheet('player', i);
          for (i in eids) if (Object.prototype.hasOwnProperty.call(eids, i)) getSheet('enemy', i);
          for (i in dids) if (Object.prototype.hasOwnProperty.call(dids, i)) getSheet('dummy', i);
        }, 0);
        return true;
      } catch (e) {
        return false;
      }
    },
    reset: function () { sheets = {}; }
  };

  DS.Sprites = Sprites;
})(typeof window !== 'undefined' ? window : globalThis);
