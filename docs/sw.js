// Installable app: newest version when online, the saved copy when offline.
// VERSION and FILES are filled in by build.mjs.
const CACHE = 'club-a8212c95fa';
const FILES = ["./","index.html","firebase-config.js","words.js","install.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","cards/","cards/app.js","cards/betting.js","cards/blackjack.js","cards/bots.js","cards/coach.js","cards/core.js","cards/demo.js","cards/dummy.js","cards/fx.js","cards/index.html","cards/mix10.js","cards/net.js","cards/netfb.js","cards/online.js","cards/pokdeng.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('club-') || x.startsWith('cards-')) && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // Firebase and fonts go straight to the network
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copy))); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
