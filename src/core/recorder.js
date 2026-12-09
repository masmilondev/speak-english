import { platformError } from './platform-error.js';

// Chrome and Firefox record webm/opus; Safari only records mp4.
const MIME_TYPE_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

export function isRecordingSupported() {
  return (
    typeof globalThis.MediaRecorder === 'function' &&
    typeof globalThis.navigator?.mediaDevices?.getUserMedia === 'function'
  );
}

function pickMimeType() {
  const { MediaRecorder } = globalThis;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
  return MIME_TYPE_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

function stopTracks(stream) {
  for (const track of stream.getTracks()) track.stop();
}

function detachHandlers(recorder) {
  recorder.ondataavailable = null;
  recorder.onstop = null;
  recorder.onerror = null;
}

async function openMicrophone() {
  try {
    return await globalThis.navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    if (error && error.name === 'NotAllowedError') {
      throw platformError('MIC_DENIED', 'Microphone permission was denied', error);
    }
    throw platformError('MIC_UNAVAILABLE', 'The microphone could not be opened', error);
  }
}

function beginSession(stream) {
  const preferredType = pickMimeType();
  let recorder;
  try {
    recorder = new globalThis.MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
  } catch (error) {
    stopTracks(stream);
    throw platformError('MIC_UNAVAILABLE', 'Recording could not start', error);
  }
  const session = { stream, recorder, preferredType, chunks: [], startedAt: Date.now() };
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) session.chunks.push(event.data);
  };
  try {
    recorder.start();
  } catch (error) {
    detachHandlers(recorder);
    stopTracks(stream);
    throw platformError('MIC_UNAVAILABLE', 'Recording could not start', error);
  }
  return session;
}

function finishSession(session, endedAt) {
  const { recorder, chunks, preferredType } = session;
  const mimeType = recorder.mimeType || preferredType || (chunks[0] && chunks[0].type) || '';
  const blob = new Blob(chunks, mimeType ? { type: mimeType } : {});
  return { blob, seconds: Math.round((endedAt - session.startedAt) / 100) / 10, mimeType };
}

export function createRecorder() {
  let session = null;
  let starting = false;
  let startAttempt = 0;

  async function start() {
    if (session !== null || starting) throw platformError('RECORDER_BUSY', 'The recorder is already running');
    if (!isRecordingSupported()) {
      throw platformError('MIC_UNAVAILABLE', 'Recording is not supported in this browser');
    }
    starting = true;
    startAttempt += 1;
    const attempt = startAttempt;
    try {
      const stream = await openMicrophone();
      if (attempt !== startAttempt) {
        stopTracks(stream);
        throw platformError('RECORDING_CANCELED', 'Recording was canceled before it started');
      }
      session = beginSession(stream);
    } finally {
      starting = false;
    }
  }

  function stop() {
    if (session === null) return Promise.reject(platformError('NOT_RECORDING', 'The recorder is not recording'));
    const active = session;
    const endedAt = Date.now();
    session = null;
    return new Promise((resolve, reject) => {
      const { recorder } = active;
      const settle = (error) => {
        detachHandlers(recorder);
        stopTracks(active.stream);
        if (error) reject(error);
        else resolve(finishSession(active, endedAt));
      };
      recorder.onstop = () => settle();
      recorder.onerror = (event) => settle(platformError('RECORDING_FAILED', 'Recording failed', event.error));
      if (recorder.state === 'inactive') {
        settle();
        return;
      }
      try {
        recorder.stop();
      } catch (error) {
        settle(platformError('RECORDING_FAILED', 'Recording could not be stopped', error));
      }
    });
  }

  function cancel() {
    startAttempt += 1;
    if (session === null) return;
    const { recorder, stream } = session;
    session = null;
    detachHandlers(recorder);
    if (recorder.state !== 'inactive') recorder.stop();
    stopTracks(stream);
  }

  function isRecording() {
    return session !== null && session.recorder.state === 'recording';
  }

  return { start, stop, cancel, isRecording };
}
