/* Cámara top-down: sigue un objetivo con suavizado y se limita a los bordes del mundo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function clamp(v, min, max) {
    if (min > max) return (min + max) / 2;
    return v < min ? min : (v > max ? max : v);
  }

  function Camera(options) {
    options = options || {};
    this.viewW = options.viewW || 384;
    this.viewH = options.viewH || 216;
    this.worldW = options.worldW || this.viewW;
    this.worldH = options.worldH || this.viewH;
    this.smoothing = options.smoothing === undefined ? 10 : options.smoothing;
    this.x = this.worldW / 2;
    this.y = this.worldH / 2;
  }

  Camera.prototype.setWorldSize = function (w, h) {
    this.worldW = Math.max(1, w);
    this.worldH = Math.max(1, h);
    this.x = this._clampAxis(this.x, this.worldW, this.viewW);
    this.y = this._clampAxis(this.y, this.worldH, this.viewH);
  };

  Camera.prototype._clampAxis = function (value, world, view) {
    if (world <= view) return world / 2;
    return clamp(value, view / 2, world - view / 2);
  };

  Camera.prototype._desired = function (target, world, view) {
    return this._clampAxis(target, world, view);
  };

  Camera.prototype.snapTo = function (tx, ty) {
    this.x = this._desired(tx, this.worldW, this.viewW);
    this.y = this._desired(ty, this.worldH, this.viewH);
  };

  Camera.prototype.follow = function (tx, ty, dt) {
    var dx = this._desired(tx, this.worldW, this.viewW);
    var dy = this._desired(ty, this.worldH, this.viewH);
    var alpha = dt > 0 ? 1 - Math.exp(-this.smoothing * dt) : 0;
    if (alpha > 1) alpha = 1;
    this.x += (dx - this.x) * alpha;
    this.y += (dy - this.y) * alpha;
    this.x = this._desired(this.x, this.worldW, this.viewW);
    this.y = this._desired(this.y, this.worldH, this.viewH);
  };

  /** Origen entero de la vista en coordenadas del mundo (mantiene el pixel-perfect). */
  Camera.prototype.getOrigin = function () {
    return {
      x: Math.round(this.x - this.viewW / 2),
      y: Math.round(this.y - this.viewH / 2)
    };
  };

  Camera.prototype.worldToScreen = function (wx, wy) {
    var o = this.getOrigin();
    return { x: Math.round(wx) - o.x, y: Math.round(wy) - o.y };
  };

  Camera.prototype.getVisibleRect = function () {
    var o = this.getOrigin();
    return { left: o.x, top: o.y, right: o.x + this.viewW, bottom: o.y + this.viewH };
  };

  Camera.clamp = clamp;
  DS.Camera = Camera;
})(typeof window !== 'undefined' ? window : globalThis);
