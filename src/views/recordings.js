import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { emptyState } from '../components/empty-state.js';
import { deleteRecording, listRecordings } from '../core/recordings-db.js';
import { createRecordingPlayer } from '../components/tools/recording-player.js';
import { recordingRow } from '../components/tools/recording-row.js';

const LOAD_FAILED_MESSAGES = {
  DB_UNAVAILABLE: 'এই ব্রাউজারে রেকর্ডিং রাখার জায়গা বন্ধ আছে। Incognito মোড থেকে বের হয়ে আবার খোলো।',
};
const LOAD_FAILED_FALLBACK = 'রেকর্ডিংগুলো খোলা গেল না। একটু পরে আবার চেষ্টা করো।';

const EMPTY = {
  title: 'এখনো কোনো রেকর্ডিং নেই',
  body: 'Lesson-এর "নিজে বলো" ধাপে নিজের কথা রেকর্ড করলে সেটা এখানে জমা থাকবে।',
  actionLabel: 'আজকের lesson-এ যাও',
  href: '#/',
};

function loadFailed(ctx, error) {
  return h(
    'section',
    { class: 'empty empty--error', role: 'alert' },
    h('p', {}, LOAD_FAILED_MESSAGES[error?.code] ?? LOAD_FAILED_FALLBACK),
    h('button', { class: 'btn btn--primary', type: 'button', onClick: () => ctx.navigate('/recordings') }, 'আবার চেষ্টা করো'),
  );
}

export async function mount(root, ctx) {
  const header = pageHeader({ title: 'রেকর্ডিং', backTo: '#/tools', backLabel: 'আরও' });
  const deviceNote = h('p', { class: 'muted' }, 'রেকর্ডিংগুলো শুধু এই ফোনেই থাকে, ব্যাকআপ ফাইলেও যায় না।');

  let recordings;
  try {
    recordings = await listRecordings();
  } catch (error) {
    console.error('Listing recordings failed', error);
    root.append(header, h('div', { class: 'stack' }, deviceNote, loadFailed(ctx, error)));
    return undefined;
  }

  const rows = new Map();
  const list = h('ul', { class: 'ruled-list' });
  const body = h('div', { class: 'stack' }, deviceNote, list);
  const player = createRecordingPlayer({
    onChange: (id, playing) => rows.get(id)?.setPlaying(playing),
  });

  const showEmptyIfNone = () => {
    if (rows.size === 0) list.replaceWith(emptyState(EMPTY));
  };

  const toggle = (recording) => {
    if (player.isPlaying(recording.id)) {
      player.stop();
      return;
    }
    player.play(recording.id).catch((error) => {
      console.error('Playing a recording failed', error);
      ctx.toast(
        error?.code === 'RECORDING_MISSING'
          ? 'এই রেকর্ডিংটার শব্দ আর পাওয়া যাচ্ছে না।'
          : 'রেকর্ডিংটা চালানো গেল না। আবার চেষ্টা করো।',
      );
    });
  };

  const remove = async (recording) => {
    if (player.isPlaying(recording.id)) player.stop();
    try {
      await deleteRecording(recording.id);
    } catch (error) {
      console.error('Deleting a recording failed', error);
      ctx.toast('রেকর্ডিংটা মুছে ফেলা গেল না। আবার চেষ্টা করো।');
      return;
    }
    rows.get(recording.id)?.element.remove();
    rows.delete(recording.id);
    ctx.toast('রেকর্ডিংটা মুছে ফেলা হয়েছে।');
    showEmptyIfNone();
    header.querySelector('h1')?.focus();
  };

  for (const recording of recordings) {
    const row = recordingRow(recording, { onToggle: toggle, onDelete: remove });
    rows.set(recording.id, row);
    list.append(row.element);
  }
  showEmptyIfNone();

  root.append(header, body);

  return () => {
    player.dispose();
  };
}
