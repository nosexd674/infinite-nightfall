/* Escalado pixel-perfect: resolución lógica fija, zoom entero por nearest-neighbor. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  /**
   * Calcula la escala CSS del canvas.
   * Escala entera cuando la ventana permite al menos 1x (pixel-perfect).
   * Si la ventana es más pequeña que la resolución lógica, usa escala fraccionaria
   * para no cortar la imagen.
   */
  function computeScale(availW, availH, logicalW, logicalH) {
    if (!(availW > 0) || !(availH > 0) || !(logicalW > 0) || !(logicalH > 0)) return 1;
    var fit = Math.min(availW / logicalW, availH / logicalH);
    if (fit < 1) return fit;
    return Math.floor(fit);
  }

  function Viewport(canvas, stage, options) {
    options = options || {};
    this.canvas = canvas;
    this.stage = stage;
    this.logicalW = options.logicalW || 384;
    this.logicalH = options.logicalH || 216;
    this.win = options.win || root;
    this.scale = 1;
    this.canvas.width = this.logicalW;
    this.canvas.height = this.logicalH;
  }

  Viewport.prototype.resize = function () {
    var availW = this.win.innerWidth || this.logicalW;
    var availH = this.win.innerHeight || this.logicalH;
    this.scale = computeScale(availW, availH, this.logicalW, this.logicalH);
    var w = Math.max(1, Math.round(this.logicalW * this.scale));
    var h = Math.max(1, Math.round(this.logicalH * this.scale));
    this.stage.style.width = w + 'px';
    this.stage.style.height = h + 'px';
    // Mantener el buffer en resolución lógica: el navegador escala con nearest-neighbor.
    if (this.canvas.width !== this.logicalW) this.canvas.width = this.logicalW;
    if (this.canvas.height !== this.logicalH) this.canvas.height = this.logicalH;
    var ctx = this.canvas.getContext('2d');
    if (ctx) ctx.imageSmoothingEnabled = false;
    return this.scale;
  };

  Viewport.computeScale = computeScale;
  DS.Viewport = Viewport;
})(typeof window !== 'undefined' ? window : globalThis);
