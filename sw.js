// Service Worker: App-Dateien offline verfügbar machen.
// Bei jeder Änderung an App-Dateien VERSION erhöhen.
const VERSION = 'v0.0.8-1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/store.js',
  './js/github.js',
  './js/pr.js',
  './js/data.js',
  './js/util.js',
  './js/timer.js',
  './js/progress.js',
  './js/week.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // GitHub-API nie cachen
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  // Netzwerk zuerst (am Browser-Cache vorbei), damit Updates sofort ankommen; offline aus dem Cache
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
