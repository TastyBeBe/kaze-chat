/* Kaze chat: keeps the page openable without a connection (Claude itself needs one). Only this site's own files are
   kept, as they are fetched (newest first, the kept copy when offline); a call to Claude never passes through here. */
const CACHE = 'kaze-chat-v3';
const SHELL = ['/', '/manifest.json', '/static/style.css', '/static/chat.css', '/static/school.js', '/static/app.js', '/static/dock.js', '/static/hands.js',
               '/static/menu.js', '/static/life.js', '/static/faces.js', '/static/her-rest.js', '/static/not-yet.js', '/static/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('kaze-chat-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    // (asked again of the site each time, never taken from the browser's own cache unchecked: GitHub Pages lets that
    // keep a file ten minutes, and a new version should reach her at once)
    fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((response) => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(event.request, copy)); }
      return response;
    }).catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
