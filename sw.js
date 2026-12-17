// Luma ERP Marketing — offline support.
// Network first (so new versions show up right away), saved copy when there is no internet.
const CACHE = 'luma-mkt-v1';
const SHELL = ['./', './index.html', './offer.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // API (POST) and WhatsApp links untouched
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone(), u = new URL(req.url);
        const key = (req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) ? './index.html' : u.pathname;
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true})
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      .then(r => r || Response.error()))
  );
});
