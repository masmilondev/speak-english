import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { toDateKey } from '../core/dates.js';
import { currentStreak, isLessonComplete, markLessonComplete, nextLessonId } from '../core/progress.js';
import { addCards, lessonCardIds } from '../core/review.js';
import { stopSpeaking } from '../core/speech.js';
import { LESSON_STEPS, LAST_STEP_INDEX, clampStepIndex } from '../core/learn-steps.js';
import { findCourseEntry } from '../core/learn-today.js';
import { stepIndicator } from '../components/lesson/step-indicator.js';
import { stepFooter } from '../components/lesson/step-footer.js';
import { ideaStep } from '../components/lesson/step-idea.js';
import { listenStep } from '../components/lesson/step-listen.js';
import { recallStep } from '../components/lesson/step-recall.js';
import { dialogueStep } from '../components/lesson/step-dialogue.js';
import { speakStep } from '../components/lesson/step-speak.js';
import { missionStep } from '../components/lesson/step-mission.js';
import { lessonComplete } from '../components/lesson/lesson-complete.js';
import { entryPlace, saveErrorMessage } from '../components/lesson/learn-format.js';

const STEP_WIDGETS = {
  idea: ideaStep,
  listen: listenStep,
  recall: recallStep,
  dialogue: dialogueStep,
  speak: speakStep,
  mission: missionStep,
};

function lessonHeader(lesson, entry, completed) {
  const header = pageHeader({
    title: lesson.title,
    subtitle: entryPlace(entry),
    backTo: '#/course',
    backLabel: 'কোর্সে ফিরে যাও',
  });
  header.append(h('p', { class: 'lesson-title-en', lang: 'en' }, lesson.titleEn));
  if (completed) header.append(h('p', {}, h('span', { class: 'chip chip--done' }, 'আগে একবার শেষ করেছ')));
  return header;
}

/** `#/lesson/:id`: the six-step lesson. Resumes at the saved step and saves the step on every move. */
export async function mount(root, ctx) {
  const lessonId = ctx.params.id;
  const [loaded, course] = await Promise.all([ctx.content.loadLesson(lessonId), ctx.content.loadCourse()]);
  if (loaded.kind === 'checkpoint') {
    ctx.navigate(`/checkpoint/${lessonId}`, { replace: true });
    return undefined;
  }
  const lesson = loaded.item;
  const entry = findCourseEntry(course, lessonId);
  if (entry === null) {
    throw Object.assign(new Error(`Lesson ${lessonId} is not in the course spine`), { code: 'NOT_FOUND' });
  }

  let index = clampStepIndex(ctx.store.get().resume[lessonId]);
  let step = null;

  const indicator = stepIndicator();
  const stepSlot = h('div', { class: 'lesson-step' });
  const footer = stepFooter({ onBack: () => go(index - 1), onNext: () => go(index + 1) });
  const body = h('div', { class: 'stack stack--loose' }, indicator.element, stepSlot, footer.element);
  root.replaceChildren(lessonHeader(lesson, entry, isLessonComplete(ctx.store.get(), lessonId)), body);

  function saveStep(stepIndex) {
    try {
      ctx.store.update((draft) => {
        draft.resume[lessonId] = stepIndex;
      });
    } catch (error) {
      console.error('Saving the lesson step failed', error);
      ctx.toast(saveErrorMessage(error));
    }
  }

  function showStep() {
    step?.destroy();
    stopSpeaking();
    indicator.update(index);
    footer.update({ isFirst: index === 0, isLast: index === LAST_STEP_INDEX });
    const createStep = STEP_WIDGETS[LESSON_STEPS[index].key];
    step = createStep(ctx, { lesson, onComplete: footer.markStepDone, onFinish: finish });
    stepSlot.replaceChildren(step.element);
  }

  function go(target) {
    const nextIndex = clampStepIndex(target);
    if (nextIndex === index) return;
    index = nextIndex;
    saveStep(index);
    showStep();
    window.scrollTo(0, 0);
    indicator.focus();
  }

  function finish() {
    const today = toDateKey();
    let state;
    try {
      state = ctx.store.update((draft) => {
        markLessonComplete(draft, lessonId, today);
        addCards(draft, lessonCardIds(lesson), today);
        delete draft.resume[lessonId];
      });
    } catch (error) {
      console.error('Finishing the lesson failed', error);
      ctx.toast(saveErrorMessage(error));
      return;
    }
    step?.destroy();
    step = null;
    const nextId = nextLessonId(state, course);
    const done = lessonComplete(ctx, {
      lesson,
      streak: currentStreak(state.activity, today),
      next: nextId === null ? null : findCourseEntry(course, nextId),
    });
    body.replaceChildren(done.element);
    window.scrollTo(0, 0);
    done.focus();
  }

  showStep();

  return () => {
    step?.destroy();
    step = null;
    stopSpeaking();
  };
}
