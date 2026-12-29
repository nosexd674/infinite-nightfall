/* Controles táctiles: joystick virtual flotante (franja izquierda inferior) y
   huecos de botones (A, PES, H1, H2, ESQ, GRD, ULT) a la derecha.
   Solo se muestran en pantallas táctiles (o si TOUCH_CONFIG.forceShow = true). */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var SCALE_MIN = 0.75;
  var SCALE_MAX = 1.25;

  /**
   * Convierte el desplazamiento del dedo respecto a la base en vector de movimiento.
   * Devuelve {x, y} (longitud 0..1) y el desplazamiento visual del pomo (knobX, knobY).
   */
  function computeVector(dx, dy, radius, deadzone) {
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (!(radius > 0) || dist < 1e-6) return { x: 0, y: 0, knobX: 0, knobY: 0 };
    var clamped = Math.min(dist, radius);
    var nx = dx / dist;
    var ny = dy / dist;
    var dz = Math.max(0, Math.min(deadzone || 0, radius * 0.95));
    var mag = 0;
    if (dist > dz) mag = Math.min(1, (dist - dz) / (radius - dz));
    return { x: nx * mag, y: ny * mag, knobX: nx * clamped, knobY: ny * clamped };
  }

  function clampScale(s) {
    if (!(s > 0)) return 1;
    return Math.max(SCALE_MIN, Math.min(SCALE_MAX, s));
  }

  function TouchControls(options) {
    options = options || {};
    this.input = options.input || null;
    this.stage = options.stage || null;
    this.doc = options.doc || root.document || null;
    this.win = options.win || root;
    this.config = options.config || DS.TOUCH_CONFIG || {};
    this.userScale = clampScale(options.scale);
    this.els = null;
    this.buttonEls = {};
    this.supported = false;
    this.active = false;
    this.joyId = null;
    this.base = null;
    this.knobOffset = { x: 0, y: 0 };
    this._scalePx = 1;
    this._listeners = [];
    this._resetFn = null;
  }

  TouchControls.computeVector = computeVector;
  TouchControls.clampScale = clampScale;

  TouchControls.prototype.detectTouch = function () {
    var win = this.win;
    if (this.config.forceShow) return true;
    try {
      if ('ontouchstart' in win) return true;
      if (win.navigator && win.navigator.maxTouchPoints > 0) return true;
      if (typeof win.matchMedia === 'function' && win.matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) { /* entorno sin estas APIs */ }
    return false;
  };

  TouchControls.prototype.init = function () {
    var doc = this.doc;
    if (!doc || !this.stage) return false;
    var els = {
      root: doc.getElementById('touch-controls'),
      zone: doc.getElementById('touch-zone'),
      base: doc.getElementById('touch-joy-base'),
      knob: doc.getElementById('touch-joy-knob'),
      buttons: doc.getElementById('touch-buttons')
    };
    if (!els.root || !els.zone || !els.base || !els.knob || !els.buttons) return false;
    this.els = els;
    this.supported = this.detectTouch();
    this._buildButtons();
    this._bind();
    this.layout();
    this._updateVisibility();
    return true;
  };

  TouchControls.prototype._buildButtons = function () {
    var self = this;
    var buttons = this.config.buttons || [];
    buttons.forEach(function (cfg) {
      var el = self.doc.createElement('button');
      el.type = 'button';
      el.className = 'touch-btn';
      el.setAttribute('data-action', cfg.action);
      el.setAttribute('aria-label', cfg.aria || cfg.label);
      el.setAttribute('tabindex', '-1');
      el.textContent = cfg.label;
      self.els.buttons.appendChild(el);
      self.buttonEls[cfg.action] = el;
    });
  };

  TouchControls.prototype._listen = function (el, type, fn, opts) {
    if (!el || typeof el.addEventListener !== 'function') return;
    el.addEventListener(type, fn, opts || false);
    this._listeners.push([el, type, fn, opts || false]);
  };

  TouchControls.prototype._bind = function () {
    var self = this;
    var els = this.els;

    function zoneDown(e) { self._zoneDown(e); }
    function zoneMove(e) { self._zoneMove(e); }
    function zoneUp(e) { self._zoneUp(e); }
    function noMenu(e) { if (e && e.preventDefault) e.preventDefault(); }

    this._listen(els.zone, 'pointerdown', zoneDown);
    this._listen(els.zone, 'pointermove', zoneMove);
    this._listen(els.zone, 'pointerup', zoneUp);
    this._listen(els.zone, 'pointercancel', zoneUp);
    this._listen(els.zone, 'lostpointercapture', zoneUp);
    this._listen(els.zone, 'contextmenu', noMenu);

    Object.keys(this.buttonEls).forEach(function (action) {
      var el = self.buttonEls[action];
      self._listen(el, 'pointerdown', function (e) { self._buttonDown(e, action, el); });
      self._listen(el, 'pointerup', function (e) { self._buttonUp(e, action, el); });
      self._listen(el, 'pointercancel', function (e) { self._buttonUp(e, action, el); });
      self._listen(el, 'lostpointercapture', function (e) { self._buttonUp(e, action, el); });
      self._listen(el, 'contextmenu', noMenu);
    });

    // Cualquier toque real en la pantalla activa los controles táctiles.
    this._listen(this.win, 'pointerdown', function (e) {
      if (e && (e.pointerType === 'touch' || e.pointerType === 'pen')) self.enable();
    }, true);
    this._listen(this.win, 'blur', function () { self.reset(); });
    this._listen(this.win, 'resize', function () { self.layout(); });

    if (this.input && typeof this.input.addResetListener === 'function') {
      this._resetFn = this.input.addResetListener(function () { self.reset(); });
    }
  };

  TouchControls.prototype._logicalSize = function () {
    var c = DS.CONFIG || {};
    return { w: c.logicalWidth || 384, h: c.logicalHeight || 216 };
  };

  /** Convierte coordenadas de pantalla (clientX/Y) a píxeles lógicos de la vista. */
  TouchControls.prototype._toLogical = function (clientX, clientY) {
    var rect = this.stage.getBoundingClientRect();
    var size = this._logicalSize();
    var sx = rect.width > 0 ? size.w / rect.width : 1;
    var sy = rect.height > 0 ? size.h / rect.height : 1;
    return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
  };

  /** Recoloca joystick y botones según el tamaño actual de la etapa y la configuración. */
  /** Tamaño elegido por el usuario (día 33): 0.75..1.25. Multiplica botones y joystick. */
  TouchControls.prototype.setScale = function (scale) {
    var s = Number(scale);
    this.userScale = clampScale(isFinite(s) && s > 0 ? s : 1);
    this.layout();
    return this.userScale;
  };

  /** Escala efectiva de los botones (config * tamaño elegido), siempre dentro de 0.75..1.25. */
  TouchControls.prototype._buttonScale = function () {
    return clampScale(clampScale(this.config.scale) * this.userScale);
  };

  /** Joystick efectivo con el tamaño elegido aplicado. */
  TouchControls.prototype._joy = function () {
    var j = this.config.joystick || { radius: 32, knobRadius: 13, deadzone: 6, restX: 62, restY: 168 };
    var s = this.userScale;
    return { radius: j.radius * s, knobRadius: j.knobRadius * s, deadzone: j.deadzone, restX: j.restX, restY: j.restY };
  };

  TouchControls.prototype.layout = function () {
    var els = this.els;
    if (!els) return;
    var size = this._logicalSize();
    var cfg = this.config;
    var pw = this.stage.clientWidth || size.w;
    var ph = this.stage.clientHeight || size.h;
    this._scalePx = pw / size.w;

    els.root.style.setProperty('--touch-opacity', String(typeof cfg.opacity === 'number' ? cfg.opacity : 0.8));

    var zone = cfg.zone || { widthRatio: 0.46, heightRatio: 0.72 };
    els.zone.style.width = Math.round(zone.widthRatio * pw) + 'px';
    els.zone.style.height = Math.round(zone.heightRatio * ph) + 'px';

    var j = this._joy();
    var baseD = Math.max(2, Math.round(2 * j.radius * this._scalePx));
    var knobD = Math.max(2, Math.round(2 * j.knobRadius * this._scalePx));
    els.base.style.width = baseD + 'px';
    els.base.style.height = baseD + 'px';
    els.knob.style.width = knobD + 'px';
    els.knob.style.height = knobD + 'px';

    var bScale = this._buttonScale();
    var buttons = cfg.buttons || [];
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var el = this.buttonEls[b.action];
      if (!el) continue;
      var d = b.size * bScale;
      el.style.width = Math.round(d * this._scalePx) + 'px';
      el.style.height = Math.round(d * this._scalePx) + 'px';
      el.style.left = Math.round((b.x - d / 2) * this._scalePx) + 'px';
      el.style.top = Math.round((b.y - d / 2) * this._scalePx) + 'px';
      el.style.fontSize = Math.max(9, Math.round(d * 0.28 * this._scalePx)) + 'px';
    }

    this._placeJoy(this.base || this._restPosition());
  };

  TouchControls.prototype._restPosition = function () {
    var j = this.config.joystick || { restX: 62, restY: 168 };
    return { x: j.restX, y: j.restY };
  };

  TouchControls.prototype._placeJoy = function (pos) {
    var els = this.els;
    if (!els) return;
    var j = this._joy();
    var s = this._scalePx;
    els.base.style.left = Math.round((pos.x - j.radius) * s) + 'px';
    els.base.style.top = Math.round((pos.y - j.radius) * s) + 'px';
    els.knob.style.left = Math.round((j.radius - j.knobRadius + this.knobOffset.x) * s) + 'px';
    els.knob.style.top = Math.round((j.radius - j.knobRadius + this.knobOffset.y) * s) + 'px';
  };

  TouchControls.prototype._updateVector = function (p) {
    var j = this._joy();
    var v = computeVector(p.x - this.base.x, p.y - this.base.y, j.radius, j.deadzone);
    this.knobOffset = { x: v.knobX, y: v.knobY };
    if (this.input) this.input.setVirtualAxis(v.x, v.y);
    this._placeJoy(this.base);
  };

  TouchControls.prototype._zoneDown = function (e) {
    if (!this.supported || !this.active || !this.els) return;
    if (this.joyId !== null) return; // ya hay un dedo en el joystick
    if (typeof e.preventDefault === 'function') e.preventDefault();
    var p = this._toLogical(e.clientX, e.clientY);
    var j = this._joy();
    var size = this._logicalSize();
    // La base aparece bajo el dedo, pero siempre entera dentro de la pantalla.
    this.base = {
      x: Math.max(j.radius, Math.min(size.w - j.radius, p.x)),
      y: Math.max(j.radius, Math.min(size.h - j.radius, p.y))
    };
    this.joyId = e.pointerId;
    this.knobOffset = { x: 0, y: 0 };
    this.els.base.classList.add('is-active');
    try { if (this.els.zone.setPointerCapture) this.els.zone.setPointerCapture(e.pointerId); } catch (err) { /* puntero sintético */ }
    this._updateVector(p);
  };

  TouchControls.prototype._zoneMove = function (e) {
    if (this.joyId === null || e.pointerId !== this.joyId || !this.base) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    this._updateVector(this._toLogical(e.clientX, e.clientY));
  };

  TouchControls.prototype._zoneUp = function (e) {
    if (this.joyId === null) return;
    if (e && e.pointerId !== undefined && e.pointerId !== this.joyId) return;
    this.joyId = null;
    this.base = null;
    this.knobOffset = { x: 0, y: 0 };
    if (this.els) {
      this.els.base.classList.remove('is-active');
      try {
        if (e && this.els.zone.releasePointerCapture && this.els.zone.hasPointerCapture && this.els.zone.hasPointerCapture(e.pointerId)) {
          this.els.zone.releasePointerCapture(e.pointerId);
        }
      } catch (err) { /* puntero ya liberado */ }
      this._placeJoy(this._restPosition());
    }
    if (this.input) this.input.setVirtualAxis(0, 0);
  };

  TouchControls.prototype._buttonDown = function (e, action, el) {
    if (!this.supported || !this.active) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    el.classList.add('is-pressed');
    try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (err) { /* puntero sintético */ }
    if (this.input) this.input.pressVirtual(action);
  };

  TouchControls.prototype._buttonUp = function (e, action, el) {
    el.classList.remove('is-pressed');
    if (this.input) this.input.releaseVirtual(action);
    try {
      if (el.releasePointerCapture && el.hasPointerCapture && e && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    } catch (err) { /* puntero ya liberado */ }
  };

  /** Suelta joystick y botones (al pausar, perder foco o salir de la arena). */
  TouchControls.prototype.reset = function () {
    this.joyId = null;
    this.base = null;
    this.knobOffset = { x: 0, y: 0 };
    if (!this.els) return;
    this.els.base.classList.remove('is-active');
    for (var action in this.buttonEls) {
      if (Object.prototype.hasOwnProperty.call(this.buttonEls, action)) this.buttonEls[action].classList.remove('is-pressed');
    }
    this._placeJoy(this._restPosition());
  };

  TouchControls.prototype.enable = function () {
    if (this.supported) return;
    this.supported = true;
    this._updateVisibility();
  };

  TouchControls.prototype.setActive = function (active) {
    this.active = !!active;
    if (!this.active) this.reset();
    this._updateVisibility();
  };

  TouchControls.prototype._updateVisibility = function () {
    if (!this.els) return;
    var show = this.supported && this.active;
    if (this.doc && this.doc.body) this.doc.body.classList.toggle('touch-on', show);
    this.els.root.setAttribute('aria-hidden', String(!show));
  };

  TouchControls.prototype.isVisible = function () {
    return this.supported && this.active;
  };

  TouchControls.prototype.destroy = function () {
    for (var i = 0; i < this._listeners.length; i++) {
      var l = this._listeners[i];
      if (l[0] && typeof l[0].removeEventListener === 'function') l[0].removeEventListener(l[1], l[2], l[3]);
    }
    this._listeners = [];
    if (this.input && this._resetFn && typeof this.input.removeResetListener === 'function') {
      this.input.removeResetListener(this._resetFn);
    }
    this._resetFn = null;
    if (this.doc && this.doc.body) this.doc.body.classList.remove('touch-on');
  };

  DS.TouchControls = TouchControls;
})(typeof window !== 'undefined' ? window : globalThis);
