/*
  English prompts the learner copies into an AI assistant. They are plain text: the learner's own
  notes go in as quoted text, with line breaks folded into spaces so each note stays on one line.
*/

function oneLine(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function requireNote(value, name) {
  if (typeof value !== 'string' || oneLine(value) === '') {
    throw new TypeError(`${name} must be non-empty text`);
  }
  return oneLine(value);
}

function requireNotes(list, name) {
  if (!Array.isArray(list)) {
    throw new TypeError(`${name} must be a list`);
  }
  const notes = list.filter((item) => typeof item === 'string' && oneLine(item) !== '').map(oneLine);
  if (notes.length === 0) {
    throw new TypeError(`${name} needs at least one note`);
  }
  return notes;
}

function numbered(notes) {
  return notes.map((note, index) => `${index + 1}. ${note}`).join('\n');
}

/** Asks for the English a professional would say, from what the learner wanted to say in Bangla. */
export function buildIshPrompt({ bn, situation = '' }) {
  const wanted = requireNote(bn, 'bn');
  const context = typeof situation === 'string' ? oneLine(situation) : '';
  return [
    'I am a software developer from Bangladesh. I work with clients abroad, and my spoken English is basic.',
    'In a work conversation I wanted to say something, but I could not say it in English.',
    context && `The situation, in Bangla: "${context}"`,
    `What I wanted to say, in Bangla: "${wanted}"`,
    'Please give me one or two short sentences that a professional would naturally say in this moment.',
    'Use simple, natural spoken English with common words, and no idioms or slang.',
    'Reply with only the English sentences.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Sets up a voice role-play of the learner's real meeting, built from his prep notes. */
export function buildMeetingPrompt({ title, points, questions }) {
  const meeting = requireNote(title, 'title');
  const myPoints = requireNotes(points, 'points');
  const theirQuestions = requireNotes(questions, 'questions');
  return [
    'Let\'s do a speaking practice for a real meeting I have soon. I am a software developer from Bangladesh, and my spoken English is basic.',
    `The meeting: "${meeting}"`,
    'You play the other side of this meeting. Some of my notes below may be in Bangla. Understand them, but speak only English with me.',
    'Speak simple English at a calm pace. Say one or two sentences at a time, and ask only one question at a time. Then wait for my answer.',
    'During the conversation, ask me these questions one by one, in your own words:',
    numbered(theirQuestions),
    'In the meeting I plan to say these things, so give me the chance to say them:',
    numbered(myPoints),
    'Do not correct my mistakes during the conversation.',
    'When I say "feedback please", stop the role-play and give me feedback in simple English: two things I did well, and three sentences I said, each with a more natural way to say it.',
    'Wait for me to start the meeting.',
  ].join('\n');
}
