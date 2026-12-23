/* Offline support. Core files are pre-cached; everything else (fonts, Python runtime) is cached the first time it is used.
   Strategy: serve from cache instantly, refresh the cache in the background (stale-while-revalidate). */
const VERSION = 'csa-v4';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/icons.js',
  'assets/fonts/gabarito-latin-wght-normal.woff2', 'assets/fonts/figtree-latin-wght-normal.woff2', 'assets/fonts/atkinson-hyperlegible-mono-latin-wght-normal.woff2',
  'js/data/content.js', 'js/data/extras.js', 'js/core.js', 'js/art.js', 'js/tools.js', 'js/terminal.js',
  'js/playground.js', 'js/games.js', 'js/pages.js', 'js/app.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // never touch third-party requests
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(network); return cached; }
    const res = await network;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('index.html')) || new Response('Offline', { status: 503 });
    return new Response('', { status: 504, statusText: 'Offline' });
  }));
});
