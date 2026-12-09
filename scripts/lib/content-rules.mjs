// Per-file rules for the course content. The rules and limits come from the "(checked)" parts of
// docs/speaking-course/CONTENT-GUIDE.md. Every rule reports an error instead of throwing, whatever
// shape the input has.

export const COURSE_FILE = 'content/course.json';
export const TOOLKIT_FILE = 'content/toolkit.json';
export const METHOD_FILE = 'content/method.json';
export const ROOT_PATH = '(root)';

const BANGLA_LETTER = /[ঀ-৿]/;
const BANGLA_FULL_STOP = '।';
const ELLIPSIS = '…';
const SPEAKERS = ['you', 'other'];
const LESSONS_PER_WEEK = 6;
const CHUNKS_PER_LESSON = 6;
const SELF_CHECKS_PER_CHECKPOINT = 5;
const LONG_TALK_LESSON_ID = 'w12d5';
const LONG_TALK_SECONDS = 600;

// Each band covers the weeks up to and including lastWeek.
const LESSON_SECONDS_BANDS = [
  { lastWeek: 2, seconds: 60 },
  { lastWeek: 4, seconds: 90 },
  { lastWeek: 7, seconds: 120 },
  { lastWeek: 9, seconds: 180 },
  { lastWeek: 11, seconds: 240 },
  { lastWeek: 12, seconds: 300 },
];
const CHECKPOINT_SECONDS_BANDS = [
  { lastWeek: 3, seconds: 120 },
  { lastWeek: 7, seconds: 180 },
  { lastWeek: 11, seconds: 300 },
  { lastWeek: 12, seconds: 600 },
];

const BANGLA = { bangla: 'required' };
const ENGLISH = { bangla: 'forbidden' };
const UNLIMITED = Infinity;

export function weekFileName(weekNumber) {
  return `content/weeks/week-${String(weekNumber).padStart(2, '0')}.json`;
}

export function missingFileError(file) {
  return { file, path: ROOT_PATH, message: 'file is missing' };
}

export function pluralize(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

export function expectedLessonSeconds(weekNumber, lessonId) {
  if (lessonId === LONG_TALK_LESSON_ID) return LONG_TALK_SECONDS;
  return secondsForWeek(LESSON_SECONDS_BANDS, weekNumber);
}

export function expectedCheckpointSeconds(weekNumber) {
  return secondsForWeek(CHECKPOINT_SECONDS_BANDS, weekNumber);
}

function secondsForWeek(bands, weekNumber) {
  return bands.find((band) => weekNumber <= band.lastWeek)?.seconds;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function hasBangla(text) {
  return BANGLA_LETTER.test(text);
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function countCharacters(text) {
  return [...text].length;
}

function isOneSentence(text) {
  const position = text.indexOf(BANGLA_FULL_STOP);
  return position === -1 || position === text.length - 1;
}

function field(path, key) {
  return path ? `${path}.${key}` : key;
}

function index(path, position) {
  return `${path}[${position}]`;
}

function describeType(value) {
  if (value === undefined) return 'nothing';
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'string') return value.trim() === '' ? 'an empty string' : 'a string';
  if (typeof value === 'object') return 'an object';
  return `a ${typeof value}`;
}

function describeValue(value) {
  const isPrimitive = ['string', 'number', 'boolean'].includes(typeof value);
  return isPrimitive ? JSON.stringify(value) : describeType(value);
}

function describeCount(min, max, noun) {
  if (min === max) return pluralize(min, noun);
  if (max === UNLIMITED) return `at least ${pluralize(min, noun)}`;
  return `${min} to ${max} ${noun}s`;
}

/** Collects the errors for one file. Paths are JSON paths; an empty path means the whole file. */
class Checker {
  constructor(file) {
    this.file = file;
    this.errors = [];
  }

  fail(path, message) {
    this.errors.push({ file: this.file, path: path || ROOT_PATH, message });
  }

  object(path, value) {
    if (isPlainObject(value)) return true;
    this.fail(path, `expected an object, found ${describeType(value)}`);
    return false;
  }

  /** Reports a wrong type or a wrong length. Returns true when the items can still be checked. */
  array(path, value, { min, max = min, noun }) {
    if (!Array.isArray(value)) {
      this.fail(path, `expected an array, found ${describeType(value)}`);
      return false;
    }
    if (value.length < min || value.length > max) {
      this.fail(path, `expected ${describeCount(min, max, noun)}, found ${value.length}`);
    }
    return true;
  }

  objectList(path, value, limits, checkItem) {
    if (!this.array(path, value, limits)) return;
    value.forEach((item, position) => {
      const itemPath = index(path, position);
      if (this.object(itemPath, item)) checkItem(item, itemPath, position);
    });
  }

  textList(path, value, limits, rules) {
    if (!this.array(path, value, limits)) return;
    value.forEach((item, position) => this.text(index(path, position), item, rules));
  }

  text(path, value, rules = {}) {
    if (!isNonEmptyString(value)) {
      this.fail(path, `expected a non-empty string, found ${describeType(value)}`);
      return;
    }
    if (rules.bangla === 'required' && !hasBangla(value)) {
      this.fail(path, 'expected Bangla text, found no Bangla letters');
    }
    if (rules.bangla === 'forbidden' && hasBangla(value)) {
      this.fail(path, 'expected English only, found Bangla letters');
    }
    if (rules.maxCharacters !== undefined) {
      this.#characterLimit(path, countCharacters(value), rules.maxCharacters);
    }
    if (rules.minWords !== undefined || rules.maxWords !== undefined) {
      this.#wordLimits(path, countWords(value), rules);
    }
    if (rules.ending !== undefined && !value.endsWith(rules.ending)) {
      this.fail(path, `expected to end with ${rules.ending}`);
    }
    if (rules.oneSentence && !isOneSentence(value)) {
      this.fail(path, `expected one sentence, with ${BANGLA_FULL_STOP} only at the end`);
    }
  }

  equals(path, actual, expected) {
    if (actual !== expected) {
      this.fail(path, `expected ${describeValue(expected)}, found ${describeValue(actual)}`);
    }
  }

  seconds(path, actual, expected, weekNumber) {
    if (expected === undefined) {
      this.fail(path, `no speaking time is defined for week ${weekNumber}`);
      return;
    }
    this.equals(path, actual, expected);
  }

  uniqueIds(path, items) {
    if (!Array.isArray(items)) return;
    const firstPositionById = new Map();
    items.forEach((item, position) => {
      const id = item?.id;
      if (!isNonEmptyString(id)) return;
      if (firstPositionById.has(id)) {
        const firstPath = index(path, firstPositionById.get(id));
        this.fail(field(index(path, position), 'id'), `duplicate id "${id}", already used by ${firstPath}`);
      } else {
        firstPositionById.set(id, position);
      }
    });
  }

  #characterLimit(path, count, max) {
    if (count > max) this.fail(path, `has ${pluralize(count, 'character')}, at most ${max} allowed`);
  }

  #wordLimits(path, count, { minWords = 0, maxWords = UNLIMITED }) {
    if (count < minWords) this.fail(path, `has ${pluralize(count, 'word')}, at least ${minWords} required`);
    if (count > maxWords) this.fail(path, `has ${pluralize(count, 'word')}, at most ${maxWords} allowed`);
  }
}

export function validateCourse(course) {
  const check = new Checker(COURSE_FILE);
  if (!check.object('', course)) return check.errors;
  check.objectList('weeks', course.weeks, { min: 1, max: UNLIMITED, noun: 'week' }, (week, path) => {
    if (!Number.isInteger(week.week) || week.week < 1) {
      check.fail(field(path, 'week'), `expected a positive whole number, found ${describeValue(week.week)}`);
    }
    const lessonLimits = { min: 0, max: UNLIMITED, noun: 'lesson' };
    check.objectList(field(path, 'lessons'), week.lessons, lessonLimits, (lesson, lessonPath) => {
      for (const key of ['id', 'title', 'titleEn']) check.text(field(lessonPath, key), lesson[key]);
    });
    const checkpointPath = field(path, 'checkpoint');
    if (check.object(checkpointPath, week.checkpoint)) {
      for (const key of ['id', 'title']) check.text(field(checkpointPath, key), week.checkpoint[key]);
    }
  });
  return check.errors;
}

/** `courseWeek` must come from a course that passed `validateCourse`. */
export function validateWeekFile(data, courseWeek) {
  const check = new Checker(weekFileName(courseWeek.week));
  if (!check.object('', data)) return check.errors;
  check.equals('week', data.week, courseWeek.week);
  const lessonLimits = { min: LESSONS_PER_WEEK, noun: 'lesson' };
  check.objectList('lessons', data.lessons, lessonLimits, (lesson, path, position) => {
    checkLesson(check, lesson, path, courseWeek.week, courseWeek.lessons[position]);
  });
  if (check.object('checkpoint', data.checkpoint)) {
    checkCheckpoint(check, data.checkpoint, courseWeek);
  }
  return check.errors;
}

function checkLesson(check, lesson, path, weekNumber, courseLesson) {
  if (courseLesson !== undefined) {
    for (const key of ['id', 'title', 'titleEn']) {
      check.equals(field(path, key), lesson[key], courseLesson[key]);
    }
  }
  check.text(field(path, 'goal'), lesson.goal, { ...BANGLA, maxCharacters: 160, oneSentence: true });
  checkIdea(check, lesson.idea, field(path, 'idea'));
  const chunkLimits = { min: CHUNKS_PER_LESSON, noun: 'chunk' };
  check.objectList(field(path, 'chunks'), lesson.chunks, chunkLimits, (chunk, chunkPath) => {
    checkChunk(check, chunk, chunkPath);
  });
  checkDialogue(check, lesson.dialogue, field(path, 'dialogue'));
  const expectedSeconds = expectedLessonSeconds(weekNumber, courseLesson?.id);
  checkLessonSpeak(check, lesson.speak, field(path, 'speak'), expectedSeconds, weekNumber);
  check.text(field(path, 'mission'), lesson.mission, { maxCharacters: 260 });
}

function checkIdea(check, idea, path) {
  if (!check.object(path, idea)) return;
  check.text(field(path, 'title'), idea.title, { maxCharacters: 60 });
  const bodyLimits = { min: 2, max: 3, noun: 'paragraph' };
  check.textList(field(path, 'body'), idea.body, bodyLimits, { maxCharacters: 420 });
}

function checkChunk(check, chunk, path) {
  check.text(field(path, 'en'), chunk.en, { ...ENGLISH, minWords: 2, maxWords: 18 });
  check.text(field(path, 'bn'), chunk.bn, BANGLA);
  if (chunk.note !== undefined) {
    check.text(field(path, 'note'), chunk.note, { ...BANGLA, maxCharacters: 160 });
  }
}

function checkDialogue(check, dialogue, path) {
  if (!check.object(path, dialogue)) return;
  for (const key of ['setting', 'otherName', 'otherRole']) {
    check.text(field(path, key), dialogue[key]);
  }
  const linesPath = field(path, 'lines');
  const lineLimits = { min: 6, max: 8, noun: 'line' };
  check.objectList(linesPath, dialogue.lines, lineLimits, (line, linePath) => {
    checkDialogueLine(check, line, linePath);
  });
  if (Array.isArray(dialogue.lines)) {
    const speakers = new Set(dialogue.lines.map((line) => line?.who));
    for (const speaker of SPEAKERS) {
      if (!speakers.has(speaker)) {
        check.fail(linesPath, `expected at least one "${speaker}" line, found none`);
      }
    }
  }
}

function checkDialogueLine(check, line, path) {
  if (!SPEAKERS.includes(line.who)) {
    check.fail(field(path, 'who'), `expected "you" or "other", found ${describeValue(line.who)}`);
  }
  check.text(field(path, 'en'), line.en, { ...ENGLISH, maxWords: 30 });
  check.text(field(path, 'bn'), line.bn, BANGLA);
}

function checkLessonSpeak(check, speak, path, expectedSeconds, weekNumber) {
  if (!check.object(path, speak)) return;
  check.text(field(path, 'prompt'), speak.prompt);
  const frameLimits = { min: 3, max: 5, noun: 'starter' };
  check.textList(field(path, 'frame'), speak.frame, frameLimits, { ...ENGLISH, ending: ELLIPSIS });
  check.seconds(field(path, 'seconds'), speak.seconds, expectedSeconds, weekNumber);
  check.text(field(path, 'sample'), speak.sample, { ...ENGLISH, minWords: 50, maxWords: 160 });
}

function checkCheckpoint(check, checkpoint, courseWeek) {
  const path = 'checkpoint';
  for (const key of ['id', 'title']) {
    check.equals(field(path, key), checkpoint[key], courseWeek.checkpoint[key]);
  }
  check.text(field(path, 'intro'), checkpoint.intro, BANGLA);
  const selfCheckLimits = { min: SELF_CHECKS_PER_CHECKPOINT, noun: 'statement' };
  check.textList(field(path, 'selfCheck'), checkpoint.selfCheck, selfCheckLimits, BANGLA);
  checkTalk(check, checkpoint.talk, field(path, 'talk'), courseWeek.week);
  checkRoleplay(check, checkpoint.roleplay, field(path, 'roleplay'));
}

function checkTalk(check, talk, path, weekNumber) {
  if (!check.object(path, talk)) return;
  check.text(field(path, 'prompt'), talk.prompt);
  check.textList(field(path, 'frame'), talk.frame, { min: 3, max: 6, noun: 'starter' }, ENGLISH);
  check.seconds(field(path, 'seconds'), talk.seconds, expectedCheckpointSeconds(weekNumber), weekNumber);
}

function checkRoleplay(check, roleplay, path) {
  if (!check.object(path, roleplay)) return;
  check.text(field(path, 'title'), roleplay.title);
  check.text(field(path, 'scenario'), roleplay.scenario);
  check.text(field(path, 'prompt'), roleplay.prompt, { ...ENGLISH, minWords: 80, maxWords: 220 });
}

export function validateToolkit(data) {
  const check = new Checker(TOOLKIT_FILE);
  if (!check.object('', data)) return check.errors;
  check.objectList('groups', data.groups, { min: 8, max: 12, noun: 'group' }, (group, path) => {
    for (const key of ['id', 'title', 'when']) check.text(field(path, key), group[key]);
    const phraseLimits = { min: 5, max: 7, noun: 'phrase' };
    check.objectList(field(path, 'phrases'), group.phrases, phraseLimits, (phrase, phrasePath) => {
      check.text(field(phrasePath, 'en'), phrase.en, ENGLISH);
      check.text(field(phrasePath, 'bn'), phrase.bn, BANGLA);
    });
  });
  check.uniqueIds('groups', data.groups);
  return check.errors;
}

export function validateMethod(data) {
  const check = new Checker(METHOD_FILE);
  if (!check.object('', data)) return check.errors;
  const sectionLimits = { min: 1, max: UNLIMITED, noun: 'section' };
  check.objectList('sections', data.sections, sectionLimits, (section, path) => {
    for (const key of ['id', 'title']) check.text(field(path, key), section[key]);
    const bodyLimits = { min: 1, max: UNLIMITED, noun: 'paragraph' };
    check.textList(field(path, 'body'), section.body, bodyLimits);
    if (section.points !== undefined) {
      const pointLimits = { min: 0, max: UNLIMITED, noun: 'point' };
      check.textList(field(path, 'points'), section.points, pointLimits);
    }
  });
  check.uniqueIds('sections', data.sections);
  return check.errors;
}
