/* Récords de modo (día 21; día 38 añade Desafío por personaje). Lógica pura, sin DOM, sin reloj
   ni almacenamiento. El almacén es `{ [clave]: entrada }`: `survival`, `arcade` y, en Desafío,
   `challenge:<personaje>`. Ver modo y reglas en DS.MODE_CONFIG y docs/BALANCE.md. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function num(v) {
    v = Number(v);
    return isFinite(v) ? v : 0;
  }

  function modeIdOf(result) {
    if (result && result.mode && result.mode.id) return result.mode.id;
    var MC = DS.ModeConfig;
    return MC ? MC.defaultId() : 'survival';
  }

  function modeOf(modeId) {
    var MC = DS.ModeConfig;
    if (MC) return MC.resolve(modeId);
    return { id: modeId, kind: 'endless', labelUnit: 'Oleada', waves: 10, record: { key: 'waveReached', order: 'desc', ties: [] } };
  }

  function perCharacter(mode) { return !!(mode && mode.record && mode.record.perCharacter); }

  function characterOrder() {
    if (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.order) return DS.CHARACTER_CONFIG.order.slice();
    if (DS.Characters && DS.Characters.list) {
      var list = DS.Characters.list(), out = [];
      for (var i = 0; i < list.length; i++) out.push(list[i].id);
      return out;
    }
    return [];
  }

  function keyFor(modeId, characterId) {
    var mode = modeOf(modeId);
    if (perCharacter(mode)) return characterId ? modeId + ':' + characterId : null;
    return modeId;
  }

  function metric(entry, key) {
    if (!entry) return 0;
    if (key === 'completed') return entry.completed ? 1 : 0;
    if (key === 'waveReached') return num(entry.waveReached);
    if (key === 'timeMs') return num(entry.timeMs);
    if (key === 'xpEarned') return num(entry.xpEarned);
    if (key === 'level') return num(entry.level);
    if (key === 'kills') return num(entry.kills);
    return 0;
  }

  function entryFrom(result) {
    var r = result || {};
    var st = r.stats || {};
    var id = modeIdOf(r);
    var mode = modeOf(id);
    var boss = r.boss ? {
      id: r.boss.id || null,
      name: r.boss.name || null,
      defeated: !!r.boss.defeated,
      phasesReached: Math.max(1, Math.round(num(r.boss.phasesReached) || 1))
    } : null;
    return {
      mode: id,
      outcome: r.outcome === 'victory' ? 'victory' : 'defeat',
      completed: r.outcome === 'victory',
      waveReached: Math.max(1, Math.round(num(r.waveReached))),
      wavesTotal: Math.max(0, Math.round(num(r.wavesTotal) || mode.waves || 0)),
      timeMs: Math.max(0, Math.round(num(st.timeMs))),
      xpEarned: Math.max(0, Math.round(num(st.xpEarned !== undefined ? st.xpEarned : r.xpEarned))),
      level: Math.max(1, Math.round(num(r.level) || 1)),
      kills: Math.max(0, Math.round(num(st.kills))),
      character: r.character && r.character.id ? { id: r.character.id, name: r.character.name || r.character.id } : null,
      arena: r.arena && r.arena.id ? { id: r.arena.id, name: r.arena.name || r.arena.id } : null,
      boss: boss
    };
  }

  function orderFor(rec, key) {
    if (key === rec.key) return rec.order || 'desc';
    var ties = rec.ties || [];
    for (var i = 0; i < ties.length; i++) if (ties[i].key === key) return ties[i].order || 'desc';
    return 'desc';
  }

  function isBetter(mode, candidate, existing) {
    if (!existing) return true;
    var rec = (mode && mode.record) || {};
    var keys = [rec.key || 'waveReached'];
    var ties = rec.ties || [];
    for (var i = 0; i < ties.length; i++) keys.push(ties[i].key);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var a = metric(candidate, key);
      var b = metric(existing, key);
      if (a === b) continue;
      return orderFor(rec, key) === 'asc' ? a < b : a > b;
    }
    return false;
  }

  function submit(store, result) {
    if (!store || typeof store !== 'object') return null;
    var id = modeIdOf(result);
    var mode = modeOf(id);
    if (!mode.record) return null;
    var cand = entryFrom(result);
    var key = id;
    if (perCharacter(mode)) {
      var cid = (cand.character && knownCharacter(cand.character.id)) ? cand.character.id : null;
      if (!cid) return { modeId: id, recordKey: null, record: null, previous: null, newRecord: false };
      key = id + ':' + cid;
      cand.character = knownCharacter(cid);
    }
    var prev = Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    var better = isBetter(mode, cand, prev);
    if (better) store[key] = cand;
    return { modeId: id, recordKey: key, record: store[key], previous: prev, newRecord: better };
  }

  function get(store, modeId, characterId) {
    var key = keyFor(modeId, characterId);
    if (!key) return null;
    return (store && store[key]) ? store[key] : null;
  }

  function pad2(n) {
    n = Math.floor(n);
    return n < 10 ? '0' + n : String(n);
  }

  function summary(modeId, record) {
    if (!record) return '';
    var mode = modeOf(modeId);
    var unit = String(mode.labelUnit || 'Oleada').toLowerCase();
    var secs = Math.max(0, Math.round(num(record.timeMs) / 1000));
    var time = pad2(Math.floor(secs / 60)) + ':' + pad2(secs % 60);
    if (mode.kind === 'arcade' || mode.endless === false) {
      if (record.completed) return 'completado en ' + time;
      return 'ronda ' + record.waveReached + ' de ' + (mode.waves || record.wavesTotal) + ' · ' + time;
    }
    return unit + ' ' + record.waveReached + ' · ' + record.xpEarned + ' XP · ' + time;
  }

  function knownCharacter(id) {
    if (typeof id !== 'string' || !id) return null;
    if (DS.Characters && DS.Characters.has && DS.Characters.has(id)) {
      var c = DS.Characters.get(id);
      return { id: id, name: (c && c.name) || id };
    }
    if (DS.CHARACTER_CONFIG && DS.CHARACTER_CONFIG.order && DS.CHARACTER_CONFIG.order.indexOf(id) !== -1) return { id: id, name: id };
    return null;
  }

  function knownArena(id) {
    if (typeof id !== 'string' || !id) return null;
    if (DS.Arena && DS.Arena.has && DS.Arena.has(id)) {
      var a = DS.Arena.get(id);
      return { id: id, name: (a && a.name) || id };
    }
    if (DS.ARENA_CONFIG && DS.ARENA_CONFIG.order && DS.ARENA_CONFIG.order.indexOf(id) !== -1) return { id: id, name: id };
    return null;
  }

  /** Valida y sanea una entrada leída del guardado (día 22). Devuelve la entrada limpia o null
      si es inválida (no es un objeto, modo desconocido o que no coincide, outcome imposible,
      números que no son números finitos, ronda fuera de rango, campos obligatorios ausentes).
      Una entrada inválida NUNCA se compara con una partida nueva: se descarta. */
  function checkEntry(modeId, entry, expectedCharacter) {
    if (!DS.ModeConfig || !DS.ModeConfig.has(modeId)) return null;
    var mode = DS.ModeConfig.get(modeId);
    if (!mode.record) return null;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    if (entry.mode !== undefined && entry.mode !== modeId) return null;
    if (perCharacter(mode)) {
      if (!expectedCharacter) return null;
      var cEntry = (entry.character && typeof entry.character === 'object') ? knownCharacter(entry.character.id) : null;
      if (!cEntry || cEntry.id !== expectedCharacter) return null;
    }
    var outcome = entry.outcome;
    if (outcome !== 'victory' && outcome !== 'defeat') return null;
    if (entry.completed !== undefined && (typeof entry.completed !== 'boolean' || entry.completed !== (outcome === 'victory'))) return null;
    var wr = entry.waveReached, tm = entry.timeMs, xp = entry.xpEarned;
    if (typeof wr !== 'number' || !isFinite(wr) || wr < 1 || Math.floor(wr) !== wr) return null;
    if (mode.endless === false && mode.waves > 0 && wr > mode.waves) return null;
    if (typeof tm !== 'number' || !isFinite(tm) || tm < 0) return null;
    if (typeof xp !== 'number' || !isFinite(xp) || xp < 0) return null;
    var wavesTotal = (typeof entry.wavesTotal === 'number' && isFinite(entry.wavesTotal) && entry.wavesTotal >= 0)
      ? Math.round(entry.wavesTotal) : (mode.waves || 0);
    var level = (typeof entry.level === 'number' && isFinite(entry.level) && entry.level >= 1) ? Math.round(entry.level) : 1;
    var kills = (typeof entry.kills === 'number' && isFinite(entry.kills) && entry.kills >= 0) ? Math.round(entry.kills) : 0;
    var boss = null;
    if (entry.boss && typeof entry.boss === 'object' && !Array.isArray(entry.boss) && typeof entry.boss.id === 'string' && entry.boss.id) {
      boss = {
        id: entry.boss.id,
        name: (typeof entry.boss.name === 'string' && entry.boss.name) ? entry.boss.name : entry.boss.id,
        defeated: !!entry.boss.defeated,
        phasesReached: Math.max(1, Math.round(num(entry.boss.phasesReached) || 1))
      };
    }
    return {
      mode: modeId,
      outcome: outcome,
      completed: outcome === 'victory',
      waveReached: wr,
      wavesTotal: wavesTotal,
      timeMs: Math.round(tm),
      xpEarned: Math.round(xp),
      level: level,
      kills: kills,
      character: entry.character && typeof entry.character === 'object' ? knownCharacter(entry.character.id) : null,
      arena: entry.arena && typeof entry.arena === 'object' ? knownArena(entry.arena.id) : null,
      boss: boss
    };
  }

  /** Deja solo los récords válidos de un almacén leído del guardado. Devuelve { store, dropped }
      (dropped = entradas inválidas o claves desconocidas descartadas). */
  function cleanStore(raw) {
    var store = {}, dropped = 0;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { store: store, dropped: 0 };
    var specs = [], known = {};
    if (DS.ModeConfig && DS.ModeConfig.list) {
      var modes = DS.ModeConfig.list();
      for (var mi = 0; mi < modes.length; mi++) {
        var md = modes[mi];
        if (perCharacter(md)) {
          var chars = characterOrder();
          for (var ci = 0; ci < chars.length; ci++) {
            var ck = md.id + ':' + chars[ci];
            specs.push({ key: ck, modeId: md.id, character: chars[ci] });
            known[ck] = true;
          }
        } else {
          specs.push({ key: md.id, modeId: md.id, character: null });
          known[md.id] = true;
        }
      }
    }
    var i, k;
    for (i = 0; i < specs.length; i++) {
      var sp = specs[i];
      if (!Object.prototype.hasOwnProperty.call(raw, sp.key)) continue;
      var e = checkEntry(sp.modeId, raw[sp.key], sp.character);
      if (e) store[sp.key] = e; else dropped++;
    }
    for (k in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) continue;
      if (!known[k]) dropped++;
    }
    return { store: store, dropped: dropped };
  }

  DS.ModeRecords = {
    metric: metric,
    entryFrom: entryFrom,
    isBetter: isBetter,
    submit: submit,
    get: get,
    keyFor: keyFor,
    summary: summary,
    checkEntry: checkEntry,
    cleanStore: cleanStore
  };
})(typeof window !== 'undefined' ? window : globalThis);
