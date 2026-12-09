'use strict';

const CACHE_PREFIX = 'bolo-';
const META_CACHE = 'bolo-meta';
const SCOPE = self.registration.scope;
const MANIFEST_URL = new URL('./precache-manifest.json', self.location.href).href;
const INDEX_URL = new URL('./index.html', self.location.href).href;
const POINTERS_URL = new URL('./bolo-meta/pointers.json', self.location.href).href;
const VERSION_PATTERN = /^[0-9a-f]{12}$/;
const DOWNLOAD_CONCURRENCY = 6;

// The current and pending versions live in META_CACHE so they survive the browser killing this worker.
// pointersInMemory is only a lazily filled copy; navigations and pointer updates always re-read storage.
let pointersInMemory = null;
let pointerUpdates = Promise.resolve();
let updateCheckInFlight = null;
const downloadsInProgress = new Set();

self.addEventListener('install', (event) => {
  event.waitUntil(installWorker());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  event.respondWith(respond(request));
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'CHECK_FOR_UPDATE') event.waitUntil(replyTo(event, checkForUpdate));
  if (type === 'APPLY_UPDATE') event.waitUntil(replyTo(event, applyUpdate));
});

function cacheName(version) {
  return CACHE_PREFIX + version;
}

function asVersion(value) {
  return typeof value === 'string' && VERSION_PATTERN.test(value) ? value : null;
}

async function readStoredPointers() {
  const stored = await caches.match(POINTERS_URL, { cacheName: META_CACHE });
  if (!stored) return { current: null, pending: null };
  const value = await stored.json();
  return { current: asVersion(value && value.current), pending: asVersion(value && value.pending) };
}

async function getPointers({ fresh = false } = {}) {
  if (fresh || pointersInMemory === null) pointersInMemory = await readStoredPointers();
  return pointersInMemory;
}

function updatePointers(change) {
  const run = pointerUpdates.then(async () => {
    const before = await getPointers({ fresh: true });
    const after = await change(before);
    const metaCache = await caches.open(META_CACHE);
    const body = JSON.stringify({ current: after.current, pending: after.pending });
    await metaCache.put(POINTERS_URL, new Response(body, { headers: { 'Content-Type': 'application/json' } }));
    pointersInMemory = after;
    return { before, after };
  });
  // The chain only orders pointer writers; every caller still receives its own failure through `run`.
  pointerUpdates = run.then(ignoreOutcome, ignoreOutcome);
  return run;
}

function ignoreOutcome() {}

function toScopedUrl(path) {
  if (typeof path !== 'string' || !path.startsWith('./')) {
    throw new Error(`Precache manifest has an invalid path: ${String(path)}`);
  }
  const url = new URL(path, self.location.href).href;
  if (!url.startsWith(SCOPE)) throw new Error(`Precache path leaves the worker scope: ${path}`);
  return url;
}

function parsePrecacheManifest(value) {
  const version = asVersion(value && value.version);
  if (version === null) throw new Error('Precache manifest has no valid version');
  if (!Array.isArray(value.files) || value.files.length === 0) {
    throw new Error('Precache manifest has no files');
  }
  const urls = [...new Set(value.files.map(toScopedUrl))];
  if (!urls.includes(INDEX_URL)) throw new Error('Precache manifest does not list ./index.html');
  return { version, urls };
}

async function fetchPrecacheManifest() {
  const response = await fetch(MANIFEST_URL, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Precache manifest request failed with HTTP ${response.status}`);
  return parsePrecacheManifest(await response.json());
}

async function forEachLimited(items, limit, task) {
  const failures = [];
  let nextIndex = 0;
  async function drain() {
    while (failures.length === 0 && nextIndex < items.length) {
      const item = items[nextIndex];
      nextIndex += 1;
      try {
        await task(item);
      } catch (error) {
        failures.push(error);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, drain));
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1) {
    throw new AggregateError(failures, `${failures.length} precache downloads failed: ${failures[0].message}`);
  }
}

// A navigation must not be answered with a redirected response, so keep an unredirected copy.
async function withoutRedirect(response) {
  if (!response.redirected) return response;
  const { status, statusText, headers } = response;
  return new Response(await response.blob(), { status, statusText, headers });
}

async function downloadVersion(manifest) {
  const name = cacheName(manifest.version);
  downloadsInProgress.add(name);
  try {
    await caches.delete(name);
    const cache = await caches.open(name);
    await forEachLimited(manifest.urls, DOWNLOAD_CONCURRENCY, async (url) => {
      const response = await fetch(url, { cache: 'reload' });
      if (!response.ok) throw new Error(`Precache download of ${url} failed with HTTP ${response.status}`);
      await cache.put(url, await withoutRedirect(response));
    });
  } catch (error) {
    await caches.delete(name);
    throw error;
  } finally {
    downloadsInProgress.delete(name);
  }
}

async function deleteOtherVersionCaches(keptName) {
  const kept = new Set([META_CACHE, keptName, ...downloadsInProgress]);
  const names = await caches.keys();
  const stale = names.filter((name) => name.startsWith(CACHE_PREFIX) && !kept.has(name));
  await Promise.all(stale.map((name) => caches.delete(name)));
}

async function installWorker() {
  const { current } = await getPointers({ fresh: true });
  const hasCurrentCache = current !== null && (await caches.has(cacheName(current)));
  if (!hasCurrentCache) {
    const manifest = await fetchPrecacheManifest();
    await downloadVersion(manifest);
    await updatePointers(() => ({ current: manifest.version, pending: null }));
    await deleteOtherVersionCaches(cacheName(manifest.version));
  }
  await self.skipWaiting();
}

async function setPendingVersion(version) {
  const { before, after } = await updatePointers(async (pointers) => {
    if (version === null || version === pointers.current) return { ...pointers, pending: null };
    if (!(await caches.has(cacheName(version)))) throw new Error(`Downloaded version ${version} is missing`);
    return { ...pointers, pending: version };
  });
  const replaced = before.pending;
  if (replaced !== null && replaced !== after.pending && replaced !== after.current) {
    await caches.delete(cacheName(replaced));
  }
}

async function promotePendingVersion() {
  const pointers = await getPointers({ fresh: true });
  if (pointers.pending === null) return pointers.current;
  const { after } = await updatePointers(async (latest) => {
    if (latest.pending === null) return latest;
    if (!(await caches.has(cacheName(latest.pending)))) return { ...latest, pending: null };
    return { current: latest.pending, pending: null };
  });
  if (after.current !== null) await deleteOtherVersionCaches(cacheName(after.current));
  return after.current;
}

async function notifyWindows(message) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of windows) client.postMessage(message);
}

async function runUpdateCheck() {
  const manifest = await fetchPrecacheManifest();
  const { version } = manifest;
  const pointers = await getPointers({ fresh: true });
  if (version === pointers.current) {
    if (pointers.pending !== null) await setPendingVersion(null);
    return { status: 'current', version };
  }
  const pendingIsReady = version === pointers.pending && (await caches.has(cacheName(version)));
  if (!pendingIsReady) {
    await downloadVersion(manifest);
    await setPendingVersion(version);
  }
  await notifyWindows({ type: 'UPDATE_READY', version });
  return { status: 'ready', version };
}

function checkForUpdate() {
  if (updateCheckInFlight === null) {
    updateCheckInFlight = runUpdateCheck().finally(() => {
      updateCheckInFlight = null;
    });
  }
  return updateCheckInFlight;
}

async function applyUpdate() {
  return { status: 'applied', version: await promotePendingVersion() };
}

async function replyTo(event, task) {
  const port = event.ports && event.ports[0];
  let reply;
  try {
    reply = { ok: true, ...(await task()) };
  } catch (error) {
    if (!port) throw error;
    reply = { ok: false, error: String((error && error.message) || error) };
  }
  if (port) port.postMessage(reply);
}

async function currentVersionForNavigation() {
  try {
    return await promotePendingVersion();
  } catch (error) {
    console.error('Bolo: could not switch to the downloaded update; serving the current version.', error);
    return (await getPointers({ fresh: true })).current;
  }
}

async function respond(request) {
  const isNavigation = request.mode === 'navigate';
  const current = isNavigation ? await currentVersionForNavigation() : (await getPointers()).current;
  const versionCache = current === null ? null : cacheName(current);
  if (versionCache !== null) {
    // Each URL is cached exactly once, so a Vary header on the stored response must not cause a miss.
    const cached = await caches.match(request, { cacheName: versionCache, ignoreSearch: true, ignoreVary: true });
    if (cached) return cached;
  }
  try {
    return await fetch(request);
  } catch (error) {
    if (!isNavigation || versionCache === null) throw error;
    const fallback = await caches.match(INDEX_URL, { cacheName: versionCache, ignoreVary: true });
    if (!fallback) throw error;
    return fallback;
  }
}
