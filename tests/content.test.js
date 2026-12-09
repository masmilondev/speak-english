import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/core/state.js';
import { parseLessonId, personalize, createContentApi } from '../src/core/content.js';

const COURSE = {
  version: 1,
  weeks: [
    {
      week: 1,
      title: 'নিজের কথা বলা',
      lessons: [
        { id: 'w01d1', title: 'নিজের পরিচয়', titleEn: 'Introducing yourself' },
        { id: 'w01d2', title: 'আমি কী কাজ করি', titleEn: 'Describing what you do' },
      ],
      checkpoint: { id: 'w01cp', title: 'সপ্তাহ ১ চেকপয়েন্ট' },
    },
    { week: 2, lessons: [{ id: 'w02d1', title: 't', titleEn: 't' }], checkpoint: { id: 'w02cp', title: 't' } },
  ],
};

const WEEK_ONE = {
  week: 1,
  lessons: [
    {
      id: 'w01d1',
      chunks: [
        { en: "I'm {name}, a software developer.", bn: 'আমি {name}, একজন সফটওয়্যার ডেভেলপার।', note: 'ধীরে বলো।' },
        { en: 'I work with clients abroad.', bn: 'আমি বিদেশের ক্লায়েন্টদের সাথে কাজ করি।' },
      ],
    },
    { id: 'w01d2', chunks: [] },
  ],
  checkpoint: { id: 'w01cp', intro: 'ভূমিকা' },
};

const FILES = {
  './content/course.json': COURSE,
  './content/weeks/week-01.json': WEEK_ONE,
  './content/toolkit.json': { groups: [] },
  './content/method.json': { sections: [] },
};

function codedError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function createFakeFetch(files = FILES) {
  const calls = [];
  async function fetchJson(url) {
    calls.push(url);
    if (!Object.hasOwn(files, url)) throw codedError('CONTENT_LOAD_FAILED');
    return files[url];
  }
  return { fetchJson, calls };
}

test('parseLessonId reads lessons and checkpoints', () => {
  assert.deepEqual(parseLessonId('w01d1'), { week: 1, day: 1, isCheckpoint: false });
  assert.deepEqual(parseLessonId('w12d6'), { week: 12, day: 6, isCheckpoint: false });
  assert.deepEqual(parseLessonId('w07cp'), { week: 7, day: null, isCheckpoint: true });
});

test('parseLessonId returns null for malformed ids', () => {
  for (const id of ['w1d1', 'w01d0', 'w01d7', 'w00d1', 'W01D1', 'w01cp1', 'w01d1:c0', '', 'lesson', null, 7]) {
    assert.equal(parseLessonId(id), null, String(id));
  }
});

test('personalize uses the learner name', () => {
  assert.equal(personalize("I'm {name}. Call me {name}.", { name: 'Karim' }), "I'm Karim. Call me Karim.");
});

test('personalize falls back to Rahim without a name', () => {
  assert.equal(personalize("I'm {name}.", { name: '' }), "I'm Rahim.");
  assert.equal(personalize("I'm {name}.", { name: '   ' }), "I'm Rahim.");
  assert.equal(personalize("I'm {name}.", undefined), "I'm Rahim.");
  assert.equal(personalize('No placeholder.', { name: 'Karim' }), 'No placeholder.');
});

test('personalize inserts the name literally and trims it', () => {
  assert.equal(personalize('Hi {name}', { name: ' $& ' }), 'Hi $&');
  assert.throws(() => personalize(null, { name: 'Karim' }), TypeError);
});

test('loadCourse fetches once and caches, including concurrent calls', async () => {
  const fake = createFakeFetch();
  const api = createContentApi({ fetchJson: fake.fetchJson });
  const [first, second] = await Promise.all([api.loadCourse(), api.loadCourse()]);
  assert.equal(first, COURSE);
  assert.equal(second, COURSE);
  await api.loadCourse();
  assert.deepEqual(fake.calls, ['./content/course.json']);
});

test('content urls use the base url, with or without a trailing slash', async () => {
  const files = { 'https://x.test/c/weeks/week-01.json': WEEK_ONE, 'https://x.test/c/toolkit.json': {} };
  const fake = createFakeFetch(files);
  const api = createContentApi({ fetchJson: fake.fetchJson, baseUrl: 'https://x.test/c' });
  await api.loadWeek(1);
  await api.loadToolkit();
  assert.deepEqual(fake.calls, ['https://x.test/c/weeks/week-01.json', 'https://x.test/c/toolkit.json']);
});

test('loadToolkit and loadMethod load their files', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  assert.deepEqual(await api.loadToolkit(), { groups: [] });
  assert.deepEqual(await api.loadMethod(), { sections: [] });
});

test('loadWeek rejects week numbers that are not whole and positive', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  for (const week of [0, -1, 1.5, '1', null]) {
    await assert.rejects(api.loadWeek(week), RangeError, String(week));
  }
});

test('a failed load is not cached, so a retry can succeed', async () => {
  let attempts = 0;
  const api = createContentApi({
    fetchJson: async () => {
      attempts += 1;
      if (attempts === 1) throw codedError('CONTENT_LOAD_FAILED');
      return COURSE;
    },
  });
  await assert.rejects(api.loadCourse(), { code: 'CONTENT_LOAD_FAILED' });
  assert.equal(await api.loadCourse(), COURSE);
  assert.equal(attempts, 2);
});

test('a fetchJson that throws synchronously is not cached either', async () => {
  let attempts = 0;
  const api = createContentApi({
    fetchJson: () => {
      attempts += 1;
      if (attempts === 1) throw codedError('CONTENT_LOAD_FAILED');
      return COURSE;
    },
  });
  await assert.rejects(api.loadCourse(), { code: 'CONTENT_LOAD_FAILED' });
  assert.equal(await api.loadCourse(), COURSE);
});

test('createContentApi validates its options', () => {
  assert.throws(() => createContentApi({ fetchJson: 'nope' }), TypeError);
  assert.throws(() => createContentApi({ fetchJson: async () => ({}), baseUrl: '' }), TypeError);
});

test('loadLesson finds a lesson with its course week', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  const result = await api.loadLesson('w01d1');
  assert.equal(result.kind, 'lesson');
  assert.equal(result.item, WEEK_ONE.lessons[0]);
  assert.equal(result.week, COURSE.weeks[0]);
});

test('loadLesson finds a checkpoint', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  const result = await api.loadLesson('w01cp');
  assert.equal(result.kind, 'checkpoint');
  assert.equal(result.item, WEEK_ONE.checkpoint);
  assert.equal(result.week, COURSE.weeks[0]);
});

test('loadLesson throws NOT_FOUND for unknown ids', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  for (const id of ['nonsense', 'w01d5', 'w09d1', 'w09cp', undefined]) {
    await assert.rejects(api.loadLesson(id), { code: 'NOT_FOUND' }, String(id));
  }
});

test('loadLesson passes on a failure to load the week file', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  await assert.rejects(api.loadLesson('w02d1'), { code: 'CONTENT_LOAD_FAILED' });
});

function stateWithIsh(name = 'Karim') {
  const state = createInitialState();
  state.settings.name = name;
  state.ish = [{ id: 'e1', createdOn: '2026-01-01', situation: 'ক্লায়েন্ট মিটিংয়ে', bn: 'আমি একমত নই', en: "I don't agree." }];
  return state;
}

test('resolveCard resolves a lesson card with the learner name', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  assert.deepEqual(await api.resolveCard('w01d1:c0', stateWithIsh()), {
    id: 'w01d1:c0',
    en: "I'm Karim, a software developer.",
    bn: 'আমি Karim, একজন সফটওয়্যার ডেভেলপার।',
    note: 'ধীরে বলো।',
    source: 'lesson',
    lessonId: 'w01d1',
  });
  const withoutNote = await api.resolveCard('w01d1:c1', stateWithIsh(''));
  assert.equal(withoutNote.note, null);
});

test('resolveCard resolves an ish card from state', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  assert.deepEqual(await api.resolveCard('ish:e1', stateWithIsh()), {
    id: 'ish:e1',
    en: "I don't agree.",
    bn: 'আমি একমত নই',
    note: 'ক্লায়েন্ট মিটিংয়ে',
    source: 'ish',
    lessonId: null,
  });
});

test('resolveCard returns null for an ish entry without an English line', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  const state = stateWithIsh();
  state.ish[0].en = '   ';
  assert.equal(await api.resolveCard('ish:e1', state), null);
});

test('resolveCard returns null when the source is gone', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  const state = stateWithIsh();
  for (const cardId of ['ish:deleted', 'w01d1:c9', 'w01d5:c0', 'w09d1:c0', 'w01cp:c0', 'garbage']) {
    assert.equal(await api.resolveCard(cardId, state), null, cardId);
  }
});

test('resolveCard passes on content load failures', async () => {
  const api = createContentApi({ fetchJson: createFakeFetch().fetchJson });
  await assert.rejects(api.resolveCard('w02d1:c0', stateWithIsh()), { code: 'CONTENT_LOAD_FAILED' });
  await assert.rejects(api.resolveCard(42, stateWithIsh()), TypeError);
});

function stubFetch(t, implementation) {
  const original = globalThis.fetch;
  globalThis.fetch = implementation;
  t.after(() => {
    globalThis.fetch = original;
  });
}

test('the default fetchJson returns parsed JSON for an OK response', async (t) => {
  const requested = [];
  stubFetch(t, async (url) => {
    requested.push(url);
    return { ok: true, status: 200, json: async () => COURSE };
  });
  const api = createContentApi();
  assert.equal(await api.loadCourse(), COURSE);
  assert.deepEqual(requested, ['./content/course.json']);
});

test('the default fetchJson throws CONTENT_LOAD_FAILED on a non-OK response', async (t) => {
  stubFetch(t, async () => ({ ok: false, status: 404, json: async () => ({}) }));
  await assert.rejects(createContentApi().loadCourse(), { code: 'CONTENT_LOAD_FAILED', message: /404/ });
});

test('the default fetchJson throws CONTENT_LOAD_FAILED on a network error or bad JSON', async (t) => {
  stubFetch(t, async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(createContentApi().loadCourse(), (error) => {
    return error.code === 'CONTENT_LOAD_FAILED' && error.cause instanceof TypeError;
  });
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => JSON.parse('{') });
  await assert.rejects(createContentApi().loadCourse(), { code: 'CONTENT_LOAD_FAILED' });
});

test('the default fetchJson throws CONTENT_LOAD_FAILED when fetch does not exist', async (t) => {
  stubFetch(t, undefined);
  await assert.rejects(createContentApi().loadMethod(), { code: 'CONTENT_LOAD_FAILED' });
});
