# Content guide: বলো lessons

How to write lesson data. The spine (ids and titles) is `content/course.json`; do not change it.
`npm run validate` checks every rule marked (checked).

## The learner

A 36-year-old Bangladeshi software developer who also does SEO and AI work for clients abroad. He studied
up to class 10, reads technical English but freezes when speaking, and says his memory is weak. He wants
to run client meetings and talk for a long time without hesitation. Write for him: an adult professional,
never a schoolchild. No grammar terms ("present perfect", "modal verb"). Show the pattern, say when to use it.

## Language rules

English (`en`, `frame`, `sample`, role-play `prompt`):
- Simple, natural, polite spoken English that works with clients from any country. Contractions are good ("I'll", "we're").
- Short sentences. A chunk is something he can say in one breath.
- No idioms or slang that a non-native listener might miss. American spelling.
- Must be speakable by a text-to-speech voice: no brackets, slashes, emoji, "e.g.", or lists. Only `{name}` may be used as a placeholder, and only where the learner says his own name.
- Other people get international names (Sarah, David, Emma, James, Maria, Ahmed, Chen, Priya).

Bangla (`bn`, `goal`, `idea`, `note`, `prompt`, `mission`, `setting`, `intro`, `selfCheck`, `scenario`):
- Bangladeshi চলিত Bangla in Bangla script, তুমি form, warm and direct, like an older brother who has done this.
- `bn` of a line is its natural meaning, not a word-by-word translation. In the Bangla of chunk and dialogue lines, he and a client say আপনি to each other (তুমি to a junior teammate); only the coaching text addressed to him uses তুমি. Where the English has `{name}`, the Bangla has `...`.
- Everyday loanwords in Bangla script (ক্লায়েন্ট, মিটিং, প্রজেক্ট, ডেডলাইন, ইমেইল, ওয়েবসাইট). Acronyms and the word English in Latin (SEO, AI, API, English).
- When you quote an English phrase inside Bangla text, keep it in Latin letters inside quotes.
- Full stop is `।`. No exclamation marks in a row, no emoji.

## Week file (checked)

`content/weeks/week-NN.json`:

```json
{ "week": 1, "lessons": [ /* exactly 6 lessons, in course.json order */ ], "checkpoint": { } }
```

### Lesson

```json
{
  "id": "w01d1",
  "title": "নিজের পরিচয়",
  "titleEn": "Introducing yourself",
  "goal": "এই lesson শেষে তুমি কী বলতে পারবে, এক বাক্যে।",
  "idea": { "title": "ছোট শিরোনাম", "body": ["অনুচ্ছেদ ১", "অনুচ্ছেদ ২"] },
  "chunks": [ { "en": "I'm {name}, a software developer from Bangladesh.", "bn": "আমি ..., বাংলাদেশের একজন সফটওয়্যার ডেভেলপার।", "note": "ঐচ্ছিক" } ],
  "dialogue": {
    "setting": "কোথায়, কার সাথে, এক বাক্যে।",
    "otherName": "Sarah",
    "otherRole": "নতুন ক্লায়েন্ট",
    "lines": [ { "who": "other", "en": "...", "bn": "..." }, { "who": "you", "en": "...", "bn": "..." } ]
  },
  "speak": { "prompt": "কী নিয়ে বলবে", "frame": ["I'm …", "I work as …"], "seconds": 60, "sample": "A model answer." },
  "mission": "আজ বাস্তবে একটা ছোট কাজ।"
}
```

Rules (checked unless marked):
- `id`, `title`, `titleEn` equal the entry in `course.json`.
- `goal`: one Bangla sentence, at most 160 characters.
- `idea.title` at most 60 characters. `idea.body`: 2 or 3 paragraphs, each at most 420 characters. It carries the one insight of the day: why people get stuck here and the simple way through. Practical, never theory.
- `chunks`: exactly 6. `en` has 2 to 18 words and no Bangla letters. `bn` has Bangla letters. `note` is optional, Bangla, at most 160 characters: when to use the line, or how to say a hard sound.
- The six chunks belong together and are ordered from easiest to hardest. At least four must be usable word for word in a real conversation. (not checked)
- `dialogue.lines`: 6 to 8 lines, `who` is `you` or `other`, both appear, each line has `en` and `bn`, `en` at most 30 words. The `you` lines reuse at least three of the lesson's chunks, word for word or with one small change. (reuse not checked)
- `speak.frame`: 3 to 5 English sentence starters, each ending with `…`. `speak.seconds` is the week's value below. `speak.sample`: a model answer of 50 to 160 words that uses the frame and today's chunks.
- `mission`: one small action for today that takes under five minutes, at most 260 characters. Half of the missions in a week must be doable alone (self-talk, recording, saying lines to the mirror), because he will not have a client call every day. (not checked)

`speak.seconds` by week: weeks 1-2: 60. Weeks 3-4: 90. Weeks 5-7: 120. Weeks 8-9: 180. Weeks 10-11: 240. Week 12: 300, except `w12d5`: 600.

### Checkpoint

```json
{
  "id": "w01cp",
  "title": "সপ্তাহ ১ চেকপয়েন্ট",
  "intro": "এই সপ্তাহে কী শিখলে, দুই-তিন বাক্যে।",
  "selfCheck": ["আমি এখন ... বলতে পারি।"],
  "talk": { "prompt": "বাংলা", "frame": ["…"], "seconds": 120 },
  "roleplay": { "title": "বাংলা শিরোনাম", "scenario": "বাংলা বর্ণনা", "prompt": "English prompt for an AI voice partner" }
}
```

Rules (checked): `selfCheck` has exactly 5 "I can now" statements in Bangla. `talk.frame` has 3 to 6 starters. `talk.seconds`: weeks 1-3: 120. Weeks 4-7: 180. Weeks 8-11: 300. Week 12: 600. `roleplay.prompt` is English, 80 to 220 words.

The role-play prompt is pasted into the voice mode of an AI assistant. It must tell the assistant to:
play a named person in a concrete situation from this week; speak simple English at a calm pace; say one or two sentences at a time and ask one question at a time; wait for the learner's answer; not correct mistakes during the conversation; and after about eight exchanges, or when the learner says "feedback please", give feedback in simple English: two things done well, and three sentences the learner said with a more natural way to say each.

## Other files

`content/toolkit.json` (emergency phrases, always one tap away):
```json
{ "groups": [ { "id": "buy-time", "title": "বাংলা", "when": "কখন কাজে লাগে, এক বাক্যে", "phrases": [ { "en": "", "bn": "" } ] } ] }
```
8 to 12 groups, 5 to 7 phrases each.

`content/method.json` (how the course works, read once):
```json
{ "sections": [ { "id": "why-you-freeze", "title": "বাংলা", "body": ["অনুচ্ছেদ"], "points": ["ঐচ্ছিক ছোট তালিকা"] } ] }
```

## What each lesson covers

Week 1, নিজের কথা বলা (speak 60s)
- d1 name, role, where you are based, how long you have done this work
- d2 your services: build websites and web apps, improve search ranking, build AI tools; who you work with
- d3 a normal working day: "I usually…", "Most days I…", "In the evening I…"
- d4 what you did yesterday or last week: "I worked on…", "I fixed…", "I finished…", "I had a call with…"
- d5 plans: "I'm going to…", "I'm planning to…", "Next week I'll…", "I hope to…"
- d6 likes and reasons: "I really enjoy… because…", "I'm not a big fan of…", "What I like most is…"

Week 2, থেমে না যাওয়া (speak 60s)
- d1 buying time: "Let me think about that for a second.", "That's a good question.", "Let me put it this way."
- d2 asking to repeat or slow down, without shame: "Sorry, could you say that again?", "Could you speak a little slower, please?"
- d3 checking understanding: "Just to confirm, you want…", "So you mean…, right?", "Let me make sure I understood."
- d4 missing word: describe it. "It's a kind of…", "It's the thing you use to…", "I don't know the exact word, but…"
- d5 not knowing: "I'm not sure about that. Let me check and get back to you.", "I'll confirm by email today."
- d6 fixing a mistake and continuing: "Sorry, I mean…", "Let me say that again.", "What I'm trying to say is…"

Week 3, পরিষ্কার করে বলা (speak 90s). Chunks are practice sentences from real work talk that train the day's skill; notes say how to do it with the mouth.
- d1 speak slower than feels natural, pause at commas and after each idea; one idea per sentence
- d2 stress the words that carry meaning (numbers, names, not, new); the right syllable in common work words (develop, website, important, deadline)
- d3 F is not প (lip on teeth, blow air), V is not ভ/ব (lip on teeth, voice), W is round lips: "five files", "very", "we will work"
- d4 Z is not জ ("is", "easy", "design", "busy"), S against SH ("see/she", "same/shame"), TH ("think", "this", "three", "the")
- d5 15 against 50, 13 against 30, prices, dates, times, percentages, saying them slowly and repeating to confirm
- d6 spelling a name, saying an email address and a URL ("at", "dot", "dash", "underscore", "slash"), "M for Mike"

Week 4, মিটিং চালানো (speak 90s)
- d1 opening a call: greeting, "Can you hear me okay?", "How's your day going?", "Thanks for making time."
- d2 agenda: "Today I'd like to cover three things.", "First…, then…, and finally…", "Does that work for you?"
- d3 asking and inviting: "Could you tell me more about…?", "What do you think about…?", "Is there anything you'd like to add?"
- d4 agree and disagree politely: "I agree.", "That makes sense.", "I see your point, but…", "I'm not sure that will work, because…"
- d5 interrupting and keeping the turn: "Sorry to interrupt, but…", "Can I add something here?", "Let me just finish this point."
- d6 wrap-up: "So, to sum up…", "The next step is…", "I'll send you a summary by email.", "Thanks for your time."

Week 5, প্রজেক্ট নিয়ে কথা (speak 120s)
- d1 discovery questions: goal, users, the problem today, must-haves, examples they like, budget and timeline
- d2 explaining a project: what it is, who it is for, the main features, the technology in one plain sentence
- d3 scope: "This includes…", "This doesn't include…", "That would be a separate task.", "Let's keep the first version simple."
- d4 time: "It will take about two weeks.", "I can deliver it by Friday.", "I need three more days.", "To be safe, let's say…"
- d5 update: "So far, I've finished…", "Right now I'm working on…", "Next, I'll…", "I'm blocked on… I need… from you."
- d6 demo: "Let me share my screen.", "Can you see my screen?", "Here you can see…", "When I click this, …", "Any questions so far?"

Week 6, সমস্যা আর সমাধান (speak 120s)
- d1 explaining a bug plainly: what happens, when, who is affected, what you have found
- d2 bad news early and clearly: "I have an update, and it's not great news.", "We're going to be about two days late.", then the reason and the new plan
- d3 apology with ownership: "I'm sorry about that. That was my mistake.", "Here's what I'm doing to fix it.", no over-apologizing
- d4 options: "We have two options.", "Option one is faster but…", "I'd suggest…", "Which one do you prefer?"
- d5 saying no: "I'd love to help, but I can't do that this week.", "That's outside the current scope.", "What I can do is…"
- d6 complaints: listen, repeat the issue, thank, act. "I understand why you're upset.", "Let me look into it right now.", "I'll update you within an hour."

Week 7, টাকা আর দর-কষাকষি (speak 120s)
- d1 price without apology: "For this project, my price is…", "That includes…", "My hourly rate is…", then stop talking
- d2 proposal walk-through: problem, solution, what they get, timeline, price, next step
- d3 negotiation: "I understand the budget is tight.", "I can't lower the price, but I can reduce the scope.", "If we remove…, the price would be…"
- d4 extra requests: "That's a good idea. It's not in the current scope, though.", "I can add it for…", "Should I send you a quote for that?"
- d5 payment: "I usually take fifty percent upfront.", "I've sent the invoice.", "Just a quick reminder about the invoice from last week."
- d6 closing: "So, are we good to go ahead?", "I'll send the agreement today.", "Once I receive the deposit, I'll start right away."

Week 8, নিজের কাজ সহজ ভাষায় (speak 180s)
- d1 plain language and comparisons: "Think of it like…", "In simple terms…", "The easy way to understand this is…"
- d2 web and software words in plain speech: front end, back end, database, hosting, login, mobile-friendly, speed
- d3 SEO: keywords, ranking, traffic, why it takes months, reading a monthly report aloud ("Traffic went up by twenty percent.")
- d4 AI honestly: what it does well, where it makes mistakes, why a human checks; setting expectations
- d5 recommending: "I'd recommend…", "If I were you, I'd…", "The reason is…", "In my experience…"
- d6 comparing: "Compared to…", "The main difference is…", "This one is cheaper, but that one is faster.", "It depends on…"

Week 9, মতামত আর যুক্তি (speak 180s)
- d1 Point, Reason, Example, Point again: "I think… The main reason is… For example… So that's why…"
- d2 opinions with strength levels: "In my opinion…", "I strongly believe…", "I'm not completely sure, but I think…"
- d3 conditions: "If we launch next week, we can…", "If we had more time, I would…", "What if we…?"
- d4 objections: agree with the feeling, then answer. "That's a fair concern.", "Let me explain how we handle that."
- d5 benefits, not features: "This will save you about ten hours a week.", "This means your customers can…", "The biggest benefit is…"
- d6 surprise questions: buy time, give a short honest answer, offer more later. Uses week 2 tools with the week 9 structure.

Week 10, গল্প আর লম্বা কথা (speak 240s)
- d1 connectors that keep you talking: "so", "because", "but", "also", "on top of that", "that's why", "after that", "in the end"
- d2 project story: the situation, the problem, what I did, the result with a number
- d3 personal story: how I started, a hard time, what changed; "When I was…", "At that time…", "What I learned was…"
- d4 process: "First…", "Then…", "After that…", "Once that's done…", "Finally…"
- d5 making an answer longer: add a reason, an example, a detail, a comparison. "For instance…", "To give you an idea…", "Let me give you an example."
- d6 the 4-3-2 drill: tell the same talk in four minutes, then three, then two. Chunks are openers and closers for a talk; the idea explains the drill.

Week 11, কঠিন পরিস্থিতি (speak 240s)
- d1 upset client: slow voice, short sentences, no arguing. "I hear you.", "You're right to be frustrated.", "Here's what I'll do."
- d2 not understanding each other: "I'm having trouble with the audio.", "Could you type that in the chat?", "Let me say it in a different way."
- d3 pressure: "That's a fair question.", "I don't have that number with me. I'll send it today.", "Let me be honest with you."
- d4 first call: build trust fast, ask about their business, show you listened, suggest the next step
- d5 interviews and pitching yourself: strengths with proof, weakness answered honestly, "Why should we work with you?"
- d6 team talk: asking for help, giving kind feedback, delegating clearly ("Could you take care of…?", "By when can you finish it?")

Week 12, ঘণ্টার পর ঘণ্টা (speak 300s, d5 600s)
- d1 presentation opening and map: "Today I'm going to talk about…", "I've divided this into three parts.", "Let's start with…"
- d2 Q&A: "Thanks for the question.", "If I understand correctly, you're asking…", "Does that answer your question?"
- d3 casual talk: follow-up questions, showing interest, changing topic. "Oh really? How was it?", "That reminds me of…", "By the way…"
- d4 warmth: light humor about yourself, compliments, remembering details. "Haha, same here.", "I really appreciate that.", "How did the launch go?"
- d5 ten minutes on anything: the method (past, present, future; problem, cause, solution; three points with examples). Chunks are bridges that keep a long talk moving.
- d6 lifelong habit: daily self-talk, a weekly AI conversation, ইশ্ খাতা after every meeting. Chunks are lines for talking about your own progress.
