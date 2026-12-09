import { h, bnNumber } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader } from '../components/page-header.js';
import { toDateKey } from '../core/dates.js';
import { currentStreak, isLessonComplete, markLessonComplete, nextLessonId } from '../core/progress.js';
import { stopSpeaking } from '../core/speech.js';
import { findCourseEntry } from '../core/learn-today.js';
import { selfCheck } from '../components/lesson/self-check.js';
import { frameList } from '../components/lesson/frame-list.js';
import { talkRecorder } from '../components/lesson/talk-recorder.js';
import { roleplayBox } from '../components/lesson/roleplay-box.js';
import { nextActions } from '../components/lesson/next-actions.js';
import { saveErrorMessage, streakText, talkLength } from '../components/lesson/learn-format.js';

function section(title, ...children) {
  return h('section', { class: 'stack cp-section' }, h('h2', {}, title), children);
}

function checkpointHeader(checkpoint, week, completed) {
  const header = pageHeader({
    title: checkpoint.title,
    subtitle: week.title,
    backTo: '#/course',
    backLabel: 'কোর্সে ফিরে যাও',
  });
  if (completed) header.append(h('p', {}, h('span', { class: 'chip chip--done' }, 'আগে একবার শেষ করেছ')));
  return header;
}

/** `#/checkpoint/:id`: the weekly self-check, a recorded timed talk, an AI role-play, and finishing the week. */
export async function mount(root, ctx) {
  const checkpointId = ctx.params.id;
  const [loaded, course] = await Promise.all([ctx.content.loadLesson(checkpointId), ctx.content.loadCourse()]);
  if (loaded.kind === 'lesson') {
    ctx.navigate(`/lesson/${checkpointId}`, { replace: true });
    return undefined;
  }
  const checkpoint = loaded.item;
  const { week } = loaded;
  const weekLabel = `সপ্তাহ ${bnNumber(week.week)}`;

  const recorder = talkRecorder(ctx, {
    seconds: checkpoint.talk.seconds,
    lessonId: checkpointId,
    label: `${weekLabel} চেকপয়েন্ট`,
    autoSave: true,
  });

  const finishButton = h(
    'button',
    { class: 'btn btn--primary btn--block', type: 'button' },
    icon('check', { size: 20 }),
    'চেকপয়েন্ট শেষ করো',
  );
  const finishSection = h(
    'section',
    { class: 'stack' },
    h('p', { class: 'muted' }, 'তিনটা অংশ হয়ে গেলে, বা যতটুকু পারলে ততটুকু করে, চেকপয়েন্ট শেষ করো।'),
    finishButton,
  );

  root.replaceChildren(
    checkpointHeader(checkpoint, week, isLessonComplete(ctx.store.get(), checkpointId)),
    h(
      'div',
      { class: 'stack stack--loose' },
      h('p', {}, checkpoint.intro),
      section(
        'নিজেকে যাচাই করো',
        h('p', { class: 'muted' }, 'যেটা সত্যি মনে হয়, টিক দাও। যেটায় টিক দিতে পারছ না, সেই দিনের lesson আরেকবার করে নাও।'),
        selfCheck(checkpoint.selfCheck),
      ),
      section(
        'সময় ধরে বলো',
        h('p', {}, checkpoint.talk.prompt),
        h('p', { class: 'muted' }, `${talkLength(checkpoint.talk.seconds)} ধরে বলো। এই শুরুগুলো কাজে লাগাও:`),
        frameList(checkpoint.talk.frame),
        recorder.element,
        h('p', { class: 'muted' }, 'রেকর্ডিংটা সেভ থাকবে। কয়েক সপ্তাহ পরে শুনলে বুঝবে কতটা এগিয়েছ।'),
      ),
      section('AI-এর সাথে রোল-প্লে', roleplayBox(ctx, checkpoint.roleplay)),
      finishSection,
    ),
  );

  finishButton.addEventListener('click', () => {
    const today = toDateKey();
    let state;
    try {
      state = ctx.store.update((draft) => {
        markLessonComplete(draft, checkpointId, today);
      });
    } catch (error) {
      console.error('Finishing the checkpoint failed', error);
      ctx.toast(saveErrorMessage(error));
      return;
    }
    const nextId = nextLessonId(state, course);
    const heading = h('h2', { tabIndex: -1 }, `${weekLabel} শেষ`);
    finishSection.replaceChildren(
      heading,
      h('p', {}, streakText(currentStreak(state.activity, today))),
      nextActions(ctx, { next: nextId === null ? null : findCourseEntry(course, nextId) }),
    );
    heading.focus();
  });

  return () => {
    recorder.destroy();
    stopSpeaking();
  };
}
