/*
 * Rah-e-Tazkiyah service worker — makes the web app work offline once it has been opened.
 *
 * This file is a template: scripts/build-pwa.mjs fills in the two placeholders below and writes
 * the result to dist/sw.js after every web export.
 *
 * What it does:
 *  - On install, downloads the whole app shell (page, scripts, fonts, icons) into one cache.
 *  - Opening or refreshing the app asks the server for the page first, so a new deployment shows
 *    on the next refresh with nothing to reinstall. With no connection (or one too slow to answer
 *    within a few seconds) it answers with the cached app page instead (the app does its own routing).
 *  - Serves the other files from the cache, so the app opens with no connection.
 * What it never does:
 *  - Touch requests to other origins (Supabase sign-in, backup, the assistant) or anything
 *    that is not a GET. Nothing a person writes is ever stored by this worker.
 */
const VERSION = '__PWA_VERSION__';
const FILES = __PWA_FILES__;

// One spelling per address: "/[id]-abc.js" and "/%5Bid%5D-abc.js" are the same file, but a cache
// looks files up by exact text. FILES is written in this form by the build script.
const canon = path => { try { return encodeURI(decodeURI(path)); } catch { return path; } };

const PREFIX = 'tazkiyah-shell-';
const CACHE = PREFIX + VERSION;
const SHELL = '/index.html';
/** How long a page request waits for the network before the cached page is used instead. */
const NAV_TIMEOUT_MS = 3500;

self.addEventListener('install', event => {
  // All-or-nothing: if any file fails to download, this version is not installed and the
  // browser tries again on a later visit. `cache: 'reload'` skips the HTTP cache.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)));
    // Take over the page that installed us, so offline works without a second visit.
    await self.clients.claim();
  })());
});

// The page can ask a waiting update to take over straight away.
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Network first: the latest page, whose scripts the browser then fetches (from the network if
    // this worker's cache does not hold them yet). The cached page is the offline fallback.
    event.respondWith((async () => {
      try {
        const net = await Promise.race([
          fetch(req),
          new Promise((_, reject) => setTimeout(() => reject(new Error('slow network')), NAV_TIMEOUT_MS)),
        ]);
        if (net && net.ok) return net;
      } catch { /* offline or too slow — use the cached page */ }
      const cache = await caches.open(CACHE);
      return (await cache.match(SHELL)) || fetch(req);
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(canon(url.pathname))) || fetch(req);
  })());
});
