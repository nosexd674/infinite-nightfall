/* Entrada de teclado y virtual (táctil) por acciones remapeables.
   Sin estado pegado: al perder foco o limpiar, se sueltan teclas y joystick. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function InputManager(target, bindings) {
    this.target = target || null;
    this.bindings = {};
    var base = (DS.CONFIG && DS.CONFIG.keymap) || {};
    var key;
    for (key in base) if (Object.prototype.hasOwnProperty.call(base, key)) this.bindings[key] = base[key].slice();
    if (bindings) {
      for (key in bindings) if (Object.prototype.hasOwnProperty.call(bindings, key)) this.bindings[key] = bindings[key].slice();
    }
    this.downCodes = new Set();
    this.pressedCodes = new Set();
    // Entrada virtual (joystick y botones táctiles).
    this.virtualDown = new Set();
    this.virtualPressed = new Set();
    this.virtualAxis = { x: 0, y: 0 };
    this._resetListeners = [];
    this._attached = false;
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this.clear.bind(this);
    if (this.target) this.attach();
  }

  InputManager.prototype.attach = function () {
    if (!this.target || this._attached) return;
    this.target.addEventListener('keydown', this._onKeyDown);
    this.target.addEventListener('keyup', this._onKeyUp);
    this.target.addEventListener('blur', this._onBlur);
    this._attached = true;
  };

  InputManager.prototype.detach = function () {
    if (!this.target || !this._attached) return;
    this.target.removeEventListener('keydown', this._onKeyDown);
    this.target.removeEventListener('keyup', this._onKeyUp);
    this.target.removeEventListener('blur', this._onBlur);
    this._attached = false;
    this.clear();
  };

  InputManager.prototype._owns = function (code) {
    var action;
    for (action in this.bindings) {
      if (Object.prototype.hasOwnProperty.call(this.bindings, action) && this.bindings[action].indexOf(code) !== -1) return true;
    }
    return false;
  };

  InputManager.prototype._handleKeyDown = function (event) {
    if (!event || !this._owns(event.code)) return;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    if (event.repeat) return;
    this.downCodes.add(event.code);
    this.pressedCodes.add(event.code);
  };

  InputManager.prototype._handleKeyUp = function (event) {
    if (!event) return;
    if (this._owns(event.code) && typeof event.preventDefault === 'function') event.preventDefault();
    this.downCodes.delete(event.code);
  };

  /** Suelta todo (teclas, acciones virtuales y joystick) y avisa a quien lo use. */
  InputManager.prototype.clear = function () {
    this.downCodes.clear();
    this.pressedCodes.clear();
    this.virtualDown.clear();
    this.virtualPressed.clear();
    this.virtualAxis.x = 0;
    this.virtualAxis.y = 0;
    for (var i = 0; i < this._resetListeners.length; i++) {
      try { this._resetListeners[i](); } catch (e) { /* un listener roto no bloquea la entrada */ }
    }
  };

  InputManager.prototype.clearPressed = function () {
    this.pressedCodes.clear();
    this.virtualPressed.clear();
  };

  InputManager.prototype.addResetListener = function (fn) {
    if (typeof fn !== 'function') return null;
    this._resetListeners.push(fn);
    return fn;
  };

  InputManager.prototype.removeResetListener = function (fn) {
    this._resetListeners = this._resetListeners.filter(function (f) { return f !== fn; });
  };

  // --- Entrada virtual (táctil) ---

  InputManager.prototype.setVirtualAxis = function (x, y) {
    x = x || 0;
    y = y || 0;
    var len = Math.sqrt(x * x + y * y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    this.virtualAxis.x = x;
    this.virtualAxis.y = y;
  };

  InputManager.prototype.getVirtualAxis = function () {
    return { x: this.virtualAxis.x, y: this.virtualAxis.y };
  };

  InputManager.prototype.pressVirtual = function (action) {
    this.virtualDown.add(action);
    this.virtualPressed.add(action);
  };

  /** Pulsación de una sola vez que no queda "mantenida" (p. ej. clic izquierdo). */
  InputManager.prototype.tapAction = function (action) {
    this.virtualPressed.add(action);
  };

  InputManager.prototype.releaseVirtual = function (action) {
    this.virtualDown.delete(action);
  };

  // --- Consulta ---

  InputManager.prototype.isActionDown = function (action) {
    if (this.virtualDown.has(action)) return true;
    var codes = this.bindings[action] || [];
    for (var i = 0; i < codes.length; i++) if (this.downCodes.has(codes[i])) return true;
    return false;
  };

  InputManager.prototype.wasActionPressed = function (action) {
    if (this.virtualPressed.has(action)) return true;
    var codes = this.bindings[action] || [];
    for (var i = 0; i < codes.length; i++) if (this.pressedCodes.has(codes[i])) return true;
    return false;
  };

  /** Devuelve true una sola vez por pulsación y la consume. */
  InputManager.prototype.consumePressed = function (action) {
    var found = this.virtualPressed.delete(action);
    var codes = this.bindings[action] || [];
    for (var i = 0; i < codes.length; i++) {
      if (this.pressedCodes.has(codes[i])) {
        this.pressedCodes.delete(codes[i]);
        found = true;
      }
    }
    return found;
  };

  InputManager.prototype.remap = function (action, codes) {
    this.bindings[action] = Array.isArray(codes) ? codes.slice() : [codes];
  };

  /** Vector de movimiento normalizado (-1..1): teclado + joystick virtual combinados. */
  InputManager.prototype.getMoveVector = function () {
    var kx = (this.isActionDown('moveRight') ? 1 : 0) - (this.isActionDown('moveLeft') ? 1 : 0);
    var ky = (this.isActionDown('moveDown') ? 1 : 0) - (this.isActionDown('moveUp') ? 1 : 0);
    if (kx !== 0 && ky !== 0) {
      var inv = 1 / Math.sqrt(2);
      kx *= inv;
      ky *= inv;
    }
    var x = kx + this.virtualAxis.x;
    var y = ky + this.virtualAxis.y;
    var len = Math.sqrt(x * x + y * y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x: x, y: y };
  };

  DS.InputManager = InputManager;
})(typeof window !== 'undefined' ? window : globalThis);
