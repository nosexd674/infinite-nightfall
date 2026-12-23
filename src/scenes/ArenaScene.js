/* Escena de arena: suelo, muros, jugador real y cámara. Aún sin enemigos ni combate. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function ArenaScene(deps) {
    deps = deps || {};
    var CONFIG = DS.CONFIG;
    this.input = deps.input || null;
    this.camera = deps.camera || new DS.Camera({ viewW: CONFIG.logicalWidth, viewH: CONFIG.logicalHeight });
    this.player = deps.player || new DS.Player(CONFIG.player);
    this.arena = CONFIG.arena;
    this.time = 0;
  }

  ArenaScene.prototype.enter = function () {
    var a = this.arena;
    this.time = 0;
    // Las acciones attack/guard/skill/dodge/ultimate/interact ya llegan por input,
    // pero todavía no tienen efecto en el mundo (días 5 y 6).
    this.player.reset(a.width / 2, a.height / 2);
    this.camera.setWorldSize(a.width, a.height);
    this.camera.snapTo(this.player.x, this.player.y);
  };

  ArenaScene.prototype.exit = function () {};

  ArenaScene.prototype.update = function (dt) {
    this.time += dt;
    var mv = this.input ? this.input.getMoveVector() : { x: 0, y: 0 };
    this.player.update(dt, mv.x, mv.y, this.arena);
    this.camera.follow(this.player.x, this.player.y, dt);
  };

  ArenaScene.prototype.render = function (ctx) {
    var CONFIG = DS.CONFIG;
    var a = this.arena;
    var view = this.camera.getVisibleRect();
    var origin = this.camera.getOrigin();
    var tile = a.tile;

    // Fondo exterior
    ctx.fillStyle = '#07060c';
    ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);

    // Suelo embaldosado (solo las celdas visibles)
    var startCol = Math.floor(Math.max(0, view.left) / tile);
    var endCol = Math.ceil(Math.min(a.width, view.right) / tile);
    var startRow = Math.floor(Math.max(0, view.top) / tile);
    var endRow = Math.ceil(Math.min(a.height, view.bottom) / tile);
    for (var row = startRow; row < endRow; row++) {
      for (var col = startCol; col < endCol; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#1b1828' : '#181523';
        ctx.fillRect(col * tile - origin.x, row * tile - origin.y, tile, tile);
      }
    }

    // Línea de guía central para que se note el desplazamiento de la cámara
    ctx.fillStyle = '#221e33';
    var cy = Math.floor(a.height / 2) - origin.y;
    var cx = Math.floor(a.width / 2) - origin.x;
    ctx.fillRect(0, cy, CONFIG.logicalWidth, 1);
    ctx.fillRect(cx, 0, 1, CONFIG.logicalHeight);

    // Muros del borde de la arena (mismo grosor que usa la colisión del jugador)
    var w = a.wall;
    ctx.fillStyle = '#3a2f52';
    ctx.fillRect(-origin.x, -origin.y, a.width, w);
    ctx.fillRect(-origin.x, a.height - w - origin.y, a.width, w);
    ctx.fillRect(-origin.x, -origin.y, w, a.height);
    ctx.fillRect(a.width - w - origin.x, -origin.y, w, a.height);
    ctx.fillStyle = '#57457a';
    ctx.fillRect(-origin.x, -origin.y + w - 2, a.width, 2);
    ctx.fillRect(-origin.x, a.height - w - origin.y, a.width, 2);
    ctx.fillRect(-origin.x + w - 2, -origin.y, 2, a.height);
    ctx.fillRect(a.width - w - origin.x, -origin.y, 2, a.height);

    // Jugador
    this.player.draw(ctx, origin);
  };

  DS.ArenaScene = ArenaScene;
})(typeof window !== 'undefined' ? window : globalThis);
