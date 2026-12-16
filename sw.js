// Guarda os arquivos do app para abrir sem internet. Ao mudar qualquer arquivo, aumente a versão.
const V = 'fmm-v2';
const ARQ = ['./', 'index.html', 'css/app.css', 'css/laudo.css', 'js/app.js', 'js/db.js', 'js/laudo.js', 'js/roteiro.js', 'js/trena.js',
  'manifest.webmanifest', 'assets/fmm-logo-completo-terracota.svg', 'assets/fmm-logo-simbolo-terracota.svg',
  'assets/Montserrat_400Regular.ttf', 'assets/Montserrat_600SemiBold.ttf', 'assets/Montserrat_700Bold.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Rede primeiro (pega a versão nova quando houver internet); sem rede, usa a cópia guardada
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
