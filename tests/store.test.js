import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/core/store.js';
import { createInitialState } from '../src/core/state.js';

const KEY = 'bolo.state.v1';

function createMemoryBackend(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    failWrites: false,
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      if (this.failWrites) throw new Error('QuotaExceededError');
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

test('createStore throws a clear error when no storage backend exists', () => {
  assert.equal(globalThis.localStorage, undefined);
  assert.throws(() => createStore(), { code: 'STORAGE_UNAVAILABLE' });
  assert.throws(() => createStore({ backend: {} }), { code: 'STORAGE_UNAVAILABLE' });
});

test('createStore uses globalThis.localStorage when no backend is passed', (t) => {
  globalThis.localStorage = createMemoryBackend();
  t.after(() => delete globalThis.localStorage);
  const store = createStore();
  store.update((draft) => {
    draft.settings.name = 'Karim';
  });
  assert.match(globalThis.localStorage.getItem(KEY), /Karim/);
});

test('a new store starts from the initial state', () => {
  const store = createStore({ backend: createMemoryBackend() });
  assert.deepEqual(store.get(), createInitialState());
});

test('a store loads and migrates what is saved', () => {
  const saved = JSON.stringify({ settings: { name: 'Karim', rate: 5 } });
  const store = createStore({ backend: createMemoryBackend({ [KEY]: saved }) });
  assert.equal(store.get().settings.name, 'Karim');
  assert.equal(store.get().settings.rate, 1.1);
});

test('a store starts fresh when the saved text is not JSON', () => {
  const store = createStore({ backend: createMemoryBackend({ [KEY]: '{broken' }) });
  assert.deepEqual(store.get(), createInitialState());
});

test('a custom key is respected', () => {
  const backend = createMemoryBackend();
  createStore({ backend, key: 'other' }).update((draft) => {
    draft.startedOn = '2026-01-01';
  });
  assert.equal(backend.data.has('other'), true);
  assert.equal(backend.data.has(KEY), false);
});

test('update runs the mutator on a copy, saves and returns the new state', () => {
  const backend = createMemoryBackend();
  const store = createStore({ backend });
  const before = store.get();
  const after = store.update((draft) => {
    draft.settings.name = 'Karim';
  });
  assert.equal(after.settings.name, 'Karim');
  assert.equal(store.get(), after);
  assert.equal(before.settings.name, '');
  assert.equal(JSON.parse(backend.getItem(KEY)).settings.name, 'Karim');
});

test('state returned by get cannot be changed directly', () => {
  const store = createStore({ backend: createMemoryBackend() });
  assert.throws(() => {
    store.get().settings.name = 'x';
  }, TypeError);
});

test('a failed save throws STORAGE_WRITE_FAILED and keeps the old state', () => {
  const backend = createMemoryBackend();
  const store = createStore({ backend });
  store.update((draft) => {
    draft.settings.name = 'Karim';
  });
  const notified = [];
  store.subscribe((state) => notified.push(state));
  backend.failWrites = true;
  assert.throws(
    () =>
      store.update((draft) => {
        draft.settings.name = 'Lost';
      }),
    (error) => error.code === 'STORAGE_WRITE_FAILED' && error.cause instanceof Error,
  );
  assert.equal(store.get().settings.name, 'Karim');
  assert.equal(JSON.parse(backend.getItem(KEY)).settings.name, 'Karim');
  assert.deepEqual(notified, []);
});

test('a mutator that throws leaves state unchanged and nothing saved', () => {
  const backend = createMemoryBackend();
  const store = createStore({ backend });
  const failingMutator = (draft) => {
    draft.settings.name = 'Half';
    throw new Error('boom');
  };
  assert.throws(() => store.update(failingMutator), /boom/);
  assert.equal(store.get().settings.name, '');
  assert.equal(backend.getItem(KEY), null);
});

test('update rejects a non-function and an async mutator', () => {
  const store = createStore({ backend: createMemoryBackend() });
  assert.throws(() => store.update(null), TypeError);
  assert.throws(() => store.update(async () => {}), TypeError);
  assert.deepEqual(store.get(), createInitialState());
});

test('subscribers are notified after each change until they unsubscribe', () => {
  const store = createStore({ backend: createMemoryBackend() });
  const seen = [];
  const unsubscribe = store.subscribe((state) => seen.push(state.settings.name));
  store.update((draft) => {
    draft.settings.name = 'A';
  });
  unsubscribe();
  store.update((draft) => {
    draft.settings.name = 'B';
  });
  assert.deepEqual(seen, ['A']);
  assert.throws(() => store.subscribe('nope'), TypeError);
});

test('every subscriber runs even when one throws, then the error surfaces', () => {
  const store = createStore({ backend: createMemoryBackend() });
  const seen = [];
  store.subscribe(() => {
    throw new Error('listener failed');
  });
  store.subscribe(() => seen.push('second'));
  assert.throws(() => store.update(() => {}), /listener failed/);
  assert.deepEqual(seen, ['second']);
});

test('exportJson and importJson round-trip the state', () => {
  const source = createStore({ backend: createMemoryBackend() });
  source.update((draft) => {
    draft.settings.name = 'Karim';
    draft.activity['2026-01-01'] = 3;
  });
  const backup = source.exportJson();
  const target = createStore({ backend: createMemoryBackend() });
  const seen = [];
  target.subscribe((state) => seen.push(state.settings.name));
  const imported = target.importJson(backup);
  assert.deepEqual(imported, source.get());
  assert.deepEqual(target.get(), source.get());
  assert.deepEqual(seen, ['Karim']);
});

test('importJson repairs the state inside a valid backup', () => {
  const store = createStore({ backend: createMemoryBackend() });
  const backup = JSON.stringify({ format: 'bolo-backup', version: 1, state: { settings: { dailyMinutes: 99 } } });
  assert.equal(store.importJson(backup).settings.dailyMinutes, 30);
});

test('importJson rejects text that is not a Bolo backup', () => {
  const store = createStore({ backend: createMemoryBackend() });
  store.update((draft) => {
    draft.settings.name = 'Karim';
  });
  const notBackups = [
    'not json',
    '',
    'null',
    '[]',
    '42',
    JSON.stringify({ settings: {} }),
    JSON.stringify({ format: 'other', version: 1, state: {} }),
    JSON.stringify({ format: 'bolo-backup', version: 1, state: 'x' }),
    JSON.stringify({ format: 'bolo-backup', version: 1 }),
  ];
  for (const text of notBackups) {
    assert.throws(() => store.importJson(text), { code: 'IMPORT_INVALID' }, text);
  }
  assert.throws(() => store.importJson(undefined), { code: 'IMPORT_INVALID' });
  assert.equal(store.get().settings.name, 'Karim');
});

test('importJson keeps the old state when saving fails', () => {
  const backend = createMemoryBackend();
  const store = createStore({ backend });
  const importedState = { ...createInitialState(), settings: { ...createInitialState().settings, name: 'Imported' } };
  const text = JSON.stringify({ format: 'bolo-backup', version: 1, state: importedState });
  backend.failWrites = true;
  assert.throws(() => store.importJson(text), { code: 'STORAGE_WRITE_FAILED' });
  assert.equal(store.get().settings.name, '');
});

test('reset saves and returns the initial state', () => {
  const backend = createMemoryBackend();
  const store = createStore({ backend });
  store.update((draft) => {
    draft.settings.name = 'Karim';
  });
  const seen = [];
  store.subscribe((state) => seen.push(state.settings.name));
  assert.deepEqual(store.reset(), createInitialState());
  assert.deepEqual(JSON.parse(backend.getItem(KEY)), createInitialState());
  assert.deepEqual(seen, ['']);
});
