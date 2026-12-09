import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRoleplays } from '../src/components/tools/tools-roleplays.js';
import { platformError } from '../src/core/platform-error.js';

const ROLEPLAY = { title: 'শিরোনাম', scenario: 'বর্ণনা', prompt: 'Let us practise.' };

function fakeContent({ weeks, loadWeek }) {
  return {
    loadCourse: async () => ({ weeks }),
    loadWeek,
  };
}

const WEEKS = [
  { week: 1, title: 'এক' },
  { week: 2, title: 'দুই' },
  { week: 3, title: 'তিন' },
];

test('loadRoleplays returns each week with its title and role-play, in order', async () => {
  const content = fakeContent({ weeks: WEEKS, loadWeek: async (week) => ({ week, checkpoint: { roleplay: ROLEPLAY } }) });
  const { items, failures } = await loadRoleplays(content);
  assert.deepEqual(
    items.map((item) => [item.week, item.weekTitle, item.title]),
    [
      [1, 'এক', 'শিরোনাম'],
      [2, 'দুই', 'শিরোনাম'],
      [3, 'তিন', 'শিরোনাম'],
    ],
  );
  assert.equal(items[0].prompt, ROLEPLAY.prompt);
  assert.deepEqual(failures, []);
});

test('loadRoleplays keeps the weeks that loaded and lists the ones that did not', async () => {
  const content = fakeContent({
    weeks: WEEKS,
    loadWeek: async (week) => {
      if (week === 2) throw platformError('CONTENT_LOAD_FAILED', 'offline');
      if (week === 3) return { week, checkpoint: { roleplay: { title: 'x' } } };
      return { week, checkpoint: { roleplay: ROLEPLAY } };
    },
  });
  const { items, failures } = await loadRoleplays(content);
  assert.deepEqual(
    items.map((item) => item.week),
    [1],
  );
  assert.deepEqual(
    failures.map((failure) => failure.week),
    [2, 3],
  );
  assert.equal(failures[0].error.code, 'CONTENT_LOAD_FAILED');
});

test('loadRoleplays throws the first failure when no week loads', async () => {
  const content = fakeContent({
    weeks: WEEKS,
    loadWeek: async () => {
      throw platformError('CONTENT_LOAD_FAILED', 'offline');
    },
  });
  await assert.rejects(loadRoleplays(content), (error) => error.code === 'CONTENT_LOAD_FAILED');
});

test('loadRoleplays throws when the course cannot load or lists no weeks', async () => {
  await assert.rejects(loadRoleplays(fakeContent({ weeks: [], loadWeek: async () => ({}) })), /no weeks/);
  const broken = {
    loadCourse: async () => {
      throw platformError('CONTENT_LOAD_FAILED', 'offline');
    },
    loadWeek: async () => ({}),
  };
  await assert.rejects(loadRoleplays(broken), (error) => error.code === 'CONTENT_LOAD_FAILED');
});
