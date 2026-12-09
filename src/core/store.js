import { createInitialState, migrate } from './state.js';
import { platformError } from './platform-error.js';

const BACKUP_FORMAT = 'bolo-backup';
const BACKUP_VERSION = 1;

function isStorageBackend(backend) {
  return (
    typeof backend === 'object' &&
    backend !== null &&
    typeof backend.getItem === 'function' &&
    typeof backend.setItem === 'function'
  );
}

function deepFreeze(value) {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

// Text that is not JSON cannot be repaired, so the learner starts from a fresh state.
function parseSavedState(text) {
  if (text === null || text === undefined) return createInitialState();
  try {
    return migrate(JSON.parse(text));
  } catch (error) {
    if (error instanceof SyntaxError) return createInitialState();
    throw error;
  }
}

function parseBackup(json) {
  if (typeof json !== 'string') {
    throw platformError('IMPORT_INVALID', 'The backup must be text.');
  }
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw platformError('IMPORT_INVALID', 'The backup is not valid JSON.', error);
  }
  const isBackup =
    typeof parsed === 'object' &&
    parsed !== null &&
    parsed.format === BACKUP_FORMAT &&
    typeof parsed.state === 'object' &&
    parsed.state !== null &&
    !Array.isArray(parsed.state);
  if (!isBackup) {
    throw platformError('IMPORT_INVALID', 'This file is not a Bolo backup.');
  }
  return migrate(parsed.state);
}

export function createStore({ backend = globalThis.localStorage, key = 'bolo.state.v1' } = {}) {
  if (!isStorageBackend(backend)) {
    throw platformError(
      'STORAGE_UNAVAILABLE',
      'createStore needs a storage backend with getItem and setItem (localStorage is not available).',
    );
  }
  if (typeof key !== 'string' || key === '') {
    throw new TypeError('createStore expects a non-empty string key');
  }

  let current = deepFreeze(parseSavedState(backend.getItem(key)));
  const listeners = new Set();

  function notify() {
    const errors = [];
    for (const listener of [...listeners]) {
      try {
        listener(current);
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1) throw new AggregateError(errors, 'Several state listeners failed.');
  }

  function commit(nextState) {
    try {
      backend.setItem(key, JSON.stringify(nextState));
    } catch (error) {
      throw platformError('STORAGE_WRITE_FAILED', 'Could not save your progress on this device.', error);
    }
    current = deepFreeze(nextState);
    notify();
    return current;
  }

  return {
    get() {
      return current;
    },

    update(mutator) {
      if (typeof mutator !== 'function') {
        throw new TypeError('update expects a mutator function');
      }
      const draft = structuredClone(current);
      const result = mutator(draft);
      if (typeof result?.then === 'function') {
        throw new TypeError('update mutators must be synchronous');
      }
      return commit(draft);
    },

    subscribe(listener) {
      if (typeof listener !== 'function') {
        throw new TypeError('subscribe expects a listener function');
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    exportJson() {
      return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, state: current }, null, 2);
    },

    importJson(json) {
      return commit(parseBackup(json));
    },

    reset() {
      return commit(createInitialState());
    },
  };
}
