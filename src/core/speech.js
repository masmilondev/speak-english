import { platformError } from './platform-error.js';

const PREFERRED_LANGS = ['en-us', 'en-gb', 'en-in'];
const VOICES_TIMEOUT_MS = 2000;
const MIN_RATE = 0.1;
const MAX_RATE = 10;

// Chrome can garbage-collect an utterance nobody references before its 'end' event fires.
let activeUtterance = null;
let speakRequest = 0;

export function isSpeechSupported() {
  return (
    typeof globalThis.speechSynthesis === 'object' &&
    globalThis.speechSynthesis !== null &&
    typeof globalThis.SpeechSynthesisUtterance === 'function'
  );
}

function normalizeLang(lang) {
  return String(lang ?? '').replace('_', '-').toLowerCase();
}

function langRank(voice) {
  const index = PREFERRED_LANGS.indexOf(normalizeLang(voice.lang));
  return index === -1 ? PREFERRED_LANGS.length : index;
}

// Chrome and Android fill the voice list asynchronously and do not always fire 'voiceschanged'.
function waitForVoices(synth) {
  const voices = synth.getVoices();
  if (voices.length > 0 || typeof synth.addEventListener !== 'function') return Promise.resolve(voices);
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(finish, VOICES_TIMEOUT_MS);
    synth.addEventListener('voiceschanged', finish);
  });
}

async function loadEnglishVoices() {
  const voices = await waitForVoices(globalThis.speechSynthesis);
  const seen = new Set();
  const english = [];
  for (const voice of voices) {
    if (!normalizeLang(voice.lang).startsWith('en') || seen.has(voice.voiceURI)) continue;
    seen.add(voice.voiceURI);
    english.push(voice);
  }
  // Local voices first within a language: network voices fail offline.
  return english.sort((a, b) => langRank(a) - langRank(b) || Number(b.localService) - Number(a.localService));
}

export async function listEnglishVoices() {
  if (!isSpeechSupported()) return [];
  const voices = await loadEnglishVoices();
  return voices.map(({ voiceURI, name, lang }) => ({ voiceURI, name, lang }));
}

function validateSpeakInput(text, rate, voiceURI) {
  if (typeof text !== 'string' || text.trim() === '') throw new TypeError('speak() needs non-empty text');
  if (typeof rate !== 'number' || !Number.isFinite(rate)) throw new TypeError('rate must be a finite number');
  if (voiceURI !== null && typeof voiceURI !== 'string') throw new TypeError('voiceURI must be a string or null');
}

export async function speak(text, { rate = 1, voiceURI = null } = {}) {
  validateSpeakInput(text, rate, voiceURI);
  if (!isSpeechSupported()) {
    throw platformError('SPEECH_UNSUPPORTED', 'Speech synthesis is not available in this browser');
  }
  speakRequest += 1;
  const request = speakRequest;
  const voices = await loadEnglishVoices();
  if (request !== speakRequest) return;

  const synth = globalThis.speechSynthesis;
  synth.cancel();
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  const voice = voices.find((candidate) => candidate.voiceURI === voiceURI) ?? voices[0];
  if (voice) utterance.voice = voice;
  utterance.lang = voice ? voice.lang : 'en-US';
  utterance.rate = Math.min(MAX_RATE, Math.max(MIN_RATE, rate));

  await new Promise((resolve, reject) => {
    const settle = (error) => {
      utterance.onend = null;
      utterance.onerror = null;
      if (activeUtterance === utterance) activeUtterance = null;
      if (error) reject(error);
      else resolve();
    };
    utterance.onend = () => settle();
    utterance.onerror = (event) => {
      if (event.error === 'canceled' || event.error === 'interrupted') settle();
      else settle(platformError('SPEECH_FAILED', `Speech synthesis failed: ${event.error}`));
    };
    activeUtterance = utterance;
    synth.speak(utterance);
  });
}

export function stopSpeaking() {
  speakRequest += 1;
  if (isSpeechSupported()) globalThis.speechSynthesis.cancel();
}
