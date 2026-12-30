/* Guardado local versionado (día 22): carga, migración, saneado y escritura en localStorage.
   Sin red. Se carga después de ModeRecords.js y audioConfig.js (necesita DS.ModeRecords,
   DS.ModeConfig, DS.Characters, DS.Arena, DS.CHARACTER_CONFIG/DS.ARENA_CONFIG y
   DS.AUDIO_CONFIG). Día 24: versión 2 del formato, con los ajustes de audio (`audio`).
   Día 28: la v2 añade el campo opcional `ux` (accesibilidad: `highContrast`), saneado con valores
   por defecto si falta o es inválido; los guardados v2 sin `ux` siguen siendo válidos ('ok').
   Día 33: versión 3 del formato: añade `controls` (remapeo de mover y U/I/O) y amplía `ux` con
   `touchSize` (tamaño de los controles táctiles). La migración v2 → v3 conserva récords,
   selección, desbloqueos, audio y ux, y añade `controls` por defecto.
   Día 35: `ux` añade `quality` (perfil de calidad visual: 'high' | 'medium') sin subir la versión
   del formato: un guardado v3 anterior sin `quality` sigue siendo válido y se completa con 'high'.

   Principios:
   - Nunca lanza: todo (acceso a localStorage, JSON.parse, escritura, cuota llena, almacenamiento
     bloqueado o ausente) va en try/catch y devuelve un estado válido o `false`.
   - `load(storage)` devuelve { state, status, notice, dropped, migrated } con status:
       'empty'       no había guardado (primera vez): valores por defecto, sin aviso
       'ok'          guardado v3 válido
       'migrated'    guardado de una versión anterior (v0, v1 o v2) migrado a la v3 (aviso)
       'repaired'    guardado v2 con partes inválidas descartadas (aviso)
       'corrupt'     texto no JSON o forma imposible: valores por defecto (aviso)
       'future'      versión mayor que la actual: valores por defecto (aviso)
       'unavailable' no hay almacenamiento o está bloqueado: valores por defecto (aviso)
   - `save(state, storage)` sanea, pone `version` al día y escribe; devuelve true o false.
   - `storage` es opcional (objeto con getItem/setItem); si no se pasa, se usa root.localStorage.
     Los tests inyectan un almacén falso (normal, lleno o bloqueado).
   - Un récord inválido o viejo incompleto se descarta al cargar (DS.ModeRecords.cleanStore):
     nunca se compara con uno nuevo ni puede superarlo. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function cfg() { return DS.SAVE_CONFIG || { key: 'infinite-nightfall.save', version: 1, notices: {} }; }
  function notice(name, fallback) {
    var n = cfg().notices || {};
    return n[name] || fallback || '';
  }
  function currentVersion() { return cfg().version || 1; }

  function defaultMode() {
    return (DS.ModeConfig && DS.ModeConfig.defaultId) ? DS.ModeConfig.defaultId() : 'survival';
  }
  function defaultCharacter() {
    return (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.defaultId) || 'tanjiro';
  }
  function defaultArena() {
    return (DS.Arena && DS.Arena.defaultId) ? DS.Arena.defaultId() : 'patio';
  }

  /** Desbloqueos: hoy el juego no tiene contenido bloqueado (3 personajes y 2 arenas
      disponibles desde el principio, D-098). Se guardan los ids existentes. */
  function allUnlocks() {
    var chars = (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.order) ? DS.CHARACTER_CONFIG.order.slice() : [];
    var arenas = (DS.ARENA_CONFIG && DS.ARENA_CONFIG.order) ? DS.ARENA_CONFIG.order.slice() : [];
    return { characters: chars, arenas: arenas };
  }

  /** Ajustes de audio por defecto (día 24): volumen de música y efectos (0..1) y silencio. */
  function defaultAudio() {
    var d = (DS.AUDIO_CONFIG && DS.AUDIO_CONFIG.defaults) || { music: 0.6, sfx: 0.8, muted: false };
    return { music: d.music, sfx: d.sfx, muted: !!d.muted };
  }

  /** Ajustes de accesibilidad por defecto (día 28; día 33 añade el tamaño táctil): contraste
      alto apagado y controles táctiles de tamaño normal. */
  function defaultUx() {
    return { highContrast: false, touchSize: 'normal', quality: 'high' };
  }

  /** Tamaños táctiles válidos (día 33): claves de DS.TOUCH_CONFIG.sizes. */
  function validTouchSize(v) {
    var sizes = (DS.TOUCH_CONFIG && DS.TOUCH_CONFIG.sizes) || { small: 0.85, normal: 1, large: 1.2 };
    return typeof v === 'string' && hasOwn(sizes, v);
  }

  /** Perfiles de calidad visual válidos (día 35): claves de DS.QUALITY_CONFIG.profiles. */
  function validQuality(v) {
    var defs = (DS.QUALITY_CONFIG && DS.QUALITY_CONFIG.profiles) || { high: 1, medium: 1 };
    return typeof v === 'string' && hasOwn(defs, v);
  }

  /** Remapeo de teclas por defecto (día 33): mover + habilidades U/I/O. */
  function defaultControls() {
    if (DS.KeyMap && DS.KeyMap.defaults) return DS.KeyMap.defaults();
    return { moveUp: 'KeyW', moveDown: 'KeyS', moveLeft: 'KeyA', moveRight: 'KeyD', skill1: 'KeyU', skill2: 'KeyI', ultimate: 'KeyO' };
  }

  /** Sanea el remapeo de teclas (día 33): teclas válidas y sin choques; si no, por defecto. */
  function sanitizeControls(controls) {
    if (DS.KeyMap && DS.KeyMap.sanitize) return DS.KeyMap.sanitize(controls);
    var out = defaultControls();
    if (isObj(controls)) {
      var k;
      for (k in out) if (hasOwn(out, k) && typeof controls[k] === 'string' && controls[k]) out[k] = controls[k];
    }
    return out;
  }

  function countBadControls(controls) {
    if (controls === undefined) return 0;
    if (DS.KeyMap && DS.KeyMap.countBad) return DS.KeyMap.countBad(controls);
    return isObj(controls) ? 0 : 1;
  }

  function defaultState() {
    return {
      version: currentVersion(),
      records: {},
      selection: { mode: defaultMode(), character: defaultCharacter(), arena: defaultArena() },
      unlocks: allUnlocks(),
      audio: defaultAudio(),
      ux: defaultUx(),
      controls: defaultControls()
    };
  }

  function validMode(id) {
    if (DS.ModeConfig && DS.ModeConfig.has) return DS.ModeConfig.has(id);
    return typeof id === 'string' && id.length > 0;
  }
  function validCharacter(id) {
    if (DS.Characters && DS.Characters.has) return DS.Characters.has(id);
    return !!(DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.order && DS.CHARACTER_CONFIG.order.indexOf(id) !== -1);
  }
  function validArena(id) {
    if (DS.Arena && DS.Arena.has) return DS.Arena.has(id);
    return !!(DS.ARENA_CONFIG && DS.ARENA_CONFIG.order && DS.ARENA_CONFIG.order.indexOf(id) !== -1);
  }

  /** Sanea la selección (ajustes): ids desconocidos caen a los valores por defecto. */
  function validStyle(characterId, styleId) {
    return !!(DS.Characters && DS.Characters.styleFor && DS.Characters.styleFor(characterId, styleId));
  }
  function sanitizeSelection(sel) {
    var out = { mode: defaultMode(), character: defaultCharacter(), arena: defaultArena() };
    if (!isObj(sel)) return out;
    if (validMode(sel.mode)) out.mode = sel.mode;
    if (validCharacter(sel.character)) out.character = sel.character;
    if (validArena(sel.arena)) out.arena = sel.arena;
    if (typeof sel.style === 'string' && validStyle(out.character, sel.style)) out.style = sel.style;
    return out;
  }

  function countBadSelection(sel) {
    if (sel === undefined) return 0; // guardado sin selección: se completan los valores por defecto
    if (!isObj(sel)) return 3;
    var bad = 0;
    if (sel.mode !== undefined && !validMode(sel.mode)) bad++;
    if (sel.character !== undefined && !validCharacter(sel.character)) bad++;
    if (sel.arena !== undefined && !validArena(sel.arena)) bad++;
    if (sel.style !== undefined && !validStyle(sel.character, sel.style)) bad++;
    return bad;
  }

  /** Sanea los ajustes de audio (día 24): volúmenes 0..1 y silencio booleano. */
  function sanitizeAudio(audio) {
    var d = defaultAudio();
    var out = { music: d.music, sfx: d.sfx, muted: d.muted };
    if (!isObj(audio)) return out;
    var k, v;
    for (k in { music: 1, sfx: 1 }) {
      if (!hasOwn(audio, k)) continue;
      v = audio[k];
      if (typeof v === 'number' && isFinite(v)) out[k] = v < 0 ? 0 : (v > 1 ? 1 : v);
    }
    if (hasOwn(audio, 'muted')) out.muted = !!audio.muted;
    return out;
  }

  /** Cuenta ajustes de audio inválidos presentes (para el aviso de reparación). */
  function countBadAudio(audio) {
    if (audio === undefined) return 0; // guardado v1 recién migrado: se completa con los valores por defecto
    if (!isObj(audio)) return 1;
    var bad = 0;
    var keys = ['music', 'sfx'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!hasOwn(audio, k)) continue;
      var v = audio[k];
      if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 1) bad++;
    }
    if (hasOwn(audio, 'muted') && typeof audio.muted !== 'boolean') bad++;
    return bad;
  }

  /** Sanea los ajustes de accesibilidad (día 28, día 33 y día 35): contraste alto booleano,
      tamaño táctil conocido ('small' | 'normal' | 'large') y calidad visual conocida
      ('high' | 'medium'); lo inválido cae al valor por defecto. */
  function sanitizeUx(ux) {
    var out = defaultUx();
    if (!isObj(ux)) return out;
    if (hasOwn(ux, 'highContrast')) out.highContrast = ux.highContrast === true;
    if (hasOwn(ux, 'touchSize') && validTouchSize(ux.touchSize)) out.touchSize = ux.touchSize;
    if (hasOwn(ux, 'quality') && validQuality(ux.quality)) out.quality = ux.quality;
    return out;
  }

  /** Cuenta ajustes de accesibilidad inválidos presentes (para el aviso de reparación). */
  function countBadUx(ux) {
    if (ux === undefined) return 0; // guardado anterior sin ux: se completa sin aviso
    if (!isObj(ux)) return 1;
    var bad = 0;
    if (hasOwn(ux, 'highContrast') && typeof ux.highContrast !== 'boolean') bad++;
    if (hasOwn(ux, 'touchSize') && !validTouchSize(ux.touchSize)) bad++;
    if (hasOwn(ux, 'quality') && !validQuality(ux.quality)) bad++;
    return bad;
  }

  /** Sanea un estado completo. Devuelve { state, dropped }. */
  function sanitize(raw) {
    var out = defaultState();
    var dropped = 0;
    if (!isObj(raw)) return { state: out, dropped: 0 };
    if (DS.ModeRecords && DS.ModeRecords.cleanStore) {
      var c = DS.ModeRecords.cleanStore(raw.records);
      out.records = c.store;
      dropped += c.dropped;
    }
    dropped += countBadSelection(raw.selection);
    out.selection = sanitizeSelection(raw.selection);
    out.unlocks = allUnlocks();
    dropped += countBadAudio(raw.audio);
    out.audio = sanitizeAudio(raw.audio);
    dropped += countBadUx(raw.ux);
    out.ux = sanitizeUx(raw.ux);
    dropped += countBadControls(raw.controls);
    out.controls = sanitizeControls(raw.controls);
    out.version = currentVersion();
    return { state: out, dropped: dropped };
  }

  /** Migración v0 (guardado legado sin versión) -> v1. Acepta `records` o `best`, y la
      selección en `selection` o en campos sueltos. Los récords incompletos se descartan luego
      en cleanStore (no se inventan marcas). */
  function migrateLegacy(data) {
    var out = { version: 1, records: {}, selection: {}, unlocks: data.unlocks };
    var src = isObj(data.records) ? data.records : (isObj(data.best) ? data.best : {});
    var id, k;
    for (id in src) {
      if (!hasOwn(src, id)) continue;
      var e = src[id];
      if (!isObj(e)) { out.records[id] = e; continue; } // cleanStore lo descartará
      var copy = {};
      for (k in e) if (hasOwn(e, k)) copy[k] = e[k];
      if (copy.mode === undefined) copy.mode = id;
      if (copy.outcome === undefined && typeof copy.completed === 'boolean') copy.outcome = copy.completed ? 'victory' : 'defeat';
      out.records[id] = copy;
    }
    var sel = isObj(data.selection) ? data.selection : {};
    out.selection = {
      mode: sel.mode !== undefined ? sel.mode : data.mode,
      character: sel.character !== undefined ? sel.character : data.character,
      arena: sel.arena !== undefined ? sel.arena : data.arena
    };
    return out;
  }

  /** Migra hasta la versión actual. Devuelve { data, migrated } | { future: true } | { bad: true }. */
  function migrate(data) {
    var cur = currentVersion();
    var ver = data.version;
    var migrated = false;
    if (ver === undefined) {
      data = migrateLegacy(data);
      ver = data.version;
      migrated = true;
    } else {
      if (typeof ver !== 'number' || !isFinite(ver) || ver < 0 || Math.floor(ver) !== ver) return { bad: true };
      if (ver > cur) return { future: true };
      if (ver < cur) migrated = true;
    }
    var guard = 0;
    while (ver < cur && guard++ < 50) {
      if (ver === 0) data = migrateLegacy(data);
      else if (ver === 1) data = { version: 2, records: data.records, selection: data.selection, unlocks: data.unlocks, audio: data.audio };
      else if (ver === 2) data = { version: 3, records: data.records, selection: data.selection, unlocks: data.unlocks, audio: data.audio, ux: data.ux, controls: data.controls };
      else data = { version: cur, records: data.records, selection: data.selection, unlocks: data.unlocks, audio: data.audio, ux: data.ux, controls: data.controls };
      if (!(data.version > ver)) data.version = cur;
      ver = data.version;
    }
    if (ver !== cur) return { bad: true };
    return { data: data, migrated: migrated };
  }

  function resolveStorage(storage) {
    if (storage !== undefined) return storage || null;
    try {
      var st = root.localStorage;
      if (!st) return null;
      if (typeof st.getItem !== 'function' || typeof st.setItem !== 'function') return null;
      return st;
    } catch (e) { return null; }
  }

  /** Almacén en memoria (para pruebas o para un guardado de sesión si no hay localStorage). */
  function memoryStorage() {
    var data = {};
    return {
      getItem: function (k) { return hasOwn(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  }

  /** Carga el guardado. Nunca lanza. */
  function load(storage) {
    var def = defaultState();
    var st = null;
    try { st = resolveStorage(storage); } catch (e) { st = null; }
    if (!st) return { state: def, status: 'unavailable', notice: notice('blocked'), dropped: 0, migrated: false };
    var raw;
    try { raw = st.getItem(cfg().key); } catch (e) {
      return { state: def, status: 'unavailable', notice: notice('blocked'), dropped: 0, migrated: false };
    }
    if (raw === null || raw === undefined || raw === '') {
      return { state: def, status: 'empty', notice: '', dropped: 0, migrated: false };
    }
    if (typeof raw !== 'string') raw = String(raw);
    var data;
    try { data = JSON.parse(raw); } catch (e) {
      return { state: def, status: 'corrupt', notice: notice('corrupt'), dropped: 0, migrated: false };
    }
    if (!isObj(data)) return { state: def, status: 'corrupt', notice: notice('corrupt'), dropped: 0, migrated: false };
    var m;
    try { m = migrate(data); } catch (e) { m = { bad: true }; }
    if (m.future) return { state: def, status: 'future', notice: notice('future'), dropped: 0, migrated: false };
    if (m.bad || !isObj(m.data)) return { state: def, status: 'corrupt', notice: notice('corrupt'), dropped: 0, migrated: false };
    var s;
    try { s = sanitize(m.data); } catch (e) {
      return { state: def, status: 'corrupt', notice: notice('corrupt'), dropped: 0, migrated: false };
    }
    var status = 'ok';
    var msg = '';
    if (m.migrated) { status = 'migrated'; msg = notice('migrated'); }
    if (s.dropped > 0) {
      status = m.migrated ? 'migrated' : 'repaired';
      msg = (msg ? msg + ' ' : '') + notice('repaired');
    }
    return { state: s.state, status: status, notice: msg, dropped: s.dropped, migrated: !!m.migrated };
  }

  /** Escribe el guardado (saneado, con la versión al día). Devuelve true o false; nunca lanza. */
  function save(state, storage) {
    try {
      var st = resolveStorage(storage);
      if (!st) return false;
      var clean = sanitize(state).state;
      clean.version = currentVersion();
      st.setItem(cfg().key, JSON.stringify(clean));
      return true;
    } catch (e) { return false; }
  }

  /** Borra el guardado (no lo usa el juego; útil para pruebas y depuración). */
  function clear(storage) {
    try {
      var st = resolveStorage(storage);
      if (!st || typeof st.removeItem !== 'function') return false;
      st.removeItem(cfg().key);
      return true;
    } catch (e) { return false; }
  }

  DS.Save = {
    BLOCKED_NOTICE: function () { return notice('blocked'); },
    defaultState: defaultState,
    allUnlocks: allUnlocks,
    sanitize: sanitize,
    sanitizeAudio: sanitizeAudio,
    defaultAudio: defaultAudio,
    sanitizeUx: sanitizeUx,
    defaultUx: defaultUx,
    sanitizeControls: sanitizeControls,
    defaultControls: defaultControls,
    migrate: migrate,
    migrateLegacy: migrateLegacy,
    memoryStorage: memoryStorage,
    load: load,
    save: save,
    clear: clear
  };
})(typeof window !== 'undefined' ? window : globalThis);
