/* Carga de assets con progreso. En este esqueleto el manifiesto está vacío:
   los placeholders se dibujan con primitivas de Canvas. */
(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  function AssetLoader(options) {
    options = options || {};
    this.createImage = options.createImage || function (src) {
      var img = new root.Image();
      img.src = src;
      return img;
    };
    this.createAudio = options.createAudio || function (src) {
      var audio = new root.Audio();
      audio.src = src;
      return audio;
    };
    this.cache = {};
  }

  /**
   * Carga un manifiesto [{id, type:'image'|'audio', src}].
   * onProgress(loaded, total). Devuelve una promesa con el cache de assets.
   */
  AssetLoader.prototype.load = function (manifest, onProgress) {
    var self = this;
    var items = Array.isArray(manifest) ? manifest : [];
    var total = items.length;
    if (total === 0) {
      if (onProgress) onProgress(0, 0);
      return Promise.resolve(this.cache);
    }
    return new Promise(function (resolve, reject) {
      var done = 0;
      var failed = false;
      function finish(id, asset) {
        if (failed) return;
        self.cache[id] = asset;
        done++;
        if (onProgress) onProgress(done, total);
        if (done === total) resolve(self.cache);
      }
      function fail(item, err) {
        if (failed) return;
        failed = true;
        reject(new Error('No se pudo cargar el asset "' + item.id + '" (' + item.src + '): ' + (err && err.message ? err.message : err)));
      }
      items.forEach(function (item) {
        if (item.type === 'image') {
          var img = self.createImage(item.src, item);
          img.onload = function () { finish(item.id, img); };
          img.onerror = function () { fail(item, 'error de imagen'); };
        } else if (item.type === 'audio') {
          var audio = self.createAudio(item.src, item);
          if (typeof audio.addEventListener === 'function') {
            audio.addEventListener('canplaythrough', function () { finish(item.id, audio); }, { once: true });
            audio.addEventListener('error', function () { fail(item, 'error de audio'); }, { once: true });
          } else {
            finish(item.id, audio);
          }
        } else {
          fail(item, 'tipo desconocido');
        }
      });
    });
  };

  AssetLoader.prototype.get = function (id) {
    return this.cache[id] || null;
  };

  DS.AssetLoader = AssetLoader;
})(typeof window !== 'undefined' ? window : globalThis);
