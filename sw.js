// Réseau d'abord, copie locale en secours : le jeu marche hors connexion et se met à jour tout seul.
const C = 'boutique-tcg-1', F = ['./', 'style.css', 'manifest.webmanifest', 'js/main.js', 'js/engine.js', 'js/cards.js', 'js/art.js', 'js/shop.js', 'assets/milo.svg', 'assets/icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('boutique-tcg-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
