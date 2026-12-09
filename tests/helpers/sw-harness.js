import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const WORKER_SOURCE = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');

export const ORIGIN = 'https://example.test';
export const SCOPE = `${ORIGIN}/app/`;

export function deploySite(network, { version, files }) {
  for (const [path, body] of Object.entries(files)) network.serve(SCOPE + path, body);
  network.serve(SCOPE, files['index.html']);
  const manifest = { version, files: ['./', ...Object.keys(files).map((path) => `./${path}`)] };
  network.serve(`${SCOPE}precache-manifest.json`, JSON.stringify(manifest));
}

export function createWindowClient() {
  const received = [];
  return {
    received,
    postMessage(message) {
      received.push(structuredClone(message));
    },
  };
}

export function startWorker({ caches, network, windows = [] }) {
  const listeners = new Map();
  const calls = { skipWaiting: 0, claim: 0 };
  const sandbox = {
    caches,
    fetch: network.fetch,
    Response,
    URL,
    console,
    location: new URL(`${SCOPE}sw.js`),
    registration: { scope: SCOPE },
    clients: {
      async matchAll(options) {
        if (options?.type !== 'window') throw new Error('The worker should only message window clients');
        return windows;
      },
      async claim() {
        calls.claim += 1;
      },
    },
    async skipWaiting() {
      calls.skipWaiting += 1;
    },
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
  };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(WORKER_SOURCE, sandbox, { filename: 'sw.js' });

  function dispatch(type, event) {
    for (const listener of listeners.get(type) ?? []) listener(event);
  }

  async function dispatchExtendable(type, fields = {}) {
    const pending = [];
    dispatch(type, { ...fields, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  }

  return {
    calls,
    install: () => dispatchExtendable('install'),
    activate: () => dispatchExtendable('activate'),
    async request(url, { mode = 'cors', method = 'GET' } = {}) {
      let response = null;
      dispatch('fetch', {
        request: { url, mode, method },
        respondWith: (promise) => {
          response = Promise.resolve(promise);
        },
        waitUntil: () => {},
      });
      return response;
    },
    async message(data) {
      const replies = [];
      const port = { postMessage: (reply) => replies.push(structuredClone(reply)) };
      await dispatchExtendable('message', { data, ports: [port] });
      return replies[0];
    },
  };
}
