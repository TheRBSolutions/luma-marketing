// Luma ERP Marketing — offline support.
// Network first (so new versions show up right away), saved copy when there is no internet.
// v2: the page is always kept under one key, so offline never opens an old copy.
const CACHE = 'luma-mkt-v2';
const PAGE = './index.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGE, './offer.jpg'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // API (POST) and WhatsApp links untouched
  const u = new URL(req.url);
  const isPage = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html');
  e.respondWith(
    fetch(req, isPage ? {cache: 'no-store'} : undefined).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(isPage ? PAGE : u.pathname, copy)); }
      return res;
    }).catch(() => (isPage ? caches.match(PAGE) : caches.match(req, {ignoreSearch: true}))
      .then(r => r || Response.error()))
  );
});
