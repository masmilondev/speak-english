import { h, bnDuration } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { createRecorder, isRecordingSupported } from '../../core/recorder.js';
import { saveRecording } from '../../core/recordings-db.js';
import { stopSpeaking } from '../../core/speech.js';
import { toDateKey } from '../../core/dates.js';
import { remainingSeconds, elapsedShare } from '../../core/learn-countdown.js';

const TICK_MS = 250;

const MIC_MESSAGES = {
  MIC_DENIED:
    'মাইক্রোফোনের অনুমতি নেই, তাই রেকর্ড হচ্ছে না। টাইমার চলছে, জোরে বলো। রেকর্ড করতে চাইলে ব্রাউজারের সাইট সেটিংসে মাইক্রোফোন চালু করো।',
  MIC_UNAVAILABLE: 'মাইক্রোফোন খোলা গেল না, তাই রেকর্ড হচ্ছে না। টাইমার চলছে, জোরে বলো।',
};

/**
 * Countdown for a timed talk, with recording when the browser allows it: start, stop (automatic at
 * zero), play back, save. `autoSave` saves the recording as soon as it stops. Returns `{ element, destroy }`.
 */
export function talkRecorder(ctx, { seconds, lessonId, label, autoSave = false, onFinish = () => {} }) {
  if (!Number.isInteger(seconds) || seconds <= 0) throw new RangeError('talkRecorder(): seconds must be above 0');
  if (typeof label !== 'string' || label === '') throw new TypeError('talkRecorder(): label is required');

  const canRecord = isRecordingSupported();
  let phase = 'idle';
  let recorder = null;
  let startedAt = 0;
  let timer = null;
  let audioUrl = null;
  let disposed = false;

  const time = h('p', { class: 'talk__time', role: 'timer' }, bnDuration(seconds));
  const fill = h('div', { class: 'meter__fill' });
  const dot = h('span', { class: 'talk__dot', 'aria-hidden': 'true' });
  const statusText = h('span', {});
  const status = h('p', { class: 'talk__status', role: 'status' }, dot, statusText);
  const mainLabel = h('span', {}, 'শুরু করো');
  const mainIcon = h('span', { class: 'talk__icon' }, icon(canRecord ? 'mic' : 'timer', { size: 20 }));
  const mainButton = h('button', { class: 'btn btn--primary btn--block', type: 'button' }, mainIcon, mainLabel);
  const result = h('div', { class: 'stack talk__result' });
  const element = h(
    'div',
    { class: 'card stack talk' },
    time,
    h('div', { class: 'meter', 'aria-hidden': 'true' }, fill),
    status,
    mainButton,
    result,
  );

  function setStatus(text, recording = false) {
    statusText.textContent = text;
    dot.hidden = !recording;
  }

  function setMain(text, iconName) {
    mainLabel.textContent = text;
    mainIcon.replaceChildren(icon(iconName, { size: 20 }));
  }

  function showTime(now) {
    time.textContent = bnDuration(remainingSeconds(seconds, startedAt, now));
    fill.style.width = `${elapsedShare(seconds, startedAt, now) * 100}%`;
  }

  function releaseAudio() {
    if (audioUrl !== null) URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }

  function reset() {
    releaseAudio();
    phase = 'idle';
    result.replaceChildren();
    time.textContent = bnDuration(seconds);
    fill.style.width = '0%';
    setMain('শুরু করো', canRecord ? 'mic' : 'timer');
    mainButton.hidden = false;
    mainButton.disabled = false;
    if (!canRecord) {
      setStatus('এই ব্রাউজারে রেকর্ড করা যায় না, তাই শুধু টাইমার চলবে। জোরে বলো।');
    } else if (autoSave) {
      setStatus('শুরু করলে টাইমার চলবে, তোমার কথা রেকর্ড হবে আর শেষে নিজে থেকেই সেভ হবে।');
    } else {
      setStatus('শুরু করলে টাইমার চলবে আর তোমার কথা রেকর্ড হবে।');
    }
  }

  // A failed save leaves the save button visible so the learner can try again, in both modes.
  async function saveTake(take, saveButton, saveStatus) {
    saveButton.disabled = true;
    saveStatus.textContent = 'সেভ হচ্ছে…';
    try {
      await saveRecording({ lessonId, label, blob: take.blob, seconds: take.seconds, createdOn: toDateKey() });
      if (disposed) return;
      saveButton.remove();
      saveStatus.replaceChildren('রেকর্ডিং সেভ হয়েছে। ', h('a', { href: '#/recordings' }, 'রেকর্ডিংগুলো দেখো'));
    } catch (error) {
      console.error('Saving the recording failed', error);
      if (disposed) return;
      saveStatus.textContent = 'রেকর্ডিং সেভ করা গেল না। ফোনে জায়গা আছে কি না দেখে আবার চেষ্টা করো।';
      saveButton.hidden = false;
      saveButton.disabled = false;
    }
  }

  function showTake(take) {
    if (take.blob.size === 0) {
      result.replaceChildren(h('p', {}, 'কিছু রেকর্ড হয়নি। আবার বলে দেখো।'));
      return;
    }
    audioUrl = URL.createObjectURL(take.blob);
    const saveStatus = h('p', { class: 'talk__save-status', role: 'status' });
    const saveButton = h(
      'button',
      { class: 'btn btn--quiet', type: 'button', hidden: autoSave },
      icon('download', { size: 20 }),
      'রেকর্ডিং সেভ করো',
    );
    saveButton.addEventListener('click', () => saveTake(take, saveButton, saveStatus));
    result.replaceChildren(
      h('p', { class: 'talk__label' }, 'নিজের কথা শোনো'),
      h('audio', { class: 'talk__audio', controls: true, preload: 'metadata', src: audioUrl }),
      saveButton,
      saveStatus,
    );
    if (autoSave) saveTake(take, saveButton, saveStatus);
  }

  async function finish(timeUp) {
    if (phase !== 'running') return;
    phase = 'done';
    clearInterval(timer);
    timer = null;
    mainButton.hidden = true;
    setStatus(timeUp ? 'সময় শেষ।' : 'থামানো হয়েছে।');
    const active = recorder;
    recorder = null;
    if (active !== null) {
      try {
        const take = await active.stop();
        if (!disposed) showTake(take);
      } catch (error) {
        console.error('Stopping the recording failed', error);
        if (!disposed) result.replaceChildren(h('p', {}, 'রেকর্ডিং ঠিকমতো শেষ হয়নি। আবার বলে দেখো।'));
      }
    }
    if (disposed) return;
    result.append(h('button', { class: 'btn btn--quiet', type: 'button', onClick: reset }, 'আবার বলো'));
    onFinish();
  }

  function runTimer(recording) {
    phase = 'running';
    startedAt = Date.now();
    showTime(startedAt);
    setMain('থামাও', 'stop');
    mainButton.disabled = false;
    if (recording) setStatus('রেকর্ড হচ্ছে। বলতে থাকো।', true);
    timer = setInterval(() => {
      const now = Date.now();
      showTime(now);
      if (remainingSeconds(seconds, startedAt, now) === 0) finish(true);
    }, TICK_MS);
  }

  async function start() {
    phase = 'starting';
    mainButton.disabled = true;
    stopSpeaking();
    if (!canRecord) {
      runTimer(false);
      return;
    }
    setStatus('মাইক্রোফোন চালু হচ্ছে…');
    const candidate = createRecorder();
    recorder = candidate;
    try {
      await candidate.start();
    } catch (error) {
      if (disposed || error?.code === 'RECORDING_CANCELED') return;
      recorder = null;
      const message = MIC_MESSAGES[error?.code];
      if (message === undefined) console.error('Recording could not start', error);
      runTimer(false);
      setStatus(message ?? MIC_MESSAGES.MIC_UNAVAILABLE);
      return;
    }
    if (!disposed) runTimer(true);
  }

  mainButton.addEventListener('click', () => {
    if (phase === 'idle') start();
    else if (phase === 'running') finish(false);
  });
  reset();

  return {
    element,
    destroy() {
      disposed = true;
      clearInterval(timer);
      recorder?.cancel();
      recorder = null;
      releaseAudio();
    },
  };
}
