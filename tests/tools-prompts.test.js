import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIshPrompt, buildMeetingPrompt } from '../src/components/tools/tools-prompts.js';

test('buildIshPrompt quotes the Bangla text and asks for short natural spoken English', () => {
  const prompt = buildIshPrompt({ bn: 'আমি শুক্রবারের\nমধ্যে পাঠাব।', situation: '' });
  assert.match(prompt, /"আমি শুক্রবারের মধ্যে পাঠাব।"/);
  assert.match(prompt, /one or two short sentences/);
  assert.match(prompt, /professional/);
  assert.match(prompt, /simple, natural spoken English/);
  assert.doesNotMatch(prompt, /situation/i);
});

test('buildIshPrompt adds the situation when there is one', () => {
  const prompt = buildIshPrompt({ bn: 'দাম', situation: ' ক্লায়েন্ট কল ' });
  assert.match(prompt, /The situation, in Bangla: "ক্লায়েন্ট কল"/);
});

test('buildIshPrompt needs the Bangla text', () => {
  assert.throws(() => buildIshPrompt({ bn: '  ' }), TypeError);
  assert.throws(() => buildIshPrompt({}), TypeError);
});

test('buildMeetingPrompt covers the role, pace, questions, no corrections and the feedback', () => {
  const prompt = buildMeetingPrompt({
    title: 'Weekly call with Sarah',
    points: ['The login page is done.', '', 'দাম নিয়ে কথা'],
    questions: ['When will it be live?', 'How much will it cost?'],
  });
  assert.match(prompt, /"Weekly call with Sarah"/);
  assert.match(prompt, /play the other side of this meeting/);
  assert.match(prompt, /simple English at a calm pace/);
  assert.match(prompt, /one question at a time/);
  assert.match(prompt, /1\. When will it be live\?\n2\. How much will it cost\?/);
  assert.match(prompt, /1\. The login page is done\.\n2\. দাম নিয়ে কথা/);
  assert.match(prompt, /Do not correct my mistakes/);
  assert.match(prompt, /"feedback please"/);
  assert.match(prompt, /two things I did well, and three sentences I said/);
});

test('buildMeetingPrompt needs a title, a point and a question', () => {
  assert.throws(() => buildMeetingPrompt({ title: '', points: ['a'], questions: ['b'] }), TypeError);
  assert.throws(() => buildMeetingPrompt({ title: 'T', points: [' '], questions: ['b'] }), TypeError);
  assert.throws(() => buildMeetingPrompt({ title: 'T', points: ['a'], questions: 'b' }), TypeError);
});
