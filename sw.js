// Keeps Divine Life (formerly HealDeal) working offline. Bump VERSION whenever app files change.
const VERSION = 'healdeal-25';
const SHELL = ['year.css', 'year-words.js', 'year.js', 'year-walk.js', 'year-scenes.js', 'year-places.js', 'year-places.webp', 'year-poster.webp', 'fitness.css', 'fitness-data.js', 'fitness-plan.js', 'fitness-figure.js', 'fitness-body.js', 'fitness-weights.bin', 'fitness-music.js', 'fitness.js', 'fitness-figures.webp', 'practice-words.js', 'practice-questions.js', 'practice.js', 'practice-voice.bin', 'ci-gl.js', 'lampstand.js', 'lampstand.bin', 'lampstand.webp', 'homecoming.enc', 'homecoming.js', 'homecoming-poster.webp', 'film.js', 'media/heavens-opened-final.webp', 'media/heavens-opened-poster.webp', './', 'jordan.webp', 'support.webp', 'wipe.webp', 'dove.webp', 'shot2a.webp', 'shot2b.webp', 'shot2c.webp', 'shot3a.webp', 'shot3b.webp', 'index.html', 'styles.css', 'therapy.js', 'meditation.js', 'baptism.js', 'depth.js', 'app.js', 'manifest.webmanifest', 'content.enc.json',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^healdeal-\d+$/.test(k) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  // Stream media directly, including Safari's byte-range requests.
  if (e.request.headers.has('range') || (/\.(mp4|m4a)$/i.test(url.pathname) && !/\/media\/fit-[a-z]+\.m4a$/i.test(url.pathname))) return;
  // Homecoming's encrypted pictures are named after their contents: once here, they never need fetching again, even after an update.
  if (/\/media\/homecoming-[0-9a-f]{16}\.enc$/.test(url.pathname)) return e.respondWith((async () => {
    const cache = await caches.open('homecoming-pictures'), kept = await cache.match(e.request); if (kept) return kept;
    const response = await fetch(e.request); if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
    return response;
  })());
  // The sound of Walk through the year is named the same way, and kept the same way.
  if (/\/media\/year-[0-9a-f]{16}\.bin$/.test(url.pathname)) return e.respondWith((async () => {
    const cache = await caches.open('year-sound'), kept = await cache.match(e.request); if (kept) return kept;
    const response = await fetch(e.request); if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
    return response;
  })());
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const response = await fetch(e.request, { cache: 'no-cache' });
      if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
      if (response.status < 500) return response;
    } catch { /* offline */ }
    return await cache.match(e.request, { ignoreSearch: true }) ||
      (e.request.mode === 'navigate' && await cache.match('index.html')) || Response.error();
  })());
});
