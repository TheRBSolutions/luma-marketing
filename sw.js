// Luma ERP Marketing: works with no internet.
// v3: the saved page opens at once when the internet is slow or missing (3 s at most);
// a newer version is fetched in the background and used the next time the app opens.
const CACHE = 'luma-mkt-v3';
const PAGE = './index.html';
const FILES = [PAGE, './manifest.json', './icon-192.png', './icon-512.png', './offer.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {}))))   // one missing file never blocks the rest
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function fresh(url) {   // the page from the internet, saved for next time
  return fetch(url, {cache: 'no-store'}).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(PAGE, copy)); }
    return res;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // API (POST) and WhatsApp links untouched
  const u = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const saved = await caches.match(PAGE);
      const net = fresh(u.origin + u.pathname);
      if (!saved) return net.catch(() => new Response('<h2 style="font-family:sans-serif">No internet. Open the app once with internet, then it works offline.</h2>',
                                                     {headers: {'Content-Type': 'text/html; charset=utf-8'}}));
      e.waitUntil(net.catch(() => {}));
      const quick = await Promise.race([net.catch(() => null), new Promise(r => setTimeout(() => r(null), 3000))]);
      return (quick && quick.ok) ? quick : saved;
    })());
    return;
  }
  if (u.search.includes('t=')) return;   // the app's own "is there a new version?" check: internet only
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok && FILES.some(f => u.pathname.endsWith(f.slice(1)))) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
