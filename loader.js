// Carregador do Pife Maluco para GitHub Pages: os binários do jogo
// (index.wasm e index.pck) viajam comprimidos em arquivos de texto
// .partNN.txt e são reconstruídos aqui no navegador, porque a
// publicação foi feita só com arquivos de texto. Para o Godot, o
// fetch devolve exatamente os bytes originais.
//
// As partes do PCK têm o hash do conteúdo no nome
// (index.pck.<hash>.partNN.txt) e o index.html chama este loader com
// ?v=<hash>: assim o cache do navegador nunca mistura loader novo
// com partes antigas (era o erro "Tamanho inesperado em index.pck").
// Se mesmo assim algo vier trocado, tenta de novo ignorando o cache.
(function () {
  var FILES = {"index.wasm": {"parts": ["index.wasm.part00.txt", "index.wasm.part01.txt", "index.wasm.part02.txt", "index.wasm.part03.txt", "index.wasm.part04.txt", "index.wasm.part05.txt", "index.wasm.part06.txt", "index.wasm.part07.txt"], "size": 32012415}, "index.pck": {"parts": ["index.pck.2ee845a0.part00.txt", "index.pck.2ee845a0.part01.txt"], "size": 2088916}};
  var cache = {};
  var realFetch = window.fetch.bind(window);
  function attempt(name, fresh) {
    var meta = FILES[name];
    return Promise.all(meta.parts.map(function (p) {
      var url = fresh ? p + '?retry=' + Date.now() : p;
      return realFetch(url, fresh ? { cache: 'reload' } : undefined).then(function (r) {
        if (!r.ok) throw new Error('Falha ao baixar ' + p);
        return r.text();
      });
    })).then(function (chunks) {
      var b64 = chunks.join('');
      var bin = atob(b64);
      var gz = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) gz[i] = bin.charCodeAt(i);
      var data = window.pako.ungzip(gz);
      if (data.length !== meta.size) throw new Error('Tamanho inesperado em ' + name);
      return data;
    });
  }
  function load(name) {
    if (!cache[name]) {
      cache[name] = attempt(name, false).catch(function () {
        // Cache misturado de versão antiga: busca de novo, limpo.
        return attempt(name, true);
      }).catch(function (err) {
        delete cache[name];
        throw err;
      });
    }
    return cache[name];
  }
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var clean = url.split('?')[0].split('#')[0];
    for (var name in FILES) {
      if (clean === name || clean.endsWith('/' + name)) {
        return load(name).then(function (data) {
          return new Response(data, {
            status: 200,
            headers: {
              'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream',
              'Content-Length': String(data.length)
            }
          });
        });
      }
    }
    return realFetch(input, init);
  };
})();
