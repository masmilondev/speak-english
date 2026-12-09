import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseWeekList, readJsonFile, validateContent } from '../scripts/validate-content.mjs';
import { expectedCheckpointSeconds, expectedLessonSeconds } from '../scripts/lib/content-rules.mjs';
import {
  makeDialogueLine,
  makeToolkitGroup,
  makeToolkitPhrase,
  makeValidContent,
} from './fixtures/content-fixtures.js';

const COURSE = 'content/course.json';
const W1 = 'content/weeks/week-01.json';
const W4 = 'content/weeks/week-04.json';
const W12 = 'content/weeks/week-12.json';
const TOOLKIT = 'content/toolkit.json';
const METHOD = 'content/method.json';

const words = (count) => Array(count).fill('word').join(' ');
const bangla = (count) => 'ক'.repeat(count);
const lesson = (content, position = 0, week = 1) => content.weeks[week].lessons[position];
const checkpoint = (content, week = 1) => content.weeks[week].checkpoint;
const repeat = (count, make) => Array.from({ length: count }, (_, position) => make(position));

function expectSingleError(mutate, expected) {
  const content = makeValidContent();
  mutate(content);
  const errors = validateContent(content);
  assert.equal(errors.length, 1, `expected one error, got ${JSON.stringify(errors, null, 2)}`);
  const [error] = errors;
  assert.equal(error.file, expected.file);
  assert.equal(error.path, expected.path);
  assert.ok(
    error.message.includes(expected.message),
    `message "${error.message}" should include "${expected.message}"`,
  );
}

// Each case is [name, mutate, path, message fragment, file (defaults to the group's file)].
function runCases(title, defaultFile, cases) {
  describe(title, () => {
    for (const [name, mutate, errorPath, message, file = defaultFile] of cases) {
      test(name, () => expectSingleError(mutate, { file, path: errorPath, message }));
    }
  });
}

test('valid fixtures produce no errors', () => {
  assert.deepEqual(validateContent(makeValidContent()), []);
});

test('values exactly at every limit are accepted', () => {
  const content = makeValidContent();
  const first = lesson(content);
  first.goal = `${bangla(159)}।`;
  first.idea.title = bangla(60);
  first.idea.body = [bangla(420), 'খ', 'গ'];
  first.chunks[0].en = 'Thank you.';
  first.chunks[0].note = bangla(160);
  first.chunks[1].en = words(18);
  first.dialogue.lines.push(makeDialogueLine(), makeDialogueLine('you'));
  first.dialogue.lines[0].en = words(30);
  first.speak.frame = repeat(5, () => 'And then …');
  first.speak.sample = words(50);
  first.mission = bangla(260);
  lesson(content, 1).speak.sample = words(160);
  checkpoint(content).talk.frame = repeat(6, () => 'So');
  checkpoint(content).roleplay.prompt = words(80);
  checkpoint(content, 4).roleplay.prompt = words(220);
  content.toolkit.groups.push(...repeat(4, (position) => makeToolkitGroup(`extra-${position}`)));
  content.toolkit.groups[0].phrases.push(makeToolkitPhrase(), makeToolkitPhrase());
  assert.deepEqual(validateContent(content), []);
});

test('optional note and points may be absent; checkpoint starters need no ellipsis', () => {
  const content = makeValidContent();
  delete lesson(content).chunks[0].note;
  lesson(content).chunks[5].note = undefined;
  delete content.method.sections[0].points;
  checkpoint(content).talk.frame = ['I think', 'The reason is', 'So'];
  assert.deepEqual(validateContent(content), []);
});

test('lessons out of course order are reported at each position', () => {
  const content = makeValidContent();
  const { lessons } = content.weeks[1];
  [lessons[0], lessons[1]] = [lessons[1], lessons[0]];
  const idErrors = validateContent(content).filter((error) => error.path.endsWith('.id'));
  assert.deepEqual(idErrors, [
    { file: W1, path: 'lessons[0].id', message: 'expected "w01d1", found "w01d2"' },
    { file: W1, path: 'lessons[1].id', message: 'expected "w01d2", found "w01d1"' },
  ]);
});

test('speaking seconds follow the guide table for every week', () => {
  const weeks = repeat(12, (position) => position + 1);
  assert.deepEqual(
    weeks.map((week) => expectedLessonSeconds(week, 'any-lesson')),
    [60, 60, 90, 90, 120, 120, 120, 180, 180, 240, 240, 300],
  );
  assert.equal(expectedLessonSeconds(12, 'w12d5'), 600);
  assert.deepEqual(
    weeks.map((week) => expectedCheckpointSeconds(week)),
    [120, 120, 120, 180, 180, 180, 180, 300, 300, 300, 300, 600],
  );
});

function* walk(node) {
  for (const key of Object.keys(node)) {
    const child = node[key];
    yield { parent: node, key };
    if (typeof child === 'object' && child !== null) yield* walk(child);
  }
}

test('wrong types anywhere are reported as errors, never thrown', () => {
  const content = makeValidContent();
  for (const { parent, key } of walk(content)) {
    const original = parent[key];
    for (const replacement of [null, 7, [], {}]) {
      parent[key] = replacement;
      const errors = validateContent(content);
      assert.ok(Array.isArray(errors));
      if (replacement === null || replacement === 7) {
        assert.ok(errors.length > 0, `${key} = ${replacement} should be reported`);
      }
    }
    parent[key] = original;
  }
});

runCases('week file structure', W1, [
  ['root must be an object', (c) => { c.weeks[1] = []; }, '(root)', 'expected an object, found an array'],
  ['null root is invalid, not missing', (c) => { c.weeks[1] = null; }, '(root)', 'found null'],
  ['week number must match course', (c) => { c.weeks[1].week = 2; }, 'week', 'expected 1, found 2'],
  ['week number must match in week 4', (c) => { c.weeks[4].week = 1; }, 'week', 'expected 4, found 1', W4],
  ['five lessons', (c) => { c.weeks[1].lessons.pop(); }, 'lessons', 'expected 6 lessons, found 5'],
  ['seven lessons', (c) => { c.weeks[1].lessons.push(structuredClone(lesson(c, 5))); }, 'lessons', 'expected 6 lessons, found 7'],
  ['lessons not an array', (c) => { c.weeks[1].lessons = 6; }, 'lessons', 'expected an array, found a number'],
  ['lesson entry null', (c) => { c.weeks[1].lessons[2] = null; }, 'lessons[2]', 'expected an object, found null'],
  ['lesson id', (c) => { lesson(c, 1).id = 'w01d9'; }, 'lessons[1].id', 'expected "w01d2", found "w01d9"'],
  ['lesson title', (c) => { lesson(c, 1).title = 'অন্য'; }, 'lessons[1].title', 'found "অন্য"'],
  ['lesson titleEn', (c) => { lesson(c, 1).titleEn = 'Other'; }, 'lessons[1].titleEn', 'found "Other"'],
  ['checkpoint missing', (c) => { delete c.weeks[1].checkpoint; }, 'checkpoint', 'expected an object, found nothing'],
]);

runCases('missing files', W4, [
  ['week file missing', (c) => { c.weeks[4] = undefined; }, '(root)', 'file is missing'],
  ['toolkit missing', (c) => { c.toolkit = undefined; }, '(root)', 'file is missing', TOOLKIT],
  ['method missing', (c) => { c.method = undefined; }, '(root)', 'file is missing', METHOD],
]);

runCases('lesson goal and idea', W1, [
  ['goal empty', (c) => { lesson(c).goal = ' '; }, 'lessons[0].goal', 'expected a non-empty string, found an empty string'],
  ['goal number', (c) => { lesson(c).goal = 5; }, 'lessons[0].goal', 'found a number'],
  ['goal without Bangla', (c) => { lesson(c).goal = 'Say who you are.'; }, 'lessons[0].goal', 'expected Bangla'],
  ['goal 161 characters', (c) => { lesson(c).goal = `${bangla(160)}।`; }, 'lessons[0].goal', 'has 161 characters, at most 160 allowed'],
  ['goal two sentences', (c) => { lesson(c).goal = 'আমি বলি। তুমি শোনো।'; }, 'lessons[0].goal', 'one sentence'],
  ['goal full stop mid-text', (c) => { lesson(c).goal = 'আমি বলি। তুমি শোনো'; }, 'lessons[0].goal', 'one sentence'],
  ['idea null', (c) => { lesson(c).idea = null; }, 'lessons[0].idea', 'expected an object, found null'],
  ['idea title empty', (c) => { lesson(c).idea.title = ''; }, 'lessons[0].idea.title', 'non-empty string'],
  ['idea title 61 characters', (c) => { lesson(c).idea.title = bangla(61); }, 'lessons[0].idea.title', 'has 61 characters, at most 60 allowed'],
  ['idea body one paragraph', (c) => { lesson(c).idea.body.pop(); }, 'lessons[0].idea.body', 'expected 2 to 3 paragraphs, found 1'],
  ['idea body four paragraphs', (c) => { lesson(c).idea.body.push('গ', 'ঘ'); }, 'lessons[0].idea.body', 'found 4'],
  ['idea paragraph 421 characters', (c) => { lesson(c).idea.body[0] = bangla(421); }, 'lessons[0].idea.body[0]', 'has 421 characters, at most 420 allowed'],
  ['idea paragraph number', (c) => { lesson(c).idea.body[1] = 3; }, 'lessons[0].idea.body[1]', 'found a number'],
]);

runCases('lesson chunks', W1, [
  ['five chunks', (c) => { lesson(c).chunks.pop(); }, 'lessons[0].chunks', 'expected 6 chunks, found 5'],
  ['seven chunks', (c) => { lesson(c).chunks.push({ en: 'Thank you.', bn: 'ধন্যবাদ।' }); }, 'lessons[0].chunks', 'found 7'],
  ['chunks not an array', (c) => { lesson(c).chunks = {}; }, 'lessons[0].chunks', 'expected an array, found an object'],
  ['chunk is an array', (c) => { lesson(c).chunks[3] = []; }, 'lessons[0].chunks[3]', 'expected an object, found an array'],
  ['en one word', (c) => { lesson(c).chunks[0].en = 'Hello.'; }, 'lessons[0].chunks[0].en', 'has 1 word, at least 2 required'],
  ['en 19 words', (c) => { lesson(c).chunks[0].en = words(19); }, 'lessons[0].chunks[0].en', 'has 19 words, at most 18 allowed'],
  ['en with Bangla', (c) => { lesson(c).chunks[0].en = 'I am আমি'; }, 'lessons[0].chunks[0].en', 'found Bangla letters'],
  ['bn without Bangla', (c) => { lesson(c).chunks[0].bn = 'I am'; }, 'lessons[0].chunks[0].bn', 'expected Bangla'],
  ['note null', (c) => { lesson(c).chunks[0].note = null; }, 'lessons[0].chunks[0].note', 'found null'],
  ['note without Bangla', (c) => { lesson(c).chunks[0].note = 'Say it slowly.'; }, 'lessons[0].chunks[0].note', 'expected Bangla'],
  ['note 161 characters', (c) => { lesson(c).chunks[0].note = bangla(161); }, 'lessons[0].chunks[0].note', 'has 161 characters'],
]);

runCases('lesson dialogue', W1, [
  ['dialogue missing', (c) => { delete lesson(c).dialogue; }, 'lessons[0].dialogue', 'found nothing'],
  ['setting empty', (c) => { lesson(c).dialogue.setting = ''; }, 'lessons[0].dialogue.setting', 'non-empty string'],
  ['otherName null', (c) => { lesson(c).dialogue.otherName = null; }, 'lessons[0].dialogue.otherName', 'found null'],
  ['otherRole number', (c) => { lesson(c).dialogue.otherRole = 1; }, 'lessons[0].dialogue.otherRole', 'found a number'],
  ['five lines', (c) => { lesson(c).dialogue.lines.pop(); }, 'lessons[0].dialogue.lines', 'expected 6 to 8 lines, found 5'],
  ['nine lines', (c) => { lesson(c).dialogue.lines.push(...repeat(3, () => makeDialogueLine())); }, 'lessons[0].dialogue.lines', 'found 9'],
  ['who invalid', (c) => { lesson(c).dialogue.lines[0].who = 'me'; }, 'lessons[0].dialogue.lines[0].who', 'expected "you" or "other", found "me"'],
  ['only you lines', (c) => { lesson(c).dialogue.lines.forEach((line) => { line.who = 'you'; }); }, 'lessons[0].dialogue.lines', 'at least one "other" line'],
  ['only other lines', (c) => { lesson(c).dialogue.lines.forEach((line) => { line.who = 'other'; }); }, 'lessons[0].dialogue.lines', 'at least one "you" line'],
  ['line en with Bangla', (c) => { lesson(c).dialogue.lines[1].en = 'Hi আমি'; }, 'lessons[0].dialogue.lines[1].en', 'found Bangla letters'],
  ['line en 31 words', (c) => { lesson(c).dialogue.lines[1].en = words(31); }, 'lessons[0].dialogue.lines[1].en', 'has 31 words, at most 30 allowed'],
  ['line bn without Bangla', (c) => { lesson(c).dialogue.lines[1].bn = 'Hi'; }, 'lessons[0].dialogue.lines[1].bn', 'expected Bangla'],
  ['line null', (c) => { lesson(c).dialogue.lines[2] = null; }, 'lessons[0].dialogue.lines[2]', 'expected an object, found null'],
]);

runCases('lesson speak and mission', W1, [
  ['speak is an array', (c) => { lesson(c).speak = []; }, 'lessons[0].speak', 'found an array'],
  ['prompt empty', (c) => { lesson(c).speak.prompt = ''; }, 'lessons[0].speak.prompt', 'non-empty string'],
  ['two starters', (c) => { lesson(c).speak.frame.pop(); }, 'lessons[0].speak.frame', 'expected 3 to 5 starters, found 2'],
  ['six starters', (c) => { lesson(c).speak.frame.push('A …', 'B …', 'C …'); }, 'lessons[0].speak.frame', 'found 6'],
  ['starter without ellipsis', (c) => { lesson(c).speak.frame[0] = "I'm"; }, 'lessons[0].speak.frame[0]', 'expected to end with …'],
  ['starter with three dots', (c) => { lesson(c).speak.frame[0] = "I'm ..."; }, 'lessons[0].speak.frame[0]', 'expected to end with …'],
  ['starter with Bangla', (c) => { lesson(c).speak.frame[1] = 'আমি …'; }, 'lessons[0].speak.frame[1]', 'found Bangla letters'],
  ['starter number', (c) => { lesson(c).speak.frame[2] = 4; }, 'lessons[0].speak.frame[2]', 'found a number'],
  ['seconds 90 in week 1', (c) => { lesson(c).speak.seconds = 90; }, 'lessons[0].speak.seconds', 'expected 60, found 90'],
  ['seconds as text', (c) => { lesson(c).speak.seconds = '60'; }, 'lessons[0].speak.seconds', 'expected 60, found "60"'],
  ['sample 49 words', (c) => { lesson(c).speak.sample = words(49); }, 'lessons[0].speak.sample', 'has 49 words, at least 50 required'],
  ['sample 161 words', (c) => { lesson(c).speak.sample = words(161); }, 'lessons[0].speak.sample', 'has 161 words, at most 160 allowed'],
  ['sample with Bangla', (c) => { lesson(c).speak.sample += ' আমি'; }, 'lessons[0].speak.sample', 'found Bangla letters'],
  ['mission empty', (c) => { lesson(c).mission = ''; }, 'lessons[0].mission', 'non-empty string'],
  ['mission 261 characters', (c) => { lesson(c).mission = bangla(261); }, 'lessons[0].mission', 'has 261 characters, at most 260 allowed'],
]);

runCases('speaking seconds by week', W4, [
  ['lesson in week 4 needs 90', (c) => { lesson(c, 0, 4).speak.seconds = 60; }, 'lessons[0].speak.seconds', 'expected 90, found 60'],
  ['checkpoint in week 4 needs 180', (c) => { checkpoint(c, 4).talk.seconds = 120; }, 'checkpoint.talk.seconds', 'expected 180, found 120'],
  ['w12d5 needs 600', (c) => { lesson(c, 4, 12).speak.seconds = 300; }, 'lessons[4].speak.seconds', 'expected 600, found 300', W12],
  ['other week 12 lessons need 300', (c) => { lesson(c, 0, 12).speak.seconds = 600; }, 'lessons[0].speak.seconds', 'expected 300, found 600', W12],
  ['checkpoint in week 12 needs 600', (c) => { checkpoint(c, 12).talk.seconds = 300; }, 'checkpoint.talk.seconds', 'expected 600, found 300', W12],
]);

runCases('checkpoint', W1, [
  ['id', (c) => { checkpoint(c).id = 'w01x'; }, 'checkpoint.id', 'expected "w01cp", found "w01x"'],
  ['title', (c) => { checkpoint(c).title = 'অন্য'; }, 'checkpoint.title', 'found "অন্য"'],
  ['intro without Bangla', (c) => { checkpoint(c).intro = 'Well done.'; }, 'checkpoint.intro', 'expected Bangla'],
  ['four self-checks', (c) => { checkpoint(c).selfCheck.pop(); }, 'checkpoint.selfCheck', 'expected 5 statements, found 4'],
  ['six self-checks', (c) => { checkpoint(c).selfCheck.push('আমি পারি।'); }, 'checkpoint.selfCheck', 'found 6'],
  ['self-check without Bangla', (c) => { checkpoint(c).selfCheck[2] = 'I can'; }, 'checkpoint.selfCheck[2]', 'expected Bangla'],
  ['talk null', (c) => { checkpoint(c).talk = null; }, 'checkpoint.talk', 'found null'],
  ['talk prompt number', (c) => { checkpoint(c).talk.prompt = 2; }, 'checkpoint.talk.prompt', 'found a number'],
  ['two talk starters', (c) => { checkpoint(c).talk.frame.pop(); }, 'checkpoint.talk.frame', 'expected 3 to 6 starters, found 2'],
  ['seven talk starters', (c) => { checkpoint(c).talk.frame.push('A', 'B', 'C', 'D'); }, 'checkpoint.talk.frame', 'found 7'],
  ['talk starter with Bangla', (c) => { checkpoint(c).talk.frame[0] = 'আমি'; }, 'checkpoint.talk.frame[0]', 'found Bangla letters'],
  ['talk seconds in week 1', (c) => { checkpoint(c).talk.seconds = 180; }, 'checkpoint.talk.seconds', 'expected 120, found 180'],
  ['roleplay missing', (c) => { delete checkpoint(c).roleplay; }, 'checkpoint.roleplay', 'found nothing'],
  ['roleplay title empty', (c) => { checkpoint(c).roleplay.title = ''; }, 'checkpoint.roleplay.title', 'non-empty string'],
  ['roleplay scenario array', (c) => { checkpoint(c).roleplay.scenario = []; }, 'checkpoint.roleplay.scenario', 'found an array'],
  ['roleplay prompt 79 words', (c) => { checkpoint(c).roleplay.prompt = words(79); }, 'checkpoint.roleplay.prompt', 'has 79 words, at least 80 required'],
  ['roleplay prompt 221 words', (c) => { checkpoint(c).roleplay.prompt = words(221); }, 'checkpoint.roleplay.prompt', 'has 221 words, at most 220 allowed'],
  ['roleplay prompt with Bangla', (c) => { checkpoint(c).roleplay.prompt += ' আমি'; }, 'checkpoint.roleplay.prompt', 'found Bangla letters'],
]);

runCases('toolkit', TOOLKIT, [
  ['root is an array', (c) => { c.toolkit = []; }, '(root)', 'expected an object, found an array'],
  ['groups null', (c) => { c.toolkit.groups = null; }, 'groups', 'expected an array, found null'],
  ['seven groups', (c) => { c.toolkit.groups.pop(); }, 'groups', 'expected 8 to 12 groups, found 7'],
  ['thirteen groups', (c) => { c.toolkit.groups.push(...repeat(5, (n) => makeToolkitGroup(`extra-${n}`))); }, 'groups', 'found 13'],
  ['group id empty', (c) => { c.toolkit.groups[0].id = ''; }, 'groups[0].id', 'non-empty string'],
  ['duplicate group id', (c) => { c.toolkit.groups[3].id = 'repeat'; }, 'groups[3].id', 'duplicate id "repeat", already used by groups[1]'],
  ['group title null', (c) => { c.toolkit.groups[0].title = null; }, 'groups[0].title', 'found null'],
  ['group when number', (c) => { c.toolkit.groups[0].when = 1; }, 'groups[0].when', 'found a number'],
  ['four phrases', (c) => { c.toolkit.groups[0].phrases.pop(); }, 'groups[0].phrases', 'expected 5 to 7 phrases, found 4'],
  ['eight phrases', (c) => { c.toolkit.groups[0].phrases.push(...repeat(3, makeToolkitPhrase)); }, 'groups[0].phrases', 'found 8'],
  ['phrase en with Bangla', (c) => { c.toolkit.groups[0].phrases[0].en = 'Wait আমি'; }, 'groups[0].phrases[0].en', 'found Bangla letters'],
  ['phrase bn without Bangla', (c) => { c.toolkit.groups[0].phrases[0].bn = 'Wait'; }, 'groups[0].phrases[0].bn', 'expected Bangla'],
  ['phrase null', (c) => { c.toolkit.groups[0].phrases[1] = null; }, 'groups[0].phrases[1]', 'expected an object, found null'],
]);

runCases('method', METHOD, [
  ['root null', (c) => { c.method = null; }, '(root)', 'expected an object, found null'],
  ['no sections', (c) => { c.method.sections = []; }, 'sections', 'expected at least 1 section, found 0'],
  ['sections text', (c) => { c.method.sections = 'all'; }, 'sections', 'expected an array, found a string'],
  ['section id empty', (c) => { c.method.sections[0].id = ' '; }, 'sections[0].id', 'non-empty string'],
  ['duplicate section id', (c) => { c.method.sections[1].id = 'why-you-freeze'; }, 'sections[1].id', 'duplicate id'],
  ['section title missing', (c) => { delete c.method.sections[0].title; }, 'sections[0].title', 'found nothing'],
  ['body empty', (c) => { c.method.sections[0].body = []; }, 'sections[0].body', 'expected at least 1 paragraph, found 0'],
  ['body paragraph empty', (c) => { c.method.sections[0].body[0] = ''; }, 'sections[0].body[0]', 'found an empty string'],
  ['points text', (c) => { c.method.sections[0].points = 'one'; }, 'sections[0].points', 'expected an array, found a string'],
  ['point number', (c) => { c.method.sections[0].points[1] = 3; }, 'sections[0].points[1]', 'found a number'],
]);

runCases('course', COURSE, [
  ['course null', (c) => { c.course = null; }, '(root)', 'expected an object, found null'],
  ['course errors hide every other check', (c) => { c.course.weeks = 'x'; c.toolkit = undefined; }, 'weeks', 'expected an array'],
  ['weeks missing', (c) => { delete c.course.weeks; }, 'weeks', 'found nothing'],
  ['weeks empty', (c) => { c.course.weeks = []; }, 'weeks', 'expected at least 1 week, found 0'],
  ['week number text', (c) => { c.course.weeks[0].week = '1'; }, 'weeks[0].week', 'expected a positive whole number, found "1"'],
  ['lessons not an array', (c) => { c.course.weeks[1].lessons = null; }, 'weeks[1].lessons', 'expected an array, found null'],
  ['lesson titleEn missing', (c) => { delete c.course.weeks[0].lessons[2].titleEn; }, 'weeks[0].lessons[2].titleEn', 'found nothing'],
  ['checkpoint id missing', (c) => { delete c.course.weeks[2].checkpoint.id; }, 'weeks[2].checkpoint.id', 'found nothing'],
]);

test('parseWeekList accepts a comma list and rejects anything else', () => {
  assert.deepEqual(parseWeekList('1,2, 12'), [1, 2, 12]);
  assert.deepEqual(parseWeekList('3,3'), [3]);
  for (const bad of ['', 'a', '0', '1,,2', '1.5', '-1', '2x']) {
    assert.equal(parseWeekList(bad), null, `"${bad}" should be rejected`);
  }
});

describe('readJsonFile', () => {
  let directory;

  before(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'bolo-validate-'));
  });

  after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  test('returns the parsed data for valid JSON', async () => {
    const file = path.join(directory, 'valid.json');
    await writeFile(file, '{ "week": 1 }');
    assert.deepEqual(await readJsonFile(file, 'content/valid.json'), { data: { week: 1 } });
  });

  test('reports a missing file', async () => {
    const result = await readJsonFile(path.join(directory, 'absent.json'), 'content/absent.json');
    assert.deepEqual(result, { missing: true });
  });

  test('reports broken JSON as an error without throwing', async () => {
    const file = path.join(directory, 'broken.json');
    await writeFile(file, '{ "week": ');
    const { error } = await readJsonFile(file, 'content/weeks/week-01.json');
    assert.equal(error.file, 'content/weeks/week-01.json');
    assert.equal(error.path, '(root)');
    assert.match(error.message, /^invalid JSON: /);
  });

  test('reports other read errors instead of treating them as missing', async () => {
    const { error } = await readJsonFile(directory, 'content/folder.json');
    assert.equal(error.file, 'content/folder.json');
    assert.match(error.message, /^could not read file: /);
  });
});
