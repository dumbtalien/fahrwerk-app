// Service Worker: hält alle App-Dateien vor, damit die App ohne Internet startet.
// WICHTIG: Bei jeder Änderung an einer App-Datei CACHE hochzählen,
// sonst sehen bestehende Installationen die neue Version nicht.

const CACHE = 'fahrwerk-v2';

const FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './src/app.js',
  './src/format.js',
  './src/model.js',
  './src/pressure.js',
  './src/storage.js',
  './src/ui/dom.js',
  './src/ui/edit-view.js',
  './src/ui/log-view.js',
  './src/ui/main-view.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', event => {
  // cache: 'reload' umgeht den HTTP-Cache des Browsers, damit nie eine
  // ältere Datei neben einem neuen sw.js im Cache landet.
  const requests = FILES.map(url => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(request).catch(() => (request.mode === 'navigate' ? caches.match('./') : Response.error()));
    }),
  );
});
