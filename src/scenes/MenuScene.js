/* Escena de menú: fondo procedural de noche (estrellas, luna, siluetas). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function MenuScene() {
    this.time = 0;
    this.stars = [];
    var seed = 1337;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    var W = (DS.CONFIG && DS.CONFIG.logicalWidth) || 384;
    var H = (DS.CONFIG && DS.CONFIG.logicalHeight) || 216;
    for (var i = 0; i < 70; i++) {
      this.stars.push({
        x: Math.floor(rand() * W),
        y: Math.floor(rand() * (H * 0.62)),
        size: rand() < 0.2 ? 2 : 1,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.6
      });
    }
  }

  MenuScene.prototype.enter = function () {
    this.time = 0;
  };

  MenuScene.prototype.exit = function () {};

  MenuScene.prototype.update = function (dt) {
    this.time += dt;
  };

  MenuScene.prototype.render = function (ctx) {
    var CONFIG = DS.CONFIG;
    var W = CONFIG.logicalWidth;
    var H = CONFIG.logicalHeight;

    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0d0b1d');
    sky.addColorStop(0.6, '#241433');
    sky.addColorStop(1, '#3a1626');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      var twinkle = 0.55 + 0.45 * Math.sin(this.time * s.speed + s.phase);
      ctx.fillStyle = 'rgba(243, 234, 217, ' + twinkle.toFixed(2) + ')';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    // Luna roja
    ctx.fillStyle = '#c8414f';
    ctx.beginPath();
    ctx.arc(300, 46, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0626f';
    ctx.beginPath();
    ctx.arc(294, 40, 15, 0, Math.PI * 2);
    ctx.fill();

    // Siluetas de montañas
    ctx.fillStyle = '#1a1024';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (var x = 0; x <= W; x += 24) {
      var h = 150 + Math.round(14 * Math.sin(x * 0.03) + 10 * Math.sin(x * 0.011 + 1.3));
      ctx.lineTo(x, h);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Siluetas de árboles
    ctx.fillStyle = '#0f0a17';
    for (var t = 0; t < W; t += 16) {
      var th = 26 + Math.round(10 * Math.sin(t * 0.21) + 6 * Math.sin(t * 0.07));
      ctx.beginPath();
      ctx.moveTo(t + 8, H - 34 - th);
      ctx.lineTo(t, H - 30);
      ctx.lineTo(t + 16, H - 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(0, H - 34, W, 34);
  };

  DS.MenuScene = MenuScene;
})(typeof window !== 'undefined' ? window : globalThis);
