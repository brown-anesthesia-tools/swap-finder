// Lets the app open without signal. Network first (so updates arrive), cache as fallback.
// Only good responses are cached, and weak signal falls back to the cached copy after 3 seconds.
const CACHE = 'swapfinder-v7';
const FILES = ['./', './index.html', './rules.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fromCache = () => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const net = fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(() => fromCache());
  e.respondWith(
    Promise.race([net, slow]).then((r) => r || net).catch(() => fromCache().then((r) => r || net))
  );
});
