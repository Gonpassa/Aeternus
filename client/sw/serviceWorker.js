/* Aeternus service worker. vite.config.ts fills in VERSION and PRECACHE at build time (see
   sw/precachePlugin.ts); this file is plain JavaScript because the browser runs it as written. */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;

const SHELL_CACHE = `aeternus-shell-${VERSION}`;
const DATA_CACHE = 'aeternus-data';
const FONT_CACHE = 'aeternus-fonts';

// The only API reads kept on the phone: the plan, and the open workout with the next routine.
// Everything else under /api, sign-in and session included, is never touched by this worker.
const KEPT_API = ['/api/workouts/plan', '/api/workouts/state'];

// A phone with one bar of signal can hold a request open for a minute; after this long the
// kept copy is shown instead.
const NETWORK_WAIT_MS = 4000;

let firstInstall = false;

self.addEventListener('install', (event) => {
  // No skipWaiting: a new version waits until the app is closed and opened again, so a page that
  // is running never has its files swapped under it.
  firstInstall = !self.registration.active;
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith('aeternus-shell-') && name !== SHELL_CACHE)
          .map((name) => caches.delete(name)),
      );
      // The very first worker takes the page that installed it, so the plan is kept from the
      // first visit; an update never claims a running page.
      if (firstInstall) await self.clients.claim();
    })(),
  );
});

const networkFirst = async (request) => {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(NETWORK_WAIT_MS) });
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const kept = await cache.match(request);
    if (kept) return kept;
    throw error;
  }
};

const staleWhileRevalidate = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const kept = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    })
    .catch(() => kept);
  return kept ?? fresh;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, FONT_CACHE));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    if (KEPT_API.includes(url.pathname)) event.respondWith(networkFirst(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      caches
        .open(SHELL_CACHE)
        .then((cache) => cache.match('/index.html'))
        .then((page) => page ?? fetch(request)),
    );
    return;
  }

  event.respondWith(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.match(request, { ignoreSearch: true }))
      .then((kept) => kept ?? fetch(request)),
  );
});
