/* Récords de modo (día 21): lógica pura, sin DOM, sin reloj y sin almacenamiento.
   El almacén es un objeto `{ [modeId]: entrada }`; la sesión lo guarda en SessionFlow.records y,
   desde el día 22, lo persiste en el almacén del navegador a través de DS.Save (Save.js).
   Día 22: `checkEntry(modeId, entrada)` valida y sanea una entrada leída del guardado y
   `cleanStore(raw)` deja solo las entradas válidas (descarta las inválidas o viejas incompletas:
   nunca se comparan con una partida nueva ni pueden superarla).

   Entrada (lo que se guarda de la mejor partida de un modo):
     { mode, outcome, completed, waveReached, wavesTotal, timeMs, xpEarned, level, kills,
       character: {id,name}|null, arena: {id,name}|null, boss: {id,name,defeated,phasesReached}|null }
   Reglas (en DS.MODE_CONFIG.modes[id].record, ver modeConfig.js):
     - Supervivencia infinita: mayor `waveReached`; empate -> mayor `xpEarned`; empate -> menor `timeMs`.
     - Arcade: `completed` (1 si se ganó, 0 si no); empate -> mayor `waveReached`; empate ->
       menor `timeMs`; empate -> mayor `xpEarned`.
   Una partida solo sustituye al récord si es estrictamente mejor; un empate no lo cambia. */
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

  /** Valor de una métrica del récord (`completed`, `waveReached`, `timeMs`, `xpEarned`). */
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

  /** Entrada de récord a partir del resultado de una partida (sin NaN: lo no finito cae a 0). */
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

  /** ¿Es `candidate` estrictamente mejor que `existing` para el modo? */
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

  /** Presenta una partida al almacén del modo. Devuelve
      { modeId, record (el que queda guardado), previous (el de antes o null), newRecord }. */
  function submit(store, result) {
    if (!store || typeof store !== 'object') return null;
    var id = modeIdOf(result);
    var mode = modeOf(id);
    var cand = entryFrom(result);
    var prev = Object.prototype.hasOwnProperty.call(store, id) ? store[id] : null;
    var better = isBetter(mode, cand, prev);
    if (better) store[id] = cand;
    return { modeId: id, record: store[id], previous: prev, newRecord: better };
  }

  function get(store, modeId) {
    return (store && store[modeId]) ? store[modeId] : null;
  }

  function pad2(n) {
    n = Math.floor(n);
    return n < 10 ? '0' + n : String(n);
  }

  /** Texto corto del récord para el resultado y el menú. */
  function summary(modeId, record) {
    if (!record) return '';
    var mode = modeOf(modeId);
    var unit = String(mode.labelUnit || 'Oleada').toLowerCase();
    var secs = Math.max(0, Math.round(num(record.timeMs) / 1000));
    var time = pad2(Math.floor(secs / 60)) + ':' + pad2(secs % 60);
    if (mode.kind === 'arcade') {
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
  function checkEntry(modeId, entry) {
    if (!DS.ModeConfig || !DS.ModeConfig.has(modeId)) return null;
    var mode = DS.ModeConfig.get(modeId);
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    if (entry.mode !== undefined && entry.mode !== modeId) return null;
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
    var order = [];
    if (DS.ModeConfig && DS.ModeConfig.list) {
      var modes = DS.ModeConfig.list();
      for (var mi = 0; mi < modes.length; mi++) order.push(modes[mi].id);
    }
    var i, k;
    for (i = 0; i < order.length; i++) {
      var id = order[i];
      if (!Object.prototype.hasOwnProperty.call(raw, id)) continue;
      var e = checkEntry(id, raw[id]);
      if (e) store[id] = e; else dropped++;
    }
    for (k in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) continue;
      if (order.indexOf(k) === -1) dropped++;
    }
    return { store: store, dropped: dropped };
  }

  DS.ModeRecords = {
    metric: metric,
    entryFrom: entryFrom,
    isBetter: isBetter,
    submit: submit,
    get: get,
    summary: summary,
    checkEntry: checkEntry,
    cleanStore: cleanStore
  };
})(typeof window !== 'undefined' ? window : globalThis);
