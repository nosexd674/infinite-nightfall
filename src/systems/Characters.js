/* Personajes jugables (día 16): consulta y ÚNICO punto de aplicación de un personaje a la
   partida. Los datos están en DS.CHARACTER_CONFIG (src/data/characterConfig.js). Igual que
   Progression.applyTo, la escena no tiene valores mágicos: llama a DS.Characters.applyTo y
   aquí se ajustan la configuración de combate (cadena, pesado, esquiva, guardia/parry, vida,
   resistencia), la velocidad del jugador y, si se pasa, las mejoras de Progression encima de
   la base del personaje. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function cfg() {
    return DS.CHARACTER_CONFIG || { defaultId: 'tanjiro', order: ['tanjiro'], characters: {} };
  }

  var Characters = {
    defaultId: function () {
      return cfg().defaultId || 'tanjiro';
    },

    /** ¿Existe un personaje con ese id? */
    has: function (id) {
      var list = cfg().characters || {};
      return !!(id && Object.prototype.hasOwnProperty.call(list, id));
    },

    /** Todos los personajes en el orden de la configuración. */
    list: function () {
      var c = cfg();
      var list = c.characters || {};
      var out = [];
      var order = c.order || [];
      for (var i = 0; i < order.length; i++) if (list[order[i]]) out.push(list[order[i]]);
      return out;
    },

    /** Personaje por id; si el id no existe (o es null), el personaje por defecto. */
    get: function (id) {
      var c = cfg();
      var list = c.characters || {};
      var ch = (id && list[id]) ? list[id] : list[Characters.defaultId()];
      return ch || null;
    },

    /** Id válido: devuelve el id dado si existe; si no, el del personaje por defecto. */
    resolve: function (id) {
      var ch = Characters.get(id);
      return ch ? ch.id : Characters.defaultId();
    },

    /** Estilos alternativos de un personaje, en orden de configuración. */
    stylesFor: function (id) {
      var c = cfg(), list = c.styles || {}, order = c.styleOrder || [], out = [];
      for (var i = 0; i < order.length; i++) {
        var st = list[order[i]];
        if (st && st.character === id) out.push(st);
      }
      return out;
    },

    /** Estilo `styleId` si existe y pertenece al personaje `id`; si no, null. */
    styleFor: function (id, styleId) {
      var list = cfg().styles || {};
      var st = styleId && Object.prototype.hasOwnProperty.call(list, styleId) ? list[styleId] : null;
      return (st && st.character === id) ? st : null;
    },

    /** Personaje con el estilo alternativo aplicado (copia; no modifica los datos base). */
    build: function (id, styleId) {
      var base = Characters.get(id);
      if (!base) return null;
      var st = Characters.styleFor(base.id, styleId);
      if (!st) return base;
      var out = {}, k;
      for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
      for (k in st) if (Object.prototype.hasOwnProperty.call(st, k)) out[k] = st[k];
      out.baseId = base.id;
      out.id = base.id;
      out.styleId = st.id;
      return out;
    },

    /**
     * Aplica el personaje `id` a la partida:
     * - combat.setCharacter(personaje): configuración de combate y cadena del personaje.
     * - player: velocidad máxima y personaje (para el dibujo).
     * - progression (opcional): mejoras y sinergias encima de la base del personaje
     *   (vida, resistencia, velocidad y daño base del personaje).
     * Devuelve el personaje aplicado (o null si no hay datos).
     */
    applyTo: function (combat, player, id, progression, styleId) {
      var ch = Characters.build(id, styleId);
      var st = ch ? Characters.styleFor(ch.id, styleId) : null;
      if (!ch) return null;
      if (combat && typeof combat.setCharacter === 'function') combat.setCharacter(ch);
      if (player) {
        player.characterId = ch.id;
        player.styleId = st ? (st.sprite || st.id) : '';
      }
      var base = { maxHp: ch.maxHp, maxStamina: ch.stamina, moveSpeed: ch.speed, damageMul: ch.damageMul };
      if (progression && typeof progression.applyTo === 'function') {
        progression.applyTo(combat, player, base);
      } else {
        if (player && ch.speed > 0) player.maxSpeed = ch.speed;
        if (combat) {
          if (ch.damageMul > 0) combat.damageMul = ch.damageMul;
          if (typeof combat.setMaxHp === 'function') combat.setMaxHp(ch.maxHp);
          if (typeof combat.setMaxStamina === 'function') combat.setMaxStamina(ch.stamina);
        }
      }
      return ch;
    }
  };

  DS.Characters = Characters;
})(typeof window !== 'undefined' ? window : globalThis);
