/* SPYLL Offline-First Service Worker (v1)
 * - Precaches application shell & brand assets
 * - Caches immutable versioned subject packs (/content/packs/<id>/<ver>/pack.json) cache-first
 * - Network-first with cache fallback for /content/manifest.json
 * - Navigation fallback to cached /index.html for offline cold reload of SPA routes
 * - Respects active-exam update deferral via SKIP_WAITING message
 */

const SHELL_CACHE = 'spyll-shell-v1';
const CONTENT_CACHE = 'spyll-content-v1';
const RUNTIME_CACHE = 'spyll-runtime-v1';

const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/content/manifest.json',
  '/assets/logos/spyll-wordmark-pink.svg',
  '/assets/logos/spyll-wordmark-cobalt.svg',
  '/assets/logos/spyll-wordmark-ink.svg',
  '/assets/logos/spyll-wordmark-white.svg',
  '/assets/mascots/spyll-hero-mascot-books.svg',
  '/assets/mascots/spyll-practise-v2.svg',
  '/assets/mascots/spyll-ask-v2.svg',
  '/assets/mascots/spyll-campus-v2.svg',
  '/assets/mascots/spyll-cloud-guide.svg',
  '/assets/mascots/spyll-mascot-blue.svg',
  '/assets/mascots/spyll-chat-bubble-v1.webp',
  '/assets/mascots/spyll-mascot-pink.svg',
  '/assets/mascots/spyll-mascot-reading.svg',
  '/assets/mascots/spyll-mascot-clutch.svg',
  '/assets/decorations/underline-pink.svg',
  '/assets/decorations/squiggle-pink.svg',
  '/assets/decorations/rays-cobalt.svg',
  '/assets/decorations/growth-arrow-mint.svg',
  '/assets/decorations/sparkle-cobalt.svg',
  '/assets/decorations/paper-tape.svg',
  '/assets/icons/spyll-icon-primary.svg',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL_CACHE);
    const urls=[...new Set(SHELL_URLS)];
    let next=0;
    // Limit startup network contention without dropping any offline routes.
    await Promise.all(Array.from({length:4},async()=>{
      while(next<urls.length){const url=urls[next++];try{await cache.add(url)}catch{/* best-effort precache, as before */}}
    }));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, CONTENT_CACHE, RUNTIME_CACHE, 'spyll-audio-v1']);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authenticated API calls or Studio documents.
  if (url.pathname.startsWith('/api/') || url.pathname === '/studio' || url.pathname.startsWith('/studio/')) return;

  // Audio: only cache full, verified audio responses on demand. No install-time audio.
  // Content-addressed files are immutable; canonical drop-in paths use HTTP revalidation.
  if (url.pathname.startsWith('/audio/')) {
    if (request.headers.has('range') || !url.pathname.startsWith('/audio/versioned/')) return;
    event.respondWith(caches.open('spyll-audio-v1').then(async cache=>{
      const hit=await cache.match(request);if(hit)return hit;
      try{
        const response=await fetch(request);
        if(response.status===200 && /^audio\//i.test(response.headers.get('content-type')||'')){
          await cache.put(request,response.clone()).catch(()=>{});
          const keys=await cache.keys();
          while(keys.length>5)await cache.delete(keys.shift());
        }
        return response;
      }catch{return new Response('',{status:504});}
    }));
    return;
  }

  // Immutable versioned subject packs: cache-first
  if (url.pathname.startsWith('/content/packs/')) {
    event.respondWith(
      caches.open(CONTENT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const fresh = await fetch(request);
        if (fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      })
    );
    return;
  }

  // Manifest: network-first with cache fallback
  if (url.pathname === '/content/manifest.json' || url.pathname === '/content/coverage-report.json') {
    event.respondWith(
      caches.open(CONTENT_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request, { cache: 'no-cache' });
          if (fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ error: 'Offline and manifest not cached' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })
    );
    return;
  }

  // Reviews may receive corrections: prefer current JSON, never cache an unpublished SPA fallback.
  if(url.pathname.startsWith('/content/reviews/')){
    event.respondWith(caches.open(CONTENT_CACHE).then(async cache=>{
      try{const fresh=await fetch(request,{cache:'no-cache'});if(fresh.ok&&fresh.headers.get('content-type')?.includes('application/json'))await cache.put(request,fresh.clone());return fresh;}
      catch{return (await cache.match(request))??new Response('',{status:503});}
    }));return;
  }

  // SPA navigation: network-first with fallback to cached /index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put('/index.html', fresh.clone());
          }
          return fresh;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          const fallback =
            (await cache.match('/index.html', { ignoreVary: true })) ||
            (await cache.match('/', { ignoreVary: true }));
          if (fallback) return fallback;
          return new Response('Offline — open spyll. online once to cache the app shell.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // Hashed Vite assets & static brand files: cache-first, populate runtime cache
  event.respondWith(
    caches.open(RUNTIME_CACHE).then(async (cache) => {
      const cached =
        (await caches.match(url.pathname, { ignoreVary: true })) ||
        (await caches.match(request, { ignoreVary: true })) ||
        (await cache.match(url.pathname, { ignoreVary: true }));
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh.ok) cache.put(url.pathname, fresh.clone());
        return fresh;
      } catch {
        return new Response('', { status: 504 });
      }
    })
  );
});
