import { getRecordingBlob } from '../../core/recordings-db.js';
import { platformError } from '../../core/platform-error.js';

/**
 * Plays one saved recording at a time. A recording's audio is read from the database only when it
 * is played, and its object URL is revoked as soon as playback stops or ends, or the player is disposed.
 * `onChange(id, playing)` is called whenever a recording starts or stops.
 */
export function createRecordingPlayer({ onChange }) {
  if (typeof onChange !== 'function') {
    throw new TypeError('createRecordingPlayer(): onChange is required');
  }

  const audio = new Audio();
  let currentId = null;
  let objectUrl = null;
  let request = 0;

  function release() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (objectUrl !== null) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  }

  function stop() {
    request += 1;
    const stoppedId = currentId;
    currentId = null;
    release();
    if (stoppedId !== null) onChange(stoppedId, false);
  }

  // Rejects when the recording is gone or cannot be played; the player is stopped by then.
  async function play(id) {
    stop();
    const ticket = request;
    currentId = id;
    onChange(id, true);
    try {
      const blob = await getRecordingBlob(id);
      if (ticket !== request) return;
      if (blob === null) {
        throw platformError('RECORDING_MISSING', `Recording ${id} has no audio`);
      }
      objectUrl = URL.createObjectURL(blob);
      audio.src = objectUrl;
      await audio.play();
    } catch (error) {
      if (ticket !== request) return;
      stop();
      throw error;
    }
  }

  audio.addEventListener('ended', stop);

  return {
    play,
    stop,
    isPlaying: (id) => currentId === id,
    dispose() {
      stop();
      audio.removeEventListener('ended', stop);
    },
  };
}
