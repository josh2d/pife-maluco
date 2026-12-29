// Carregador do Pife Maluco para GitHub Pages: os binários do jogo
// (index.wasm e index.pck) viajam comprimidos em arquivos de texto
// .partNN.txt e são reconstruídos aqui no navegador, porque a
// publicação foi feita só com arquivos de texto. Para o Godot, o
// fetch devolve exatamente os bytes originais.
(function () {
  var FILES = {"index.wasm": {"parts": ["index.wasm.part00.txt", "index.wasm.part01.txt", "index.wasm.part02.txt", "index.wasm.part03.txt", "index.wasm.part04.txt", "index.wasm.part05.txt", "index.wasm.part06.txt", "index.wasm.part07.txt"], "size": 32012415}, "index.pck": {"parts": ["index.pck.part00.txt", "index.pck.part01.txt"], "size": 1692860}};
  var cache = {};
  var realFetch = window.fetch.bind(window);
  function load(name) {
    if (!cache[name]) {
      var meta = FILES[name];
      cache[name] = Promise.all(meta.parts.map(function (p) {
        return realFetch(p).then(function (r) {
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
