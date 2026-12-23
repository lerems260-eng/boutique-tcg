// Page : toujours revérifiée en ligne. Autres fichiers : liés à un numéro de version, donc jamais mélangés.
// Sans internet : copie locale.
const V = '3', C = 'boutique-tcg-' + V;
const F = ['./', ...['style.css', 'js/main.js', 'js/engine.js', 'js/cards.js', 'js/art.js', 'js/shop.js'].map(f => f + '?v=' + V), 'manifest.webmanifest', 'assets/milo.svg', 'assets/icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('boutique-tcg-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    if (r.mode === 'navigate') { try { return await fetch(r.url, { cache: 'no-cache' }); } catch { return (await c.match('./')) ?? Response.error(); } }
    return (await c.match(r)) ?? fetch(r);
  })());
});
