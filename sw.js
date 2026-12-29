// ORST Hub — Service Worker
// Caminhos relativos: funciona tanto em brunahorsthb-wq.github.io/orst-hub/
// quanto no site unificado (orst-hub.web.app/), onde /cafe/ e /dona/ têm
// service workers próprios e NÃO passam por este.
var CACHE = 'orst-hub-v87';
var ASSETS = [
  './',
  './index.html',
  './financas.html',
  './planner.html',
  './implantacao.html',
  './usabilidade.html',
  './vendas.html',
  './manifest.json',
  './orst-base.css',
  './orst-base.js',
  './orst-firebase.js',
  './orst-backup.js',
  './orst-telemetria.js',
  './orst-apps.js',
  './orst-funcoes.js',
  './orst-instalar.js',
  './orst-avisos.js',
  './orst-guia.js',
  './orst-teste.js',
  './orst-backup.js',
  './icon-192.png',
  './icon-512.png',
  './app-cafe.png',
  './app-dona.png'
];
var BASE = new URL('./', self.location).pathname;           // "/orst-hub/" ou "/"
var OUTROS_APPS = [BASE + 'cafe/', BASE + 'dona/'];

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(cache) {
      return cache.addAll(ASSETS).catch(function(err) { console.log('Cache parcial:', err); });
    })
  );
  self.skipWaiting();
});

// Ativa e limpa apenas os caches antigos do próprio Hub
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k.indexOf('orst-hub-') === 0 && k !== CACHE; })
        .map(function(k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

// Estratégia: rede primeiro, cache como reserva (só arquivos do próprio Hub)
self.addEventListener('fetch', function(e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;                     // Firebase, CDN, APIs
  if (url.pathname.indexOf(BASE) !== 0) return;
  if (OUTROS_APPS.some(function(p) { return url.pathname.indexOf(p) === 0; })) return; // CAFÉ e Dona

  e.respondWith(
    fetch(e.request).then(function(res) {
      var copia = res.clone();
      caches.open(CACHE).then(function(cache) { cache.put(e.request, copia); });
      return res;
    }).catch(function() {
      return caches.match(e.request).then(function(c) { return c || caches.match('./index.html'); });
    })
  );
});
