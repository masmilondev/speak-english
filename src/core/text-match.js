const CURLY_APOSTROPHES = /[‘’ʼ`]/g;
const THOUSANDS_SEPARATOR = /(\d),(?=\d{3}\b)/g;
const NOT_WORD_CHARACTERS = /[^\p{L}\p{M}\p{N}']+/gu;
const EDGE_APOSTROPHES = /^'+|'+$/g;

function buildContractionTable() {
  const table = new Map([
    ["can't", ['can', 'not']],
    ['cannot', ['can', 'not']],
    ["won't", ['will', 'not']],
    ["let's", ['let', 'us']],
  ]);
  const addSubjects = (subjects, suffix, verb) => {
    for (const subject of subjects) table.set(`${subject}${suffix}`, [subject, verb]);
  };
  addSubjects(['i'], "'m", 'am');
  addSubjects(['you', 'we', 'they'], "'re", 'are');
  addSubjects(['it', 'that', 'there', 'here', 'what', 'who', 'where', 'how', 'he', 'she'], "'s", 'is');
  addSubjects(['i', 'you', 'we', 'they', 'it', 'that', 'there', 'he', 'she'], "'ll", 'will');
  addSubjects(['i', 'you', 'we', 'they'], "'ve", 'have');
  addSubjects(['i', 'you', 'we', 'they', 'he', 'she'], "'d", 'would');
  for (const verb of ['do', 'does', 'did', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'would', 'could', 'should']) {
    table.set(`${verb}n't`, [verb, 'not']);
  }
  return table;
}

// Speech recognizers may write "I am" for a spoken "I'm" and the reverse, so both sides compare in long form.
const CONTRACTIONS = buildContractionTable();

function expandWord(word) {
  return CONTRACTIONS.get(word) ?? [word];
}

function requireText(value, name) {
  if (typeof value !== 'string') {
    throw new TypeError(`${name} must be a string`);
  }
}

function countWords(words) {
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
}

function takeAll(available, needed) {
  const neededCounts = countWords(needed);
  for (const [word, count] of neededCounts) {
    if ((available.get(word) ?? 0) < count) return false;
  }
  for (const [word, count] of neededCounts) available.set(word, available.get(word) - count);
  return true;
}

export function normalizeText(text) {
  requireText(text, 'text');
  return text
    .toLowerCase()
    .replace(CURLY_APOSTROPHES, "'")
    .replace(THOUSANDS_SEPARATOR, '$1')
    .replace(NOT_WORD_CHARACTERS, ' ')
    .split(' ')
    .map((word) => word.replace(EDGE_APOSTROPHES, ''))
    .filter((word) => word !== '');
}

export function compareSpeech(target, heard) {
  requireText(target, 'target');
  requireText(heard, 'heard');
  const targetWords = normalizeText(target);
  const available = countWords(normalizeText(heard).flatMap(expandWord));
  const words = targetWords.map((word) => ({ word, matched: takeAll(available, expandWord(word)) }));
  const matchedCount = words.filter((entry) => entry.matched).length;
  return { score: targetWords.length === 0 ? 0 : matchedCount / targetWords.length, words };
}
