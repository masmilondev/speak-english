// Builders for the content validator tests. Every builder returns a fresh object, so a test may
// mutate the result freely. The seconds tables are written out here on purpose, independently of
// the validator, so the tests check the validator against the guide rather than against itself.

export const FIXTURE_WEEKS = [1, 4, 12];

const LESSON_SECONDS = { 1: 60, 4: 90, 12: 300 };
const CHECKPOINT_SECONDS = { 1: 120, 4: 180, 12: 600 };
const LONG_TALK_LESSON_ID = 'w12d5';
const LONG_TALK_SECONDS = 600;

const TOOLKIT_GROUP_IDS = [
  'buy-time',
  'repeat',
  'confirm',
  'missing-word',
  'not-sure',
  'fix-mistake',
  'agree',
  'wrap-up',
];

const SAMPLE =
  "Hi, I'm {name}, a software developer from Bangladesh. I build websites and web apps for small " +
  'businesses. I also help them rank higher on Google. I have been doing this work for ten years. ' +
  'Most of my clients are in Europe and America. I enjoy solving problems and learning new tools. ' +
  'Nice to meet you, and thank you for your time today.';

const ROLEPLAY_PROMPT =
  'You are Sarah, a project manager from Canada. You are meeting me for the first time on a video ' +
  'call because you need a new website for your company. Speak simple English at a calm pace. Say ' +
  'one or two sentences at a time and ask one question at a time. Wait for my answer before you ' +
  'continue. Do not correct my mistakes during the conversation. After about eight exchanges, or ' +
  'when I say feedback please, give me feedback in simple English. Tell me two things I did well. ' +
  'Then give me three sentences I said and a more natural way to say each one.';

function padWeek(week) {
  return String(week).padStart(2, '0');
}

function secondsFor(table, week) {
  if (!(week in table)) {
    throw new Error(`The fixtures have no speaking seconds for week ${week}.`);
  }
  return table[week];
}

function makeCourseWeek(week) {
  const prefix = `w${padWeek(week)}`;
  return {
    week,
    lessons: [1, 2, 3, 4, 5, 6].map((day) => ({
      id: `${prefix}d${day}`,
      title: `সপ্তাহ ${week}, পাঠ ${day}`,
      titleEn: `Week ${week}, lesson ${day}`,
    })),
    checkpoint: { id: `${prefix}cp`, title: `সপ্তাহ ${week} চেকপয়েন্ট` },
  };
}

export function makeCourse() {
  return { weeks: FIXTURE_WEEKS.map(makeCourseWeek) };
}

function makeChunks() {
  return [
    {
      en: "I'm {name}, a software developer from Bangladesh.",
      bn: 'আমি {name}, বাংলাদেশের একজন সফটওয়্যার ডেভেলপার।',
      note: 'নিজের নামের পরে একটু থামো, তারপর কাজের কথা বলো।',
    },
    { en: 'I build websites and web apps.', bn: 'আমি ওয়েবসাইট আর ওয়েব অ্যাপ বানাই।' },
    { en: 'I also help businesses rank higher on Google.', bn: 'আমি ব্যবসাগুলোকে Google-এ ওপরে আনতেও সাহায্য করি।' },
    { en: 'I have been doing this work for ten years.', bn: 'আমি দশ বছর ধরে এই কাজ করছি।' },
    { en: 'Most of my clients are in Europe and America.', bn: 'আমার বেশিরভাগ ক্লায়েন্ট ইউরোপ আর আমেরিকায়।' },
    {
      en: 'Nice to meet you.',
      bn: 'তোমার সাথে পরিচিত হয়ে ভালো লাগল।',
      note: 'কল শুরুর প্রথম মিনিটেই এটা বলো।',
    },
  ];
}

export function makeDialogueLine(who = 'other') {
  return { who, en: 'Could you tell me a little more?', bn: 'আরেকটু বলবে?' };
}

function makeDialogue() {
  return {
    setting: 'নতুন ক্লায়েন্টের সাথে প্রথম ভিডিও কল।',
    otherName: 'Sarah',
    otherRole: 'নতুন ক্লায়েন্ট',
    lines: [
      { who: 'other', en: 'Hi, thanks for joining the call.', bn: 'হাই, কলে আসার জন্য ধন্যবাদ।' },
      {
        who: 'you',
        en: "Hi, I'm {name}, a software developer from Bangladesh.",
        bn: 'হাই, আমি {name}, বাংলাদেশের একজন সফটওয়্যার ডেভেলপার।',
      },
      {
        who: 'other',
        en: 'Nice to meet you. What kind of work do you do?',
        bn: 'পরিচিত হয়ে ভালো লাগল। তুমি কী ধরনের কাজ করো?',
      },
      { who: 'you', en: 'I build websites and web apps.', bn: 'আমি ওয়েবসাইট আর ওয়েব অ্যাপ বানাই।' },
      { who: 'other', en: 'How long have you been doing this?', bn: 'কত দিন ধরে এই কাজ করছ?' },
      { who: 'you', en: 'I have been doing this work for ten years.', bn: 'আমি দশ বছর ধরে এই কাজ করছি।' },
    ],
  };
}

function makeLesson({ id, title, titleEn }, seconds) {
  return {
    id,
    title,
    titleEn,
    goal: 'এই lesson শেষে তুমি নিজের নাম আর কাজের কথা সহজ English-এ বলতে পারবে।',
    idea: {
      title: 'কেন মুখ আটকে যায়',
      body: [
        'বেশিরভাগ মানুষ আটকে যায় কারণ তারা মাথায় পুরো বাক্য অনুবাদ করে। এতে সময় লাগে।',
        'সমাধান হলো তৈরি বাক্য মুখস্থ রাখা। ছোট বাক্য, এক নিঃশ্বাসে।',
      ],
    },
    chunks: makeChunks(),
    dialogue: makeDialogue(),
    speak: {
      prompt: 'নিজের পরিচয় দাও: নাম, কাজ আর কত বছর ধরে করছ।',
      frame: ["I'm …", 'I work as …', 'I have been doing this for …'],
      seconds,
      sample: SAMPLE,
    },
    mission: 'আয়নার সামনে দাঁড়িয়ে আজকের ছয়টা বাক্য তিনবার জোরে বলো।',
  };
}

function makeCheckpoint({ week, checkpoint }) {
  return {
    id: checkpoint.id,
    title: checkpoint.title,
    intro: 'এই সপ্তাহে তুমি নিজের পরিচয় আর কাজের কথা বলতে শিখেছ। এবার একটানা বলে দেখো।',
    selfCheck: [
      'আমি এখন নিজের পরিচয় দিতে পারি।',
      'আমি এখন নিজের কাজ বুঝিয়ে বলতে পারি।',
      'আমি এখন আমার একটা দিনের কথা বলতে পারি।',
      'আমি এখন গতকালের কাজের কথা বলতে পারি।',
      'আমি এখন সামনের পরিকল্পনা বলতে পারি।',
    ],
    talk: {
      prompt: 'নিজের কাজ আর সামনের পরিকল্পনা নিয়ে একটানা বলো।',
      frame: ["I'm …", 'My work is mostly about', 'Next month I want to'],
      seconds: secondsFor(CHECKPOINT_SECONDS, week),
    },
    roleplay: {
      title: 'নতুন ক্লায়েন্টের সাথে পরিচয়',
      scenario: 'Sarah একজন নতুন ক্লায়েন্ট, ভিডিও কলে তোমার সাথে প্রথমবার কথা বলছে।',
      prompt: ROLEPLAY_PROMPT,
    },
  };
}

export function makeValidWeek(courseWeek) {
  return {
    week: courseWeek.week,
    lessons: courseWeek.lessons.map((entry) => {
      const seconds =
        entry.id === LONG_TALK_LESSON_ID ? LONG_TALK_SECONDS : secondsFor(LESSON_SECONDS, courseWeek.week);
      return makeLesson(entry, seconds);
    }),
    checkpoint: makeCheckpoint(courseWeek),
  };
}

export function makeToolkitPhrase() {
  return { en: 'Let me think about that for a second.', bn: 'এক সেকেন্ড, একটু ভেবে বলি।' };
}

export function makeToolkitGroup(id) {
  return {
    id,
    title: 'ভাবার সময় নেওয়া',
    when: 'উত্তর মাথায় না এলে কয়েক সেকেন্ড সময় নিতে।',
    phrases: [
      makeToolkitPhrase(),
      { en: "That's a good question.", bn: 'ভালো প্রশ্ন।' },
      { en: 'Let me put it this way.', bn: 'এভাবে বলি।' },
      { en: 'Give me a moment, please.', bn: 'একটু সময় দাও, প্লিজ।' },
      { en: 'Good point, let me check.', bn: 'ভালো কথা, একটু দেখে নিই।' },
    ],
  };
}

export function makeValidToolkit() {
  return { groups: TOOLKIT_GROUP_IDS.map(makeToolkitGroup) };
}

export function makeValidMethod() {
  return {
    sections: [
      {
        id: 'why-you-freeze',
        title: 'কেন কথা আটকে যায়',
        body: ['তুমি English জানো, কিন্তু বলার অভ্যাস নেই। এই কোর্স সেই অভ্যাস তৈরি করে।'],
        points: ['প্রতিদিন জোরে বলো।', 'ভুল হলে থেমো না।'],
      },
      {
        id: 'daily-routine',
        title: 'প্রতিদিনের রুটিন',
        body: ['প্রতিদিন একটা lesson, বিশ মিনিট।', 'সপ্তাহ শেষে একটা চেকপয়েন্ট।'],
      },
    ],
  };
}

export function makeValidContent() {
  const course = makeCourse();
  const weeks = Object.fromEntries(
    course.weeks.map((courseWeek) => [courseWeek.week, makeValidWeek(courseWeek)]),
  );
  return { course, weeks, toolkit: makeValidToolkit(), method: makeValidMethod() };
}
