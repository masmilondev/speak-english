import { platformError } from './platform-error.js';

const DB_NAME = 'bolo-recordings';
const DB_VERSION = 1;
const STORE = 'recordings';
const SAVED_AT_INDEX = 'savedAt';
const META = 'meta';
const BLOB = 'blob';

function openDatabase() {
  const factory = globalThis.indexedDB;
  if (!factory) {
    return Promise.reject(platformError('DB_UNAVAILABLE', 'IndexedDB is not available in this browser'));
  }
  return new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      // Each recording is two records: ['meta', id] and ['blob', id]. Only metadata records have a
      // savedAt field, so the index (and listing through it) never reads a blob record.
      request.result.createObjectStore(STORE).createIndex(SAVED_AT_INDEX, 'savedAt');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => {
      reject(platformError('DB_FAILED', 'Could not open the recordings database', request.error));
    };
  });
}

async function withStore(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const fail = () => {
        reject(platformError('DB_FAILED', 'A recordings database operation failed', transaction.error));
      };
      let result;
      const request = operation(transaction.objectStore(STORE));
      if (request) {
        request.onsuccess = () => {
          result = request.result;
        };
      }
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  } finally {
    db.close();
  }
}

function requireId(id) {
  if (typeof id !== 'string' || id === '') throw new TypeError('A recording id must be a non-empty string');
}

function createId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function validateRecording({ lessonId, label, blob, seconds, createdOn }) {
  if (lessonId !== null && typeof lessonId !== 'string') throw new TypeError('lessonId must be a string or null');
  if (typeof label !== 'string') throw new TypeError('label must be a string');
  if (typeof Blob === 'undefined' || !(blob instanceof Blob) || blob.size === 0) {
    throw new TypeError('blob must be a non-empty Blob');
  }
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    throw new TypeError('seconds must be a non-negative number');
  }
  if (typeof createdOn !== 'string' || createdOn === '') throw new TypeError('createdOn must be a non-empty string');
}

export async function saveRecording({ lessonId = null, label = '', blob, seconds, createdOn } = {}) {
  validateRecording({ lessonId, label, blob, seconds, createdOn });
  const id = createId();
  const metadata = { id, lessonId, label, seconds, createdOn, mimeType: blob.type, size: blob.size, savedAt: Date.now() };
  await withStore('readwrite', (store) => {
    store.put(metadata, [META, id]);
    store.put({ blob }, [BLOB, id]);
  });
  return id;
}

export async function listRecordings() {
  const records = await withStore('readonly', (store) => store.index(SAVED_AT_INDEX).getAll());
  return records.reverse();
}

export async function getRecordingBlob(id) {
  requireId(id);
  const record = await withStore('readonly', (store) => store.get([BLOB, id]));
  return record ? record.blob : null;
}

export async function deleteRecording(id) {
  requireId(id);
  await withStore('readwrite', (store) => {
    store.delete([META, id]);
    store.delete([BLOB, id]);
  });
}
