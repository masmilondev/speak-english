import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, compareSpeech } from '../src/core/text-match.js';

function matchedFlags(result) {
  return result.words.map(({ word, matched }) => `${word}:${matched ? 'y' : 'n'}`);
}

test('normalizeText lowercases and removes punctuation', () => {
  assert.deepEqual(normalizeText('Hello, World!  How are you?'), ['hello', 'world', 'how', 'are', 'you']);
  assert.deepEqual(normalizeText('First… then; finally: done.'), ['first', 'then', 'finally', 'done']);
});

test('normalizeText keeps contractions as one word', () => {
  assert.deepEqual(normalizeText("I'm sure it's fine, isn't it?"), ["i'm", 'sure', "it's", 'fine', "isn't", 'it']);
  assert.deepEqual(normalizeText('I’ll send it. We’re ready.'), ["i'll", 'send', 'it', "we're", 'ready']);
});

test('normalizeText drops quote marks around words', () => {
  assert.deepEqual(normalizeText("Say 'thank you' and \"bye\"."), ['say', 'thank', 'you', 'and', 'bye']);
});

test('normalizeText splits hyphens and keeps numbers', () => {
  assert.deepEqual(normalizeText('A mobile-friendly site for 1,000 users, 20% faster.'), [
    'a',
    'mobile',
    'friendly',
    'site',
    'for',
    '1000',
    'users',
    '20',
    'faster',
  ]);
});

test('normalizeText handles empty input and rejects non-strings', () => {
  assert.deepEqual(normalizeText(''), []);
  assert.deepEqual(normalizeText(' ... !! '), []);
  assert.throws(() => normalizeText(null), TypeError);
});

test('compareSpeech scores a perfect match as 1 despite case and punctuation', () => {
  const result = compareSpeech("Sorry, could you say that again?", 'sorry could you say that again');
  assert.equal(result.score, 1);
  assert.deepEqual(matchedFlags(result), ['sorry:y', 'could:y', 'you:y', 'say:y', 'that:y', 'again:y']);
});

test('compareSpeech accepts a contraction said in full and the reverse', () => {
  assert.equal(compareSpeech("I'm ready to start.", 'I am ready to start').score, 1);
  assert.equal(compareSpeech('I am ready to start.', "I'm ready to start").score, 1);
  assert.equal(compareSpeech("I can't do that this week.", 'I cannot do that this week').score, 1);
  assert.equal(compareSpeech("We won't be late.", 'we will not be late').score, 1);
  assert.equal(compareSpeech("That's outside the scope.", 'that is outside the scope').score, 1);
  assert.equal(compareSpeech("I’ll send it today.", "I'll send it today").score, 1);
});

test('compareSpeech does not count half of a contraction', () => {
  const result = compareSpeech("I'm here.", 'I here');
  assert.deepEqual(matchedFlags(result), ["i'm:n", 'here:y']);
  assert.equal(result.score, 0.5);
});

test('compareSpeech marks missing words', () => {
  const result = compareSpeech('I will send the report today.', 'I will send report');
  assert.deepEqual(matchedFlags(result), ['i:y', 'will:y', 'send:y', 'the:n', 'report:y', 'today:n']);
  assert.equal(result.score, 4 / 6);
});

test('compareSpeech ignores extra words', () => {
  const result = compareSpeech('Thanks for your time.', 'um thanks so much for your time really');
  assert.equal(result.score, 1);
});

test('compareSpeech tolerates a different word order', () => {
  assert.equal(compareSpeech('Send it today.', 'today send it').score, 1);
});

test('compareSpeech uses each heard word once', () => {
  const result = compareSpeech('very very good', 'very good');
  assert.deepEqual(matchedFlags(result), ['very:y', 'very:n', 'good:y']);
  assert.equal(result.score, 2 / 3);
});

test('compareSpeech scores silence as 0', () => {
  const result = compareSpeech('Let me think.', '');
  assert.equal(result.score, 0);
  assert.deepEqual(matchedFlags(result), ['let:n', 'me:n', 'think:n']);
});

test('compareSpeech with an empty target scores 0 with no words', () => {
  assert.deepEqual(compareSpeech('', 'hello'), { score: 0, words: [] });
});

test('compareSpeech rejects non-string input', () => {
  assert.throws(() => compareSpeech(undefined, 'x'), TypeError);
  assert.throws(() => compareSpeech('x', 5), TypeError);
});
