import { h, bnNumber } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { emptyState } from '../components/empty-state.js';
import { daysBetween, toDateKey } from '../core/dates.js';
import { countDue, dueCardIds, gradeCard, removeCard } from '../core/review.js';
import { nextLessonId, recordActivity } from '../core/progress.js';
import { stopSpeaking } from '../core/speech.js';
import { entryPath, findCourseEntry } from '../core/learn-today.js';
import {
  createPracticeQueue,
  currentItem,
  advanceQueue,
  isQueueDone,
  isRepeatPass,
  queueProgress,
} from '../core/learn-queue.js';
import { revealCard } from '../components/lesson/reveal-card.js';
import { GRADE_LABELS, reviewSummary } from '../components/lesson/review-summary.js';
import { saveErrorMessage, startLabel } from '../components/lesson/learn-format.js';

const SESSION_SIZE = 20;

function nextEntry(ctx, course) {
  const nextId = nextLessonId(ctx.store.get(), course);
  return nextId === null ? null : findCourseEntry(course, nextId);
}

function whenNextDue(state, today) {
  const dues = Object.values(state.cards).map((card) => card.due).sort();
  if (dues.length === 0) return 'lesson শেষ করলে তার লাইনগুলো পরের দিন থেকে এখানে রিভিউর জন্য আসবে।';
  const days = daysBetween(today, dues[0]);
  return days <= 1 ? 'পরের লাইনগুলো কাল আসবে।' : `পরের লাইনগুলো ${bnNumber(days)} দিন পরে আসবে।`;
}

function nothingDue(ctx, course, today) {
  const next = nextEntry(ctx, course);
  const when = whenNextDue(ctx.store.get(), today);
  return emptyState({
    title: 'এখন রিভিউ করার কিছু নেই',
    body: next === null ? when : `${when} এখন পরেরটা করতে পারো: ${next.entry.title}।`,
    actionLabel: next === null ? 'শুরুর পাতায় যাও' : startLabel(next, ctx.store.get().resume[next.id]),
    href: next === null ? '#/' : `#${entryPath(next.id)}`,
  });
}

// Cards whose lesson or ইশ্ খাতা entry is gone resolve to null and are removed; cards that failed to load stay.
async function loadSession(ctx, ids) {
  const state = ctx.store.get();
  const results = await Promise.allSettled(ids.map((id) => ctx.content.resolveCard(id, state)));
  const cards = [];
  const gone = [];
  const failures = [];
  results.forEach((result, index) => {
    if (result.status === 'rejected') failures.push(result.reason);
    else if (result.value === null) gone.push(ids[index]);
    else if (typeof result.value.en === 'string' && result.value.en.trim() !== '') cards.push(result.value);
  });
  if (gone.length > 0) {
    try {
      ctx.store.update((draft) => gone.forEach((id) => removeCard(draft, id)));
    } catch (error) {
      console.error('Removing deleted review cards failed', error);
    }
  }
  failures.forEach((error) => console.error('A review card could not be loaded', error));
  if (cards.length === 0 && failures.length > 0) throw failures[0];
  return { cards, failedCount: failures.length };
}

/** `#/review`: up to 20 due cards, Bangla first, graded again / hard / easy; "again" cards come back once. */
export async function mount(root, ctx) {
  const today = toDateKey();
  const course = await ctx.content.loadCourse();
  const ids = dueCardIds(ctx.store.get(), today, SESSION_SIZE);
  const { cards, failedCount } = ids.length === 0 ? { cards: [], failedCount: 0 } : await loadSession(ctx, ids);

  if (cards.length === 0) {
    root.replaceChildren(pageHeader({ title: 'রিভিউ' }), nothingDue(ctx, course, today));
    return undefined;
  }

  const byId = new Map(cards.map((card) => [card.id, card]));
  const tally = { again: 0, hard: 0, easy: 0 };
  let queue = createPracticeQueue(cards.map((card) => card.id));
  let activityRecorded = false;

  const count = h('p', { class: 'muted' });
  const slot = h('div', { class: 'stack' });
  const session = h(
    'div',
    { class: 'stack' },
    h('p', {}, 'বাংলা দেখে English লাইনটা জোরে বলো, তারপর মিলিয়ে দেখো। কেমন পারলে, সেই বোতাম চাপো।'),
    failedCount > 0 &&
      h('p', { class: 'note' }, `${bnNumber(failedCount)}টা লাইন আনা গেল না। ইন্টারনেট চালু করে পরে রিভিউ খুললে সেগুলো আসবে।`),
    count,
    slot,
  );
  root.replaceChildren(
    pageHeader({ title: 'রিভিউ', subtitle: `আজ ${bnNumber(cards.length)}টা লাইন` }),
    session,
  );

  function recordSessionOnce() {
    if (activityRecorded) return;
    activityRecorded = true;
    try {
      ctx.store.update((draft) => recordActivity(draft, today));
    } catch (error) {
      console.error('Recording review activity failed', error);
      ctx.toast(saveErrorMessage(error));
    }
  }

  function grade(cardId, gradeKey) {
    try {
      ctx.store.update((draft) => {
        if (Object.hasOwn(draft.cards, cardId)) gradeCard(draft, cardId, gradeKey, today);
      });
    } catch (error) {
      console.error('Grading a review card failed', error);
      ctx.toast(saveErrorMessage(error));
      return;
    }
    tally[gradeKey] += 1;
    advance(gradeKey === 'again');
  }

  function advance(again) {
    stopSpeaking();
    queue = advanceQueue(queue, { again });
    if (isRepeatPass(queue)) recordSessionOnce();
    render();
  }

  function showSummary() {
    const summary = reviewSummary(ctx, {
      tally,
      stillDue: countDue(ctx.store.get(), today),
      next: nextEntry(ctx, course),
      onMore: () => ctx.navigate('/review'),
    });
    session.replaceChildren(summary.element);
    window.scrollTo(0, 0);
    summary.focus();
  }

  function render() {
    if (isQueueDone(queue)) {
      showSummary();
      return;
    }
    const card = byId.get(currentItem(queue));
    const { repeat, position, total } = queueProgress(queue);
    count.textContent = repeat
      ? `আরেকবার অনুশীলন ${bnNumber(position)}/${bnNumber(total)}`
      : `লাইন ${bnNumber(position)}/${bnNumber(total)}`;
    const actions = repeat
      ? [{ label: 'এগিয়ে যাও', primary: true, onClick: () => advance(false) }]
      : ['again', 'hard', 'easy'].map((key) => ({ label: GRADE_LABELS[key], onClick: () => grade(card.id, key) }));
    const view = revealCard(ctx, { bn: card.bn, en: card.en, note: card.note, actions });
    slot.replaceChildren(view.element);
    if (document.activeElement === document.body) view.focus();
  }

  render();

  return () => {
    stopSpeaking();
  };
}
