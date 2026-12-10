// Terminal Kadıköy service worker: the app opens without internet after the first visit.
// Pages: network first, then the cache. /assets/ (names with a hash): cache first.
const CACHE = 'tk-v2';
// the lab image (/lab/): names without a hash, so a new image needs a new cache name
const LAB = 'tk-lab-2';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './favicon.svg'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== LAB).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// the page sends the files it loaded before this worker was in control; old builds are removed
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'warm' || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => typeof u === 'string' && new URL(u).origin === self.location.origin);
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await Promise.all(urls.map((u) => c.match(u, { ignoreVary: true }).then((hit) => hit || c.add(u).catch(() => null))));
      const keep = new Set(urls);
      // the page sends this after it has loaded every chunk of its build: the other chunks are from older builds
      const asset = /\/assets\/[^/]+\.(js|css)$/;
      if (!urls.some((u) => asset.test(u))) return;
      for (const req of await c.keys()) if (asset.test(req.url) && !keep.has(req.url)) await c.delete(req);
    }),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (url.pathname.includes('/assets/') || url.pathname.includes('/lab/'))) {
            const copy = res.clone();
            caches.open(url.pathname.includes('/lab/') ? LAB : CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
