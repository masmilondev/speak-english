import { h } from '../ui/dom.js';
import { toDateKey } from '../core/dates.js';
import { stopSpeaking } from '../core/speech.js';
import { entryPath, todayPlan } from '../core/learn-today.js';
import { sentenceSheet } from '../components/sentence-sheet.js';
import { nextLessonCard } from '../components/lesson/next-lesson-card.js';
import { reviewOffer } from '../components/lesson/review-offer.js';
import { progressSummary } from '../components/lesson/progress-summary.js';
import { habitLinks } from '../components/lesson/habit-links.js';
import { installButton } from '../components/lesson/install-button.js';
import { startLabel } from '../components/lesson/learn-format.js';

function intro(titleText, text) {
  return h('header', { class: 'stack stack--tight' }, h('h1', { tabIndex: -1 }, titleText), text && h('p', {}, text));
}

async function firstRun(ctx, plan) {
  const { next } = plan;
  const loaded = await ctx.content.loadLesson(next.id);
  const firstChunk = loaded.item.chunks[0];
  return [
    intro(
      'স্বাগতম',
      'বলো তোমাকে রোজ অল্প সময়ে English-এ কথা বলার অভ্যাস করাবে। মুখস্থ করতে হবে না, মুখে বলে বলেই শিখবে।',
    ),
    h(
      'div',
      { class: 'stack' },
      h('p', {}, 'প্রথম lesson-এর প্রথম লাইনটা এখানে। শোনো, তারপর জোরে বলো।'),
      sentenceSheet(ctx, { en: firstChunk.en, bn: firstChunk.bn }),
    ),
    h(
      'div',
      { class: 'stack' },
      h(
        'a',
        { class: 'btn btn--primary btn--block', href: `#${entryPath(next.id)}` },
        startLabel(next, ctx.store.get().resume[next.id]),
      ),
      h('p', { class: 'home-method' }, h('a', { href: '#/method' }, 'কোর্সটা কীভাবে চলে, আগে পড়ে নাও')),
    ),
  ];
}

function today(ctx, plan) {
  return [
    intro('আজকের অনুশীলন'),
    plan.dueCount > 0 && reviewOffer({ dueCount: plan.dueCount }),
    nextLessonCard(ctx, { next: plan.next }),
    progressSummary(plan),
  ];
}

function doneToday(ctx, plan) {
  return [
    intro('আজকের lesson শেষ', 'আজকের কাজ হয়ে গেছে। সময় থাকলে আরও একটু করতে পারো।'),
    plan.dueCount > 0 && reviewOffer({ dueCount: plan.dueCount }),
    h(
      'div',
      { class: 'card stack' },
      h('p', {}, 'আজ কোথাও কথা আটকে গিয়েছিল? যা বলতে চেয়েছিলে, ইশ্ খাতায় লিখে রাখো। পরে সেটা রিভিউতে আসবে।'),
      h('a', { class: 'btn btn--quiet btn--block', href: '#/ish' }, 'ইশ্ খাতা খোলো'),
    ),
    h(
      'section',
      { class: 'stack' },
      h('p', {}, 'আরও সময় থাকলে পরেরটাও করে ফেলতে পারো।'),
      nextLessonCard(ctx, { next: plan.next, primary: false }),
    ),
    progressSummary(plan),
  ];
}

function courseComplete(plan) {
  return [
    intro('পুরো কোর্স শেষ', 'পুরো কোর্সটা শেষ করেছ। এখন যা শিখেছ, তা ধরে রাখার পালা। এই তিনটা অভ্যাস রেখো:'),
    habitLinks({ dueCount: plan.dueCount }),
    progressSummary(plan),
  ];
}

async function sections(ctx, plan) {
  if (plan.courseComplete) return courseComplete(plan);
  if (plan.firstRun) return firstRun(ctx, plan);
  if (plan.doneToday) return doneToday(ctx, plan);
  return today(ctx, plan);
}

/** `#/`: answers "what do I do right now". */
export async function mount(root, ctx) {
  const course = await ctx.content.loadCourse();
  const plan = todayPlan(ctx.store.get(), course, toDateKey());
  const content = await sections(ctx, plan);
  const install = installButton(ctx);
  root.replaceChildren(h('div', { class: 'stack stack--loose home' }, content, install.element));

  return () => {
    install.destroy();
    stopSpeaking();
  };
}
