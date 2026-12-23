/* Gestor de escenas: registro, cambio con enter/exit y reenvío de update/render. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function SceneManager() {
    this.scenes = new Map();
    this.current = null;
    this.currentName = null;
    this.previousName = null;
  }

  SceneManager.prototype.register = function (name, scene) {
    if (!name || !scene) throw new Error('register requiere nombre y escena');
    this.scenes.set(name, scene);
    return this;
  };

  SceneManager.prototype.has = function (name) {
    return this.scenes.has(name);
  };

  SceneManager.prototype.change = function (name, params) {
    if (!this.scenes.has(name)) throw new Error('Escena desconocida: ' + name);
    if (name === this.currentName) return false;
    var next = this.scenes.get(name);
    var prev = this.current;
    if (prev && typeof prev.exit === 'function') prev.exit();
    this.previousName = this.currentName;
    this.current = next;
    this.currentName = name;
    if (typeof next.enter === 'function') next.enter(params || {});
    return true;
  };

  SceneManager.prototype.update = function (dt) {
    if (this.current && typeof this.current.update === 'function') this.current.update(dt);
  };

  SceneManager.prototype.render = function (ctx, alpha) {
    if (this.current && typeof this.current.render === 'function') this.current.render(ctx, alpha);
  };

  SceneManager.prototype.get = function (name) {
    return this.scenes.get(name) || null;
  };

  DS.SceneManager = SceneManager;
})(typeof window !== 'undefined' ? window : globalThis);
