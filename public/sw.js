/**
 * Offline support without a build plugin.
 * - Pages: network first, the last copy of the app shell when offline.
 * - /assets/*: file names carry a content hash → precached from
 *   asset-manifest.json at install (so every page works offline), cache first.
 * - /api/* and other sites: never cached (the app handles offline itself).
 */
const SHELL = 'dn-shell-v1';
const ASSETS = 'dn-assets-v1';
const scope = new URL(self.registration.scope);
// Module scripts are requested with an Origin header; ignore Vary so precached copies match.
const MATCH = { ignoreVary: true };
const shellUrl = new URL('./', scope).href;

let current = [];

async function precache() {
  const shell = await caches.open(SHELL);
  await shell.add(new Request(shellUrl, { cache: 'reload' }));
  const manifest = await (await fetch(new URL('asset-manifest.json', scope), { cache: 'reload' })).json();
  current = manifest.files.map((file) => new URL(file, scope).href);
  const assets = await caches.open(ASSETS);
  const missing = [];
  for (const url of current) if (!(await assets.match(url, MATCH))) missing.push(url);
  await assets.addAll(missing);
}

/** Drops files of older builds once the new worker takes over. */
async function prune() {
  await Promise.all((await caches.keys()).filter((key) => key !== SHELL && key !== ASSETS).map((key) => caches.delete(key)));
  if (current.length === 0) return;
  const keep = new Set(current);
  const assets = await caches.open(ASSETS);
  await Promise.all((await assets.keys()).filter((request) => !keep.has(request.url)).map((request) => assets.delete(request)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      .catch(() => undefined) // offline during install: runtime caching still works
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(prune().then(() => self.clients.claim()));
});

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request, MATCH);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok && fallbackUrl) await cache.put(fallbackUrl, response.clone());
    else if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const hit = (await cache.match(fallbackUrl ?? request, MATCH)) ?? (await cache.match(shellUrl, MATCH));
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.href.startsWith(scope.href)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path.startsWith('api/')) return;
  if (path.startsWith('assets/')) return event.respondWith(cacheFirst(request));
  // All routes render the same app shell (SPA).
  if (request.mode === 'navigate') return event.respondWith(networkFirst(request, shellUrl));
  event.respondWith(networkFirst(request));
});
