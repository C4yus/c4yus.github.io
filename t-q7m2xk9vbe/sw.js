// Guarda a app no telemóvel para funcionar sem rede (por exemplo dentro de uma loja).
const CACHE = 'teste-vinis-v12';
const FILES = ['./', './index.html', './core.js', './pesquisa.js', './musica.js', './opencv.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './heic2any.min.js', './zxing.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Só apaga caches antigas desta versão da app (a de testes vive no mesmo site com outra cache).
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith(CACHE.replace(/\d+$/, ''))).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Página: tenta a rede primeiro (para receber versões novas) e usa a cópia guardada sem rede.
// Restantes ficheiros: cópia guardada primeiro.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
