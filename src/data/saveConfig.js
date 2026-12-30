/* Datos del guardado local versionado (día 22). Se carga después de modeConfig.js.
   Nada de DOM ni de almacenamiento aquí: solo la configuración y los textos de aviso.

   - `key`: clave del almacén del navegador donde vive el guardado (propia del juego).
   - `version`: versión del formato del guardado. Estado v2 (día 24, añade `audio`):
       { version: 2,
         records: { [modeId]: entrada de récord },   // ver DS.ModeRecords
         selection: { mode, character, arena },      // última selección del menú ("ajustes")
         unlocks: { characters: [ids], arenas: [ids] }, // desbloqueos: hoy todo el contenido existente
         audio: { music: 0..1, sfx: 0..1, muted: bool }, // mezcla de música y efectos (día 24)
         ux: { highContrast: bool }                  // accesibilidad (día 28): campo opcional
       }
   - `ux` es opcional y se añadió en el día 28 sin subir la versión: un guardado v2 anterior sin `ux`
     se carga como 'ok' (sin aviso) y se completa con { highContrast: false } al sanear.
   - Día 35: `ux.quality` ('high' | 'medium', perfil de calidad visual) se añadió también sin subir
     la versión: un guardado v3 sin `quality` se carga como 'ok' y se completa con 'high'.
   - La versión 1 es la v2 sin `audio` (día 22): al migrar se conservan récords, selección y
     desbloqueos y se añade el audio por defecto (DS.AUDIO_CONFIG.defaults). La versión 2 es la
     actual; una versión mayor se trata como futura (no se interpreta).
   - La versión 0 es el guardado legado sin número de versión (objeto con `records` o `best`,
     y la selección en `selection` o en campos sueltos `mode`/`character`/`arena`). Se migra a
     la v1 en DS.Save (migrateLegacy): se conservan los récords válidos y la selección válida y
     se completa lo que falte con los valores por defecto; después sigue la migración normal
     hasta la versión actual.
   - `notices`: avisos discretos (ver D-097). Si el guardado falta o no hay almacenamiento, no
     hay aviso de error (la primera vez es normal); si está dañado, es de una versión más nueva,
     se ha migrado o reparado, o el almacenamiento está bloqueado/lleno, se muestra el aviso. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  DS.SAVE_CONFIG = {
    key: 'infinite-nightfall.save',
    version: 3,
    legacyVersion: 0,
    notices: {
      corrupt: 'El guardado estaba dañado y se ha recuperado con valores por defecto.',
      migrated: 'Guardado actualizado a la versión 3.',
      repaired: 'Parte del guardado estaba dañada y se ha recuperado.',
      future: 'El guardado es de una versión más nueva; se usan los valores por defecto.',
      blocked: 'Guardado no disponible: esta sesión no se guardará.'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
