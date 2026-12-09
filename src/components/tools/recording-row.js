import { h, bnDuration } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { confirmAction } from './confirm-action.js';
import { formatDateKey, isEnglishText, recordingDateKey } from './tools-format.js';

function describe(recording) {
  const dateKey = recordingDateKey(recording);
  const parts = [];
  if (dateKey !== null) parts.push(`${formatDateKey(dateKey)} তারিখে রেকর্ড করা`);
  if (Number.isFinite(recording.seconds)) parts.push(`দৈর্ঘ্য ${bnDuration(recording.seconds)}`);
  return parts.length > 0 ? `${parts.join(', ')}।` : null;
}

/**
 * One saved recording with a play/stop button and a delete button that asks first.
 * Returns `{ element, setPlaying(playing) }`.
 */
export function recordingRow(recording, { onToggle, onDelete }) {
  const label = typeof recording.label === 'string' && recording.label.trim() !== '' ? recording.label : 'রেকর্ডিং';
  const buttonLabel = h('span', { class: 'visually-hidden' }, 'শোনো');
  const playButton = h(
    'button',
    { class: 'icon-btn', type: 'button', onClick: () => onToggle(recording) },
    icon('play'),
    buttonLabel,
  );
  const details = describe(recording);

  const element = h(
    'li',
    { class: 'recording-row' },
    h(
      'div',
      { class: 'row row--wrap' },
      playButton,
      h(
        'div',
        { class: 'grow' },
        h('p', { class: 'recording-row__label', lang: isEnglishText(label) ? 'en' : null }, label),
        details && h('p', { class: 'small muted' }, details),
      ),
      confirmAction({
        label: 'মুছে ফেলো',
        question: 'রেকর্ডিংটা মুছে ফেলবে? এটা আর ফেরত আনা যাবে না।',
        confirmLabel: 'হ্যাঁ, মুছে ফেলো',
        compact: true,
        onConfirm: () => onDelete(recording),
      }),
    ),
  );

  const setPlaying = (playing) => {
    playButton.replaceChildren(icon(playing ? 'stop' : 'play'), buttonLabel);
    buttonLabel.textContent = playing ? 'থামাও' : 'শোনো';
    playButton.classList.toggle('is-playing', playing);
  };

  return { element, setPlaying };
}
