/* Jugador: movimiento top-down con aceleración, frenado y colisión con muros.
   La hitbox (caja 2*halfW x 2*halfH) es la misma que se usará en combate (día 5). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function approach(current, target, maxDelta) {
    var d = target - current;
    if (d > maxDelta) return current + maxDelta;
    if (d < -maxDelta) return current - maxDelta;
    return target;
  }

  function Player(options) {
    options = options || {};
    var cfg = (DS.CONFIG && DS.CONFIG.player) || {};
    this.halfW = options.halfW !== undefined ? options.halfW : (cfg.halfW || 5);
    this.halfH = options.halfH !== undefined ? options.halfH : (cfg.halfH || 6);
    this.maxSpeed = options.maxSpeed !== undefined ? options.maxSpeed : (cfg.maxSpeed || 120);
    this.accel = options.accel !== undefined ? options.accel : (cfg.accel || 1100);
    this.decel = options.decel !== undefined ? options.decel : (cfg.decel || 1500);
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = 'down';
    this.facingVector = { x: 0, y: 1 };
    this.moving = false;
    this.walkPhase = 0;
    this.characterId = options.character || 'tanjiro'; // personaje dibujado (día 16)
  }

  /** Coloca al jugador en un punto (por defecto, el centro de la arena) y limpia la velocidad. */
  Player.prototype.reset = function (x, y) {
    var arena = (DS.CONFIG && DS.CONFIG.arena) || { width: 768, height: 432 };
    this.x = x !== undefined ? x : arena.width / 2;
    this.y = y !== undefined ? y : arena.height / 2;
    this.vx = 0;
    this.vy = 0;
    this.facing = 'down';
    this.facingVector = { x: 0, y: 1 };
    this.moving = false;
    this.walkPhase = 0;
  };

  Player.prototype.getHitbox = function () {
    return { x: this.x - this.halfW, y: this.y - this.halfH, w: this.halfW * 2, h: this.halfH * 2 };
  };

  /** Orientación cardinal a partir de una dirección (manda el eje dominante). */
  Player.prototype.face = function (dx, dy) {
    if (!dx && !dy) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.facing = dx > 0 ? 'right' : 'left';
      this.facingVector = { x: dx > 0 ? 1 : -1, y: 0 };
    } else {
      this.facing = dy > 0 ? 'down' : 'up';
      this.facingVector = { x: 0, y: dy > 0 ? 1 : -1 };
    }
  };

  Player.prototype.getSpeed = function () {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  };

  /**
   * Avanza la simulación un paso fijo.
   * moveX/moveY: vector de intención (se normaliza si supera longitud 1).
   * arena: { width, height, wall } con los muros en el borde.
   * lockFacing: true = no cambiar de orientación (atacando o esquivando).
   * dash: si se pasa { x, y } (px/s), el jugador se mueve a esa velocidad fija sin inercia
   *       (lo usa la esquiva).
   */
  Player.prototype.update = function (dt, moveX, moveY, arena, lockFacing, dash) {
    if (!arena) arena = (DS.CONFIG && DS.CONFIG.arena) || { width: 768, height: 432, wall: 12 };
    moveX = moveX || 0;
    moveY = moveY || 0;

    if (dash) {
      // Esquiva: velocidad fija en la dirección del desplazamiento, sin aceleración.
      this.vx = dash.x || 0;
      this.vy = dash.y || 0;
    } else {
      var len = Math.sqrt(moveX * moveX + moveY * moveY);
      var hasInput = len > 0.001;
      if (len > 1) {
        moveX /= len;
        moveY /= len;
      }

      // Aceleración hacia la velocidad objetivo; frenado cuando no hay intención.
      var targetVx = hasInput ? moveX * this.maxSpeed : 0;
      var targetVy = hasInput ? moveY * this.maxSpeed : 0;
      var rate = (hasInput ? this.accel : this.decel) * dt;
      this.vx = approach(this.vx, targetVx, rate);
      this.vy = approach(this.vy, targetVy, rate);
      if (Math.abs(this.vx) < 0.001) this.vx = 0;
      if (Math.abs(this.vy) < 0.001) this.vy = 0;

      // Orientación: manda el eje dominante de la intención (se bloquea mientras ataca o esquiva).
      if (hasInput && !lockFacing) this.face(moveX, moveY);
    }

    // Integración y colisión con los muros, eje por eje:
    // al topar en un eje se anula su velocidad y el otro eje sigue deslizando.
    var wall = arena.wall || 0;
    var minX = wall + this.halfW;
    var maxX = arena.width - wall - this.halfW;
    var minY = wall + this.halfH;
    var maxY = arena.height - wall - this.halfH;

    var nx = this.x + this.vx * dt;
    if (nx < minX) {
      nx = minX;
      if (this.vx < 0) this.vx = 0;
    } else if (nx > maxX) {
      nx = maxX;
      if (this.vx > 0) this.vx = 0;
    }
    this.x = nx;

    var ny = this.y + this.vy * dt;
    if (ny < minY) {
      ny = minY;
      if (this.vy < 0) this.vy = 0;
    } else if (ny > maxY) {
      ny = maxY;
      if (this.vy > 0) this.vy = 0;
    }
    this.y = ny;

    var speed = this.getSpeed();
    this.moving = speed > 5;
    if (this.moving) this.walkPhase += speed * dt * 0.06;
    else this.walkPhase = 0;
  };

  /** Dibuja el placeholder provisional (arte original, primitivas de Canvas). Día 16: el cuerpo,
      el pelo y el arma cambian según el personaje (Tanjiro, Zenitsu o Inosuke). */
  Player.prototype.draw = function (ctx, origin) {
    var sx = Math.round(this.x) - origin.x;
    var sy = Math.round(this.y) - origin.y;
    var id = this.characterId || 'tanjiro';

    // Sombra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(sx - this.halfW, sy + this.halfH - 1, this.halfW * 2, 2);

    var bob = this.moving && Math.floor(this.walkPhase) % 2 === 1 ? 1 : 0;
    var top = sy - this.halfH - bob;

    if (id === 'zenitsu') {
      // Zenitsu: haori amarillo anaranjado con triángulos blancos, pelo amarillo con puntas.
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(sx - 5, top + 4, 10, 8);
      ctx.fillStyle = '#f7e6c4';
      ctx.fillRect(sx - 4, top + 5, 2, 2);
      ctx.fillRect(sx + 1, top + 8, 2, 2);
      ctx.fillRect(sx - 4, top + 9, 2, 2);
      ctx.fillStyle = '#8e5a1f';
      ctx.fillRect(sx - 5, top + 9, 10, 1);
      ctx.fillStyle = '#f0c8a0';
      ctx.fillRect(sx - 3, top - 2, 6, 6);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(sx - 4, top - 3, 8, 3);
      ctx.fillStyle = '#c97a2b';
      ctx.fillRect(sx - 4, top, 1, 3);
      ctx.fillRect(sx + 3, top, 1, 3);
    } else if (id === 'inosuke') {
      // Inosuke: torso desnudo, pantalón de piel oscuro, máscara de jabalí y dos espadas.
      ctx.fillStyle = '#e8b58c';
      ctx.fillRect(sx - 5, top + 4, 10, 5);
      ctx.fillStyle = '#2e3350';
      ctx.fillRect(sx - 5, top + 9, 10, 4);
      ctx.fillStyle = '#4a5178';
      ctx.fillRect(sx - 5, top + 9, 10, 1);
      // Dos espadas cruzadas a la espalda (asoman a los lados).
      ctx.fillStyle = '#aab4c8';
      ctx.fillRect(sx - 8, top + 3, 3, 1);
      ctx.fillRect(sx + 5, top + 3, 3, 1);
      ctx.fillRect(sx - 8, top + 12, 3, 1);
      ctx.fillRect(sx + 5, top + 12, 3, 1);
      // Máscara de jabalí: gris azulada con orejas y hocico.
      ctx.fillStyle = '#8d9bbd';
      ctx.fillRect(sx - 4, top - 3, 8, 7);
      ctx.fillStyle = '#6c79a0';
      ctx.fillRect(sx - 5, top - 4, 2, 2);
      ctx.fillRect(sx + 3, top - 4, 2, 2);
      ctx.fillStyle = '#e8b0a0';
      ctx.fillRect(sx - 2, top + 2, 4, 2);
      ctx.fillStyle = '#3b2a2a';
      ctx.fillRect(sx - 1, top + 1, 1, 1);
      ctx.fillRect(sx + 1, top + 1, 1, 1);
    } else {
      // Tanjiro: haori verde a cuadros y pelo castaño rojizo.
      ctx.fillStyle = '#2f7a5f';
      ctx.fillRect(sx - 5, top + 4, 10, 8);
      ctx.fillStyle = '#3d9a78';
      ctx.fillRect(sx - 5, top + 4, 5, 4);
      ctx.fillRect(sx, top + 8, 5, 4);
      ctx.fillStyle = '#1c2a3a';
      ctx.fillRect(sx - 5, top + 9, 10, 1);
      ctx.fillStyle = '#f0c8a0';
      ctx.fillRect(sx - 3, top - 2, 6, 6);
      ctx.fillStyle = '#3a1c1c';
      ctx.fillRect(sx - 4, top - 3, 8, 3);
      ctx.fillRect(sx - 4, top, 1, 3);
      ctx.fillRect(sx + 3, top, 1, 3);
    }

    // Ojos según la orientación (Inosuke lleva máscara: ya tiene sus ojos).
    if (id !== 'inosuke') {
      ctx.fillStyle = '#1b1420';
      if (this.facing === 'down') {
        ctx.fillRect(sx - 2, top + 1, 1, 1);
        ctx.fillRect(sx + 1, top + 1, 1, 1);
      } else if (this.facing === 'left') {
        ctx.fillRect(sx - 3, top + 1, 1, 1);
      } else if (this.facing === 'right') {
        ctx.fillRect(sx + 2, top + 1, 1, 1);
      }
    }
  };

  DS.Player = Player;
})(typeof window !== 'undefined' ? window : globalThis);
