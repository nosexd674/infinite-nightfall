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

  // --- Remapeo de teclas (día 33): DS.KeyMap ---
  // Acciones configurables desde el menú: mover (4) y habilidades (U/I/O). El resto son fijas.
  function keyDefaults() {
    if (DS.KEY_CONFIG && DS.KEY_CONFIG.defaults) return DS.KEY_CONFIG.defaults;
    return { moveUp: 'KeyW', moveDown: 'KeyS', moveLeft: 'KeyA', moveRight: 'KeyD', skill1: 'KeyU', skill2: 'KeyI', ultimate: 'KeyO' };
  }
  function remapActions() {
    var list = (DS.KEY_CONFIG && DS.KEY_CONFIG.actions) || [];
    var out = [];
    for (var i = 0; i < list.length; i++) out.push(list[i].action);
    return out.length ? out : ['moveUp', 'moveDown', 'moveLeft', 'moveRight', 'skill1', 'skill2', 'ultimate'];
  }
  function fixedLabels() {
    return (DS.KEY_CONFIG && DS.KEY_CONFIG.fixedLabels) || {};
  }
  function actionLabel(action) {
    var list = (DS.KEY_CONFIG && DS.KEY_CONFIG.actions) || [];
    for (var i = 0; i < list.length; i++) if (list[i].action === action) return list[i].label;
    var fl = fixedLabels();
    return fl[action] || action;
  }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  /** Teclas que no se pueden asignar: modificadores solos, Tab y Bloq Mayús. */
  function isBindable(code) {
    if (typeof code !== 'string' || !code) return false;
    if (/^(Shift|Control|Alt|Meta)(Left|Right)?$/.test(code)) return false;
    if (code === 'Tab' || code === 'CapsLock' || code === 'ContextMenu') return false;
    return /^[A-Z][A-Za-z0-9]*$/.test(code);
  }
  function cardCodes() {
    var out = {};
    var keys = (DS.PROGRESSION_CONFIG && DS.PROGRESSION_CONFIG.cardKeys) || [];
    for (var i = 0; i < keys.length; i++) {
      for (var j = 0; j < keys[i].length; j++) out[keys[i][j]] = 'card' + (i + 1);
    }
    return out;
  }
  /** Códigos efectivos de una acción para un mapa de controles: si la tecla es la primaria por
      defecto, se conservan también los alias por defecto (p. ej. W + flecha arriba). */
  function codesFor(action, code) {
    var base = (DS.CONFIG && DS.CONFIG.keymap) || {};
    if (code === keyDefaults()[action] && base[action]) return base[action].slice();
    return code ? [code] : [];
  }
  /** Devuelve { action: [codes] } con todas las acciones efectivas para un mapa de controles. */
  function effective(map) {
    var base = (DS.CONFIG && DS.CONFIG.keymap) || {};
    var defaults = keyDefaults();
    var rem = remapActions();
    var out = {};
    var action;
    for (action in base) {
      if (!Object.prototype.hasOwnProperty.call(base, action)) continue;
      if (rem.indexOf(action) !== -1) {
        var code = (isObj(map) && typeof map[action] === 'string' && isBindable(map[action])) ? map[action] : defaults[action];
        out[action] = codesFor(action, code);
      } else {
        out[action] = base[action].slice();
      }
    }
    return out;
  }
  function label(code) {
    var names = {
      ArrowUp: 'Flecha arriba', ArrowDown: 'Flecha abajo', ArrowLeft: 'Flecha izquierda', ArrowRight: 'Flecha derecha',
      Space: 'Espacio', Escape: 'Esc', Enter: 'Intro', NumpadEnter: 'Intro (num)', Backspace: 'Retroceso', Tab: 'Tab',
      ShiftLeft: 'Shift izq.', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl izq.', ControlRight: 'Ctrl der.',
      AltLeft: 'Alt izq.', AltRight: 'Alt der.', CapsLock: 'Bloq Mayús', Minus: '-', Equal: '=', BracketLeft: '[',
      BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.',
      Slash: '/', Insert: 'Insert', Delete: 'Supr', Home: 'Inicio', End: 'Fin', PageUp: 'Re Pág', PageDown: 'Av Pág',
      F1: 'F1', F2: 'F2', F3: 'F3', F4: 'F4', F5: 'F5', F6: 'F6', F7: 'F7', F8: 'F8', F9: 'F9', F10: 'F10', F11: 'F11', F12: 'F12'
    };
    if (typeof code !== 'string' || !code) return '';
    if (names[code]) return names[code];
    var m = /^Key([A-Z])$/.exec(code);
    if (m) return m[1];
    m = /^Digit([0-9])$/.exec(code);
    if (m) return m[1];
    m = /^Numpad([0-9])$/.exec(code);
    if (m) return 'Num ' + m[1];
    return code;
  }
  function defaults() {
    var d = keyDefaults();
    var out = {};
    var rem = remapActions();
    for (var i = 0; i < rem.length; i++) out[rem[i]] = d[rem[i]];
    return out;
  }
  /** Reservado = teclas de acciones fijas (incluidos los alias de movimiento por defecto) y
      las teclas 1/2/3 de las cartas. Devuelve { code: etiqueta }. */
  function reserved() {
    var base = (DS.CONFIG && DS.CONFIG.keymap) || {};
    var fl = fixedLabels();
    var rem = remapActions();
    var out = {};
    var action, i;
    for (action in base) {
      if (!Object.prototype.hasOwnProperty.call(base, action) || rem.indexOf(action) !== -1) continue;
      for (i = 0; i < base[action].length; i++) out[base[action][i]] = fl[action] || action;
    }
    var cards = cardCodes();
    for (action in cards) if (Object.prototype.hasOwnProperty.call(cards, action)) out[action] = fl[cards[action]] || cards[action];
    return out;
  }
  /** Sanea un mapa de controles: teclas válidas, sin modificadores solos, sin choques con
      acciones fijas ni entre acciones; lo inválido o duplicado cae al valor por defecto. */
  function sanitizeControls(raw) {
    var defaultsMap = defaults();
    var rem = remapActions();
    var fixed = reserved();
    var used = {};
    var out = {};
    var i, j;
    for (i = 0; i < rem.length; i++) {
      var action = rem[i];
      var def = defaultsMap[action];
      var code = (isObj(raw) && typeof raw[action] === 'string' && isBindable(raw[action])) ? raw[action] : def;
      var eff = codesFor(action, code);
      var clash = false;
      if (code !== def) {
        if (fixed[code]) clash = true;
        for (j = 0; j < eff.length && !clash; j++) if (used[eff[j]] || fixed[eff[j]]) clash = true;
        if (clash) { code = def; eff = codesFor(action, code); }
      }
      out[action] = code;
      for (j = 0; j < eff.length; j++) used[eff[j]] = true;
    }
    return out;
  }
  function countBadControls(raw) {
    if (raw === undefined) return 0;
    if (!isObj(raw)) return 1;
    var clean = sanitizeControls(raw);
    var rem = remapActions();
    var bad = 0;
    for (var i = 0; i < rem.length; i++) {
      var a = rem[i];
      if (!Object.prototype.hasOwnProperty.call(raw, a)) continue;
      if (raw[a] !== clean[a]) bad++;
    }
    return bad;
  }
  /** Busca si `code` ya está ocupado por otra acción (remapeable o fija o carta).
      Devuelve la etiqueta de la acción que lo usa, o null si está libre. */
  function conflict(map, action, code) {
    if (!isBindable(code)) return null;
    var eff = effective(map);
    var fl = fixedLabels();
    for (var other in eff) {
      if (!Object.prototype.hasOwnProperty.call(eff, other) || other === action) continue;
      if (eff[other].indexOf(code) !== -1) return fl[other] || actionLabel(other);
    }
    var cards = cardCodes();
    if (cards[code]) return fl[cards[code]] || actionLabel(cards[code]);
    return null;
  }
  /** Aplica un mapa de controles al InputManager: remapea las 7 acciones configurables y
      conserva intactas las fijas. Devuelve el mapa saneado aplicado. */
  function applyTo(input, map) {
    var clean = sanitizeControls(map);
    var rem = remapActions();
    if (input && typeof input.remap === 'function') {
      for (var i = 0; i < rem.length; i++) {
        var a = rem[i];
        input.remap(a, codesFor(a, clean[a]));
      }
    }
    return clean;
  }

  DS.KeyMap = {
    defaults: defaults,
    actions: remapActions,
    label: label,
    actionLabel: actionLabel,
    isBindable: isBindable,
    effective: effective,
    sanitize: sanitizeControls,
    countBad: countBadControls,
    conflict: conflict,
    applyTo: applyTo
  };

  DS.InputManager = InputManager;
})(typeof window !== 'undefined' ? window : globalThis);
