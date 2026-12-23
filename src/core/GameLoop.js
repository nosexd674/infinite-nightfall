/* Bucle principal: simulación con timestep fijo y render desacoplado. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function defaultNow() {
    if (root.performance && typeof root.performance.now === 'function') return root.performance.now();
    return Date.now();
  }

  function GameLoop(options) {
    options = options || {};
    this.update = options.update;
    this.render = options.render;
    this.step = options.step || 1 / 60;
    this.maxFrameTime = options.maxFrameTime || 0.25;
    this.maxUpdatesPerFrame = options.maxUpdatesPerFrame || 5;
    this.now = options.now || defaultNow;
    this.requestFrame = options.requestFrame || null;
    this.cancelFrame = options.cancelFrame || null;

    this.running = false;
    this.paused = false;
    this._last = 0;
    this._accumulator = 0;
    this._rafId = null;
    this._fpsFrames = 0;
    this._fpsElapsed = 0;
    this.stats = { fps: 0, updateMs: 0, renderMs: 0, steps: 0, frameTime: 0 };
    this._frame = this._frame.bind(this);
  }

  GameLoop.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this._last = this.now();
    this._accumulator = 0;
    this._fpsFrames = 0;
    this._fpsElapsed = 0;
    this._schedule();
  };

  GameLoop.prototype.stop = function () {
    this.running = false;
    if (this._rafId !== null) {
      if (this.cancelFrame) this.cancelFrame(this._rafId);
      else if (root.cancelAnimationFrame) root.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  };

  GameLoop.prototype.setPaused = function (paused) {
    this.paused = !!paused;
    if (this.paused) this._accumulator = 0;
  };

  GameLoop.prototype._schedule = function () {
    if (!this.running) return;
    // Sin requestAnimationFrame (por ejemplo, en Node) no se agenda nada:
    // el consumidor debe llamar a tick() a mano.
    if (this.requestFrame) {
      this._rafId = this.requestFrame(this._frame);
    } else if (typeof root.requestAnimationFrame === 'function') {
      this._rafId = root.requestAnimationFrame(this._frame);
    }
  };

  GameLoop.prototype._frame = function (timestamp) {
    if (!this.running) return;
    this.tick(timestamp);
    this._schedule();
  };

  /**
   * Avanza un frame. Devuelve el número de updates ejecutados.
   * Se puede llamar a mano (pruebas o depuración) con un timestamp en ms.
   */
  GameLoop.prototype.tick = function (timestamp) {
    if (!this.running) return 0;
    var now = timestamp === undefined ? this.now() : timestamp;
    var frameTime = (now - this._last) / 1000;
    if (!(frameTime > 0)) frameTime = 0;
    this._last = now;
    if (frameTime > this.maxFrameTime) frameTime = this.maxFrameTime;

    this._fpsFrames++;
    this._fpsElapsed += frameTime;
    if (this._fpsElapsed >= 0.5) {
      this.stats.fps = Math.round(this._fpsFrames / this._fpsElapsed);
      this._fpsFrames = 0;
      this._fpsElapsed = 0;
    }

    var steps = 0;
    if (!this.paused) {
      this._accumulator += frameTime;
      while (this._accumulator >= this.step && steps < this.maxUpdatesPerFrame) {
        var t0 = this.now();
        this.update(this.step);
        this.stats.updateMs = this.now() - t0;
        this._accumulator -= this.step;
        steps++;
      }
      // Si se agotó el presupuesto de updates, se descarta el atraso para evitar espiral de muerte.
      if (steps === this.maxUpdatesPerFrame && this._accumulator >= this.step) {
        this._accumulator = 0;
      }
    } else {
      this._accumulator = 0;
    }

    var alpha = this.paused ? 0 : this._accumulator / this.step;
    var r0 = this.now();
    this.render(alpha, frameTime);
    this.stats.renderMs = this.now() - r0;
    this.stats.steps = steps;
    this.stats.frameTime = frameTime;
    return steps;
  };

  DS.GameLoop = GameLoop;
})(typeof window !== 'undefined' ? window : globalThis);
