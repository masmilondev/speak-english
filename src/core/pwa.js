import { platformError } from './platform-error.js';

const AUTO_CHECK_INTERVAL_MS = 10 * 60 * 1000;
// The worker answers CHECK_FOR_UPDATE only after a new version has finished downloading.
const CHECK_REPLY_TIMEOUT_MS = 120000;
const APPLY_REPLY_TIMEOUT_MS = 15000;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

let registrationPromise = null;
let lastAutoCheckAt = null;
let installPrompt = null;
let installTrackingStarted = false;
const installListeners = new Set();

function isServiceWorkerSupported() {
  return typeof globalThis.navigator === 'object' && 'serviceWorker' in globalThis.navigator;
}

function shouldRegister() {
  const { hostname, search } = globalThis.location;
  return !LOCAL_HOSTNAMES.has(hostname) || new URLSearchParams(search).has('sw');
}

function whenPageLoaded() {
  if (globalThis.document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    globalThis.addEventListener('load', () => resolve(), { once: true });
  });
}

function askWorker(worker, type, timeoutMs, failureCode) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const close = () => {
      clearTimeout(timer);
      channel.port1.onmessage = null;
      channel.port1.close();
    };
    const timer = setTimeout(() => {
      close();
      reject(platformError(failureCode, `The service worker did not answer ${type} in time`));
    }, timeoutMs);
    channel.port1.onmessage = (event) => {
      close();
      const reply = event.data;
      if (reply && reply.ok === true) resolve(reply);
      else reject(platformError(failureCode, reply && typeof reply.error === 'string' ? reply.error : `${type} failed`));
    };
    try {
      worker.postMessage({ type }, [channel.port2]);
    } catch (error) {
      close();
      reject(platformError(failureCode, `Could not send ${type} to the service worker`, error));
    }
  });
}

async function activeWorker() {
  if (registrationPromise === null) return null;
  const registration = await registrationPromise;
  return registration ? registration.active : null;
}

function checkAutomatically() {
  if (globalThis.navigator.onLine === false) return;
  const now = Date.now();
  if (lastAutoCheckAt !== null && now - lastAutoCheckAt < AUTO_CHECK_INTERVAL_MS) return;
  lastAutoCheckAt = now;
  checkForUpdate().catch((error) => {
    console.warn('Bolo: update check failed', error);
  });
}

async function setUpServiceWorker(onUpdateReady) {
  if (!isServiceWorkerSupported() || !shouldRegister()) return null;
  const container = globalThis.navigator.serviceWorker;
  container.addEventListener('message', (event) => {
    const data = event.data;
    if (onUpdateReady && data && data.type === 'UPDATE_READY' && typeof data.version === 'string') {
      onUpdateReady(data.version);
    }
  });
  container.startMessages();

  await whenPageLoaded();
  const registration = await container.register('./sw.js', { scope: './' });
  globalThis.document.addEventListener('visibilitychange', () => {
    if (globalThis.document.visibilityState === 'visible') checkAutomatically();
  });
  container.ready.then(checkAutomatically);
  return registration;
}

export async function registerServiceWorker({ onUpdateReady } = {}) {
  if (onUpdateReady !== undefined && typeof onUpdateReady !== 'function') {
    throw new TypeError('onUpdateReady must be a function');
  }
  startInstallTracking();
  if (registrationPromise === null) registrationPromise = setUpServiceWorker(onUpdateReady);
  return registrationPromise;
}

export async function checkForUpdate() {
  const worker = await activeWorker();
  if (worker === null) return { status: 'unavailable', version: null };
  const reply = await askWorker(worker, 'CHECK_FOR_UPDATE', CHECK_REPLY_TIMEOUT_MS, 'UPDATE_CHECK_FAILED');
  return { status: reply.status, version: reply.version };
}

export async function applyUpdate() {
  const worker = await activeWorker();
  if (worker === null) throw platformError('UPDATE_FAILED', 'There is no active service worker to update');
  await askWorker(worker, 'APPLY_UPDATE', APPLY_REPLY_TIMEOUT_MS, 'UPDATE_FAILED');
  globalThis.location.reload();
}

function notifyInstallListeners() {
  const available = installPrompt !== null;
  for (const listener of [...installListeners]) listener(available);
}

/** Starts capturing Chrome's install prompt. Call once at boot: the event fires early and only once. */
export function startInstallTracking() {
  if (installTrackingStarted || typeof globalThis.addEventListener !== 'function') return;
  installTrackingStarted = true;
  globalThis.addEventListener('beforeinstallprompt', (event) => {
    // Keep Chrome's own mini-infobar away so the app decides when to offer installation.
    event.preventDefault();
    installPrompt = event;
    notifyInstallListeners();
  });
  globalThis.addEventListener('appinstalled', () => {
    installPrompt = null;
    notifyInstallListeners();
  });
}

export function canInstall() {
  startInstallTracking();
  return installPrompt !== null;
}

export async function promptInstall() {
  startInstallTracking();
  if (installPrompt === null) return 'unavailable';
  const prompt = installPrompt;
  // A captured prompt can be shown only once.
  installPrompt = null;
  notifyInstallListeners();
  await prompt.prompt();
  const choice = await prompt.userChoice;
  return choice.outcome;
}

export function onInstallAvailabilityChange(listener) {
  if (typeof listener !== 'function') throw new TypeError('listener must be a function');
  startInstallTracking();
  installListeners.add(listener);
  return () => {
    installListeners.delete(listener);
  };
}

export function isStandalone() {
  const displayModeMatches =
    typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(display-mode: standalone)').matches;
  return displayModeMatches || globalThis.navigator?.standalone === true;
}

export async function requestPersistentStorage() {
  const storage = globalThis.navigator?.storage;
  if (!storage || typeof storage.persist !== 'function') return false;
  if (typeof storage.persisted === 'function' && (await storage.persisted())) return true;
  return (await storage.persist()) === true;
}
