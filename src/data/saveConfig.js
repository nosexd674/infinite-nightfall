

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
