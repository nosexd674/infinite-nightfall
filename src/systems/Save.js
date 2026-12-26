/* Guardado local versionado (día 22): carga, migración, saneado y escritura en localStorage.
   Sin red. Se carga después de ModeRecords.js (necesita DS.ModeRecords, DS.ModeConfig,
   DS.Characters, DS.Arena y DS.CHARACTER_CONFIG/DS.ARENA_CONFIG).

   Principios:
   - Nunca lanza: todo (acceso a localStorage, JSON.parse, escritura, cuota llena, almacenamiento
     bloqueado o ausente) va en try/catch y devuelve un estado válido o `false`.
   - `load(storage)` devuelve { state, status, notice, dropped, migrated } con status:
       'empty'       no había guardado (primera vez): valores por defecto, sin aviso
       'ok'          guardado v1 válido
       'migrated'    guardado de una versión anterior migrado a la v1 (aviso)
       'repaired'    guardado v1 con partes inválidas descartadas (aviso)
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

  function defaultState() {
    return {
      version: currentVersion(),
      records: {},
      selection: { mode: defaultMode(), character: defaultCharacter(), arena: defaultArena() },
      unlocks: allUnlocks()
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
  function sanitizeSelection(sel) {
    var out = { mode: defaultMode(), character: defaultCharacter(), arena: defaultArena() };
    if (!isObj(sel)) return out;
    if (validMode(sel.mode)) out.mode = sel.mode;
    if (validCharacter(sel.character)) out.character = sel.character;
    if (validArena(sel.arena)) out.arena = sel.arena;
    return out;
  }

  function countBadSelection(sel) {
    if (sel === undefined) return 0; // guardado sin selección: se completan los valores por defecto
    if (!isObj(sel)) return 3;
    var bad = 0;
    if (sel.mode !== undefined && !validMode(sel.mode)) bad++;
    if (sel.character !== undefined && !validCharacter(sel.character)) bad++;
    if (sel.arena !== undefined && !validArena(sel.arena)) bad++;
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
      else data = { version: cur, records: data.records, selection: data.selection, unlocks: data.unlocks };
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
    migrate: migrate,
    migrateLegacy: migrateLegacy,
    memoryStorage: memoryStorage,
    load: load,
    save: save,
    clear: clear
  };
})(typeof window !== 'undefined' ? window : globalThis);
