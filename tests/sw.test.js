import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeCacheStorage, createFakeNetwork } from './helpers/sw-fakes.js';
import { SCOPE, ORIGIN, createWindowClient, deploySite, startWorker } from './helpers/sw-harness.js';

const V1 = 'aaaaaaaaaaaa';
const V2 = 'bbbbbbbbbbbb';
const V3 = 'cccccccccccc';
const MANIFEST_URL = `${SCOPE}precache-manifest.json`;

const SITE_V1 = { 'index.html': '<h1>v1</h1>', 'src/main.js': 'main v1', 'content/course.json': '{"v":1}' };
const SITE_V2 = { 'index.html': '<h1>v2</h1>', 'src/main.js': 'main v2', 'content/course.json': '{"v":2}' };
const SITE_V3 = { 'index.html': '<h1>v3</h1>', 'src/main.js': 'main v3', 'content/course.json': '{"v":3}' };

async function installedWorker() {
  const caches = new FakeCacheStorage();
  const network = createFakeNetwork();
  const windowClient = createWindowClient();
  deploySite(network, { version: V1, files: SITE_V1 });
  const worker = startWorker({ caches, network, windows: [windowClient] });
  await worker.install();
  await worker.activate();
  network.requests.length = 0;
  return { caches, network, worker, windowClient };
}

async function bodyOf(responsePromise) {
  const response = await responsePromise;
  assert.ok(response, 'the worker should answer this request');
  return response.text();
}

async function cacheNames(caches) {
  return (await caches.keys()).sort();
}

test('first install caches every manifest file and makes it current', async () => {
  const caches = new FakeCacheStorage();
  const network = createFakeNetwork();
  deploySite(network, { version: V1, files: SITE_V1 });
  const worker = startWorker({ caches, network });

  await worker.install();
  await worker.activate();

  const manifestFetch = network.requests.find((entry) => entry.url === MANIFEST_URL);
  assert.equal(manifestFetch.cache, 'no-store');
  const fileFetches = network.requests.filter((entry) => entry.url !== MANIFEST_URL);
  assert.deepEqual(fileFetches.map((entry) => entry.url).sort(), [
    SCOPE,
    `${SCOPE}content/course.json`,
    `${SCOPE}index.html`,
    `${SCOPE}src/main.js`,
  ]);
  assert.ok(fileFetches.every((entry) => entry.cache === 'reload'));
  assert.deepEqual(await cacheNames(caches), [`bolo-${V1}`, 'bolo-meta']);
  assert.equal(worker.calls.skipWaiting, 1);
  assert.equal(worker.calls.claim, 1);

  network.setOnline(false);
  assert.equal(await bodyOf(worker.request(`${SCOPE}src/main.js`)), 'main v1');
});

test('first install fails cleanly when the precache manifest is missing', async () => {
  const caches = new FakeCacheStorage();
  const network = createFakeNetwork();
  network.serve(`${SCOPE}index.html`, '<h1>dev</h1>');
  const worker = startWorker({ caches, network });

  await assert.rejects(worker.install(), /manifest/i);
  assert.equal(worker.calls.skipWaiting, 0);
  assert.deepEqual(await cacheNames(caches), []);
});

test('first install deletes the partial cache when a file cannot be downloaded', async () => {
  const caches = new FakeCacheStorage();
  const network = createFakeNetwork();
  deploySite(network, { version: V1, files: SITE_V1 });
  network.serve(`${SCOPE}src/main.js`, 'server error', 500);
  const worker = startWorker({ caches, network });

  await assert.rejects(worker.install(), /src\/main\.js/);
  assert.deepEqual(await cacheNames(caches), []);
});

test('fetch answers from the current version and ignores the query string', async () => {
  const { worker, network } = await installedWorker();

  assert.equal(await bodyOf(worker.request(`${SCOPE}index.html?utm=1`)), '<h1>v1</h1>');
  assert.equal(await bodyOf(worker.request(`${SCOPE}?sw`, { mode: 'navigate' })), '<h1>v1</h1>');
  assert.deepEqual(network.requests, []);
});

test('fetch falls through to the network on a cache miss', async () => {
  const { worker, network } = await installedWorker();
  network.serve(`${SCOPE}extra.txt`, 'from network');

  assert.equal(await bodyOf(worker.request(`${SCOPE}extra.txt`)), 'from network');
  assert.deepEqual(network.requests.map((entry) => entry.url), [`${SCOPE}extra.txt`]);
});

test('an offline navigation falls back to the cached index.html', async () => {
  const { worker, network } = await installedWorker();
  network.setOnline(false);

  assert.equal(await bodyOf(worker.request(`${SCOPE}lesson/w01d1`, { mode: 'navigate' })), '<h1>v1</h1>');
  await assert.rejects(worker.request(`${SCOPE}missing.js`), /Failed to fetch/);
});

test('non-GET, cross-origin and out-of-scope requests go to the network untouched', async () => {
  const { worker } = await installedWorker();

  assert.equal(await worker.request(`${SCOPE}index.html`, { method: 'POST' }), null);
  assert.equal(await worker.request('https://fonts.example.com/app/index.html'), null);
  assert.equal(await worker.request(`${ORIGIN}/other-site/index.html`), null);
});

test('an update check with the same version changes nothing', async () => {
  const { worker, network, caches, windowClient } = await installedWorker();

  const reply = await worker.message({ type: 'CHECK_FOR_UPDATE' });

  assert.deepEqual(reply, { ok: true, status: 'current', version: V1 });
  assert.deepEqual(network.requests, [{ url: MANIFEST_URL, cache: 'no-store' }]);
  assert.deepEqual(windowClient.received, []);
  assert.deepEqual(await cacheNames(caches), [`bolo-${V1}`, 'bolo-meta']);
});

test('an update check downloads a new version as pending and announces it', async () => {
  const { worker, network, caches, windowClient } = await installedWorker();
  deploySite(network, { version: V2, files: SITE_V2 });

  const reply = await worker.message({ type: 'CHECK_FOR_UPDATE' });

  assert.deepEqual(reply, { ok: true, status: 'ready', version: V2 });
  assert.deepEqual(windowClient.received, [{ type: 'UPDATE_READY', version: V2 }]);
  assert.ok(network.requests.filter((entry) => entry.url !== MANIFEST_URL).every((entry) => entry.cache === 'reload'));
  assert.deepEqual(await cacheNames(caches), [`bolo-${V1}`, `bolo-${V2}`, 'bolo-meta']);
  assert.equal(await bodyOf(worker.request(`${SCOPE}src/main.js`)), 'main v1');
});

test('a failed update download deletes the partial cache and keeps the current version', async () => {
  const { worker, network, caches, windowClient } = await installedWorker();
  deploySite(network, { version: V2, files: SITE_V2 });
  network.serve(`${SCOPE}content/course.json`, 'server error', 503);

  const reply = await worker.message({ type: 'CHECK_FOR_UPDATE' });

  assert.equal(reply.ok, false);
  assert.match(reply.error, /content\/course\.json/);
  assert.deepEqual(windowClient.received, []);
  assert.deepEqual(await cacheNames(caches), [`bolo-${V1}`, 'bolo-meta']);
  assert.equal(await bodyOf(worker.request(`${SCOPE}src/main.js`)), 'main v1');
});

test('an update check while offline reports the failure and keeps the current version', async () => {
  const { worker, network } = await installedWorker();
  network.setOnline(false);

  const reply = await worker.message({ type: 'CHECK_FOR_UPDATE' });

  assert.equal(reply.ok, false);
  assert.equal(await bodyOf(worker.request(`${SCOPE}index.html`)), '<h1>v1</h1>');
});

test('APPLY_UPDATE promotes the pending version and deletes older caches', async () => {
  const { worker, network, caches } = await installedWorker();
  deploySite(network, { version: V2, files: SITE_V2 });
  await worker.message({ type: 'CHECK_FOR_UPDATE' });

  const reply = await worker.message({ type: 'APPLY_UPDATE' });

  assert.deepEqual(reply, { ok: true, status: 'applied', version: V2 });
  assert.deepEqual(await cacheNames(caches), [`bolo-${V2}`, 'bolo-meta']);
  network.setOnline(false);
  assert.equal(await bodyOf(worker.request(`${SCOPE}src/main.js`)), 'main v2');
});

test('APPLY_UPDATE without a pending version acknowledges the current version', async () => {
  const { worker } = await installedWorker();

  assert.deepEqual(await worker.message({ type: 'APPLY_UPDATE' }), { ok: true, status: 'applied', version: V1 });
});

test('the next navigation promotes the pending version', async () => {
  const { worker, network, caches } = await installedWorker();
  deploySite(network, { version: V2, files: SITE_V2 });
  await worker.message({ type: 'CHECK_FOR_UPDATE' });
  network.setOnline(false);

  assert.equal(await bodyOf(worker.request(SCOPE, { mode: 'navigate' })), '<h1>v2</h1>');
  assert.equal(await bodyOf(worker.request(`${SCOPE}src/main.js`)), 'main v2');
  assert.deepEqual(await cacheNames(caches), [`bolo-${V2}`, 'bolo-meta']);
});

test('a newer download replaces an older pending version', async () => {
  const { worker, network, caches, windowClient } = await installedWorker();
  deploySite(network, { version: V2, files: SITE_V2 });
  await worker.message({ type: 'CHECK_FOR_UPDATE' });
  deploySite(network, { version: V3, files: SITE_V3 });

  const reply = await worker.message({ type: 'CHECK_FOR_UPDATE' });

  assert.deepEqual(reply, { ok: true, status: 'ready', version: V3 });
  assert.deepEqual(windowClient.received.at(-1), { type: 'UPDATE_READY', version: V3 });
  assert.deepEqual(await cacheNames(caches), [`bolo-${V1}`, `bolo-${V3}`, 'bolo-meta']);
});

test('version pointers survive the worker being restarted', async () => {
  const { network, caches } = await installedWorker();
  const first = startWorker({ caches, network });
  deploySite(network, { version: V2, files: SITE_V2 });
  await first.message({ type: 'CHECK_FOR_UPDATE' });

  const restarted = startWorker({ caches, network });
  network.setOnline(false);
  assert.equal(await bodyOf(restarted.request(`${SCOPE}src/main.js`)), 'main v1');
  assert.equal(await bodyOf(restarted.request(SCOPE, { mode: 'navigate' })), '<h1>v2</h1>');

  const reinstalled = startWorker({ caches, network });
  network.setOnline(true);
  network.requests.length = 0;
  await reinstalled.install();
  assert.deepEqual(network.requests, []);
  assert.equal(reinstalled.calls.skipWaiting, 1);
  assert.equal(await bodyOf(reinstalled.request(`${SCOPE}src/main.js`)), 'main v2');
});
