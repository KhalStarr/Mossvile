importScripts('./js/version.js');
const CACHE = self.MOSSVILLE_VER || 'mossville-v137';
const FILES = [
  './',
  './index.html',
  './Mossville.html',
  './styles.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './js/version.js',
  './js/assets.js',
  './js/audio.js',
  './js/game.js',
  './js/helpers.js',
  './js/save.js',
  './js/ui.js',
  './js/world.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.searchParams.has('u')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (await caches.match('./Mossville.html')) || Response.error())
  );
});
