import { platformError } from './platform-error.js';

const LESSON_ID_PATTERN = /^w(\d{2})(?:d([1-6])|(cp))$/;
const LESSON_CARD_PATTERN = /^(w\d{2}d[1-6]):c(0|[1-9]\d*)$/;
const ISH_CARD_PREFIX = 'ish:';
const NAME_PLACEHOLDER = '{name}';
const DEFAULT_NAME = 'Rahim';

export function parseLessonId(id) {
  const match = typeof id === 'string' ? LESSON_ID_PATTERN.exec(id) : null;
  if (match === null) return null;
  const week = Number(match[1]);
  if (week < 1) return null;
  const isCheckpoint = match[3] !== undefined;
  return { week, day: isCheckpoint ? null : Number(match[2]), isCheckpoint };
}

export function personalize(text, settings) {
  if (typeof text !== 'string') {
    throw new TypeError('personalize expects text');
  }
  const name = typeof settings?.name === 'string' ? settings.name.trim() : '';
  const replacement = name === '' ? DEFAULT_NAME : name;
  // A replacer function keeps "$&" and similar patterns in a name literal.
  return text.replaceAll(NAME_PLACEHOLDER, () => replacement);
}

function loadFailed(url, reason, cause) {
  return platformError('CONTENT_LOAD_FAILED', `Could not load ${url}: ${reason}`, cause);
}

async function fetchJsonWithFetch(url) {
  if (typeof globalThis.fetch !== 'function') {
    throw loadFailed(url, 'fetch is not available');
  }
  let response;
  try {
    response = await globalThis.fetch(url);
  } catch (error) {
    throw loadFailed(url, 'network error', error);
  }
  if (!response.ok) {
    throw loadFailed(url, `HTTP ${response.status}`);
  }
  try {
    return await response.json();
  } catch (error) {
    throw loadFailed(url, 'the file is not valid JSON', error);
  }
}

function notFound(lessonId) {
  return platformError('NOT_FOUND', `No lesson or checkpoint with id ${JSON.stringify(lessonId)}`);
}

function resolveIshCard(cardId, state) {
  const entryId = cardId.slice(ISH_CARD_PREFIX.length);
  const entry = state.ish.find((item) => item.id === entryId);
  // An imported backup can hold an entry with no English line; there is nothing to practise on such a card.
  if (entry === undefined || typeof entry.en !== 'string' || entry.en.trim() === '') return null;
  return {
    id: cardId,
    en: entry.en,
    bn: entry.bn,
    note: entry.situation === '' ? null : entry.situation,
    source: 'ish',
    lessonId: null,
  };
}

export function createContentApi({ fetchJson = fetchJsonWithFetch, baseUrl = './content/' } = {}) {
  if (typeof fetchJson !== 'function') {
    throw new TypeError('createContentApi expects a fetchJson function');
  }
  if (typeof baseUrl !== 'string' || baseUrl === '') {
    throw new TypeError('createContentApi expects a non-empty baseUrl');
  }
  const root = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cache = new Map();

  // The fetch starts in a later microtask so the promise is cached before any failure can evict it.
  function load(path) {
    const url = `${root}${path}`;
    if (cache.has(url)) return cache.get(url);
    const pending = Promise.resolve()
      .then(() => fetchJson(url))
      .catch((error) => {
        cache.delete(url);
        throw error;
      });
    cache.set(url, pending);
    return pending;
  }

  function loadCourse() {
    return load('course.json');
  }

  async function loadWeek(weekNumber) {
    if (!Number.isInteger(weekNumber) || weekNumber < 1) {
      throw new RangeError(`Expected a week number of 1 or more, got ${JSON.stringify(weekNumber)}`);
    }
    return load(`weeks/week-${String(weekNumber).padStart(2, '0')}.json`);
  }

  async function loadLesson(lessonId) {
    const parsed = parseLessonId(lessonId);
    if (parsed === null) throw notFound(lessonId);
    const course = await loadCourse();
    const week = course.weeks.find((item) => item.week === parsed.week);
    if (week === undefined) throw notFound(lessonId);
    const weekFile = await loadWeek(parsed.week);
    const item = parsed.isCheckpoint
      ? weekFile.checkpoint
      : weekFile.lessons.find((lesson) => lesson.id === lessonId);
    if (item?.id !== lessonId) throw notFound(lessonId);
    return { kind: parsed.isCheckpoint ? 'checkpoint' : 'lesson', item, week };
  }

  async function resolveLessonCard(cardId, lessonId, chunkIndex, state) {
    let lesson;
    try {
      lesson = await loadLesson(lessonId);
    } catch (error) {
      if (error.code === 'NOT_FOUND') return null;
      throw error;
    }
    const chunk = lesson.item.chunks[chunkIndex];
    if (chunk === undefined) return null;
    return {
      id: cardId,
      en: personalize(chunk.en, state.settings),
      bn: personalize(chunk.bn, state.settings),
      note: chunk.note ?? null,
      source: 'lesson',
      lessonId,
    };
  }

  async function resolveCard(cardId, state) {
    if (typeof cardId !== 'string') {
      throw new TypeError(`Expected a card id, got ${JSON.stringify(cardId)}`);
    }
    if (cardId.startsWith(ISH_CARD_PREFIX)) return resolveIshCard(cardId, state);
    const match = LESSON_CARD_PATTERN.exec(cardId);
    if (match === null) return null;
    return resolveLessonCard(cardId, match[1], Number(match[2]), state);
  }

  return {
    loadCourse,
    loadWeek,
    loadLesson,
    loadToolkit: () => load('toolkit.json'),
    loadMethod: () => load('method.json'),
    resolveCard,
  };
}
