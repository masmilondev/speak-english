import { platformError } from './platform-error.js';

const MAX_LISTEN_MS = 60000;
// After stop() the engine still needs a moment to deliver the final result and 'end'.
const STOP_GRACE_MS = 1500;
const SILENT_ERRORS = new Set(['no-speech', 'aborted']);

let activeSession = null;

function getRecognitionConstructor() {
  return globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported() {
  return typeof getRecognitionConstructor() === 'function';
}

function validateOptions(lang, maxMs) {
  if (typeof lang !== 'string' || lang.trim() === '') throw new TypeError('lang must be a non-empty string');
  if (typeof maxMs !== 'number' || !Number.isFinite(maxMs) || maxMs <= 0 || maxMs > MAX_LISTEN_MS) {
    throw new TypeError(`maxMs must be a number between 1 and ${MAX_LISTEN_MS}`);
  }
}

function toRecognitionError(errorName) {
  if (errorName === 'not-allowed') return platformError('MIC_DENIED', 'Microphone permission was denied');
  return platformError('RECOGNITION_FAILED', `Speech recognition failed: ${errorName}`);
}

/** Ends the listening session in progress, if any, and releases the microphone. Its promise resolves with what was heard so far. */
export function stopListening() {
  if (activeSession !== null) activeSession.finish();
}

export async function listenOnce({ lang = 'en-US', maxMs = 8000 } = {}) {
  validateOptions(lang, maxMs);
  const Recognition = getRecognitionConstructor();
  if (typeof Recognition !== 'function') {
    throw platformError('RECOGNITION_FAILED', 'Speech recognition is not available in this browser');
  }
  if (activeSession !== null) activeSession.finish();

  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    let transcript = '';
    let stopTimer = null;
    let graceTimer = null;
    const session = {
      finish(error) {
        if (activeSession !== session) return;
        activeSession = null;
        clearTimeout(stopTimer);
        clearTimeout(graceTimer);
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
        if (error) reject(error);
        else resolve(transcript.trim());
      },
    };
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      transcript = Array.from(event.results, (result) => (result[0] ? result[0].transcript : '')).join(' ');
    };
    recognition.onerror = (event) => {
      session.finish(SILENT_ERRORS.has(event.error) ? undefined : toRecognitionError(event.error));
    };
    recognition.onend = () => session.finish();

    activeSession = session;
    stopTimer = setTimeout(() => {
      graceTimer = setTimeout(() => session.finish(), STOP_GRACE_MS);
      recognition.stop();
    }, maxMs);
    try {
      recognition.start();
    } catch (error) {
      session.finish(platformError('RECOGNITION_FAILED', 'Speech recognition could not start', error));
    }
  });
}
