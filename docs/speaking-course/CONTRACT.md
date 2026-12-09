# Code contract: বলো

Everyone writing code for this app follows this file. The plan is in [PLAN.md](PLAN.md).

## Ground rules

- Vanilla ES modules, no bundler, no runtime dependencies, no TypeScript. Node >= 22 for scripts and tests.
- Every URL in HTML, CSS, JS and the web manifest is relative (`./src/main.js`, never `/src/main.js`). The site is served from a sub-path on GitHub Pages.
- No file over 400 lines. One component or view per file.
- Never put dynamic text into `innerHTML`. Build DOM with `h()` from `src/ui/dom.js` or `textContent`.
- Validate inputs, handle failure paths, never swallow errors. Release resources: stop microphone tracks, revoke object URLs, close IndexedDB handles, remove listeners in the view cleanup.
- Tests first for logic: `node:test` + `node:assert/strict`, files `tests/*.test.js`. Logic modules take their environment as parameters (storage backend, fetch function, today's date key) so they run in Node without a browser.
- No dead code, no commented-out code, no debug output, no unused imports. Comments explain constraints only.
- Interface text is Bangla script, তুমি form, plain words. English lesson lines stay English.

## Layout

```
index.html                 manifest.webmanifest   sw.js
assets/fonts/  assets/icons/
content/course.json        content/weeks/week-NN.json   content/toolkit.json   content/method.json
src/main.js  src/router.js
src/ui/dom.js
src/core/        logic, no DOM access except the browser-API wrappers named below
src/components/  shared widgets (subfolders lesson/ and tools/ for screen-specific widgets)
src/views/       one module per route
src/styles/      tokens.css base.css components.css + one css file per screen group
scripts/         dev-server.mjs  build-site.mjs  validate-content.mjs
tests/           *.test.js
```

## State (owned by `src/core/state.js`)

```js
{
  version: 1,
  startedOn: null,                 // 'YYYY-MM-DD' of first completed lesson
  settings: { name: '', dailyMinutes: 30, voiceURI: null, rate: 0.9 },
  lessons: { [lessonId]: { completedOn: 'YYYY-MM-DD' } },   // lessons and checkpoints
  resume: { [lessonId]: stepIndex },
  activity: { [dateKey]: count },  // practice actions per local day
  cards: { [cardId]: { box: 1, due: 'YYYY-MM-DD', reviews: 0 } },
  ish: [ { id, createdOn, situation, bn, en } ],
  meetings: [ { id, createdOn, title, points: [], questions: [] } ]
}
```

Ids: lesson `w01d1` .. `w12d6`, checkpoint `w01cp`, lesson card `w01d1:c0` .. `:c5`, ইশ্ খাতা card `ish:<entry id>`.
`dailyMinutes` is 15 or 30. `rate` is clamped to 0.6..1.1.

## Core API

All functions are named exports. Mutators receive a draft state and change it in place.

### `src/core/dates.js`
- `toDateKey(date = new Date())` -> `'YYYY-MM-DD'` in local time
- `addDays(dateKey, n)` -> dateKey
- `daysBetween(fromKey, toKey)` -> integer, `to - from`

### `src/core/state.js`
- `STATE_VERSION`
- `createInitialState()` -> State
- `migrate(raw)` -> State. Repairs partial or unknown input field by field. Returns the initial state for anything that is not an object. Never throws.

### `src/core/store.js`
- `createStore({ backend = globalThis.localStorage, key = 'bolo.state.v1' } = {})` -> store
  - `get()` -> current State
  - `update(mutator)` -> State. Runs `mutator(draft)` on a deep copy, saves, notifies subscribers. If saving fails (quota), throws an Error whose `code` is `'STORAGE_WRITE_FAILED'` and leaves the in-memory state unchanged.
  - `subscribe(listener)` -> unsubscribe function
  - `exportJson()` -> string
  - `importJson(json)` -> State. Throws an Error with `code` `'IMPORT_INVALID'` when the text is not a Bolo backup.
  - `reset()` -> State

### `src/core/progress.js`
- `listLessonIds(course)` -> ordered ids: `w01d1..w01d6, w01cp, w02d1, ...`
- `isLessonComplete(state, lessonId)` -> boolean
- `markLessonComplete(draft, lessonId, today)` sets `completedOn` once, sets `startedOn` once, calls `recordActivity`
- `recordActivity(draft, today)`
- `nextLessonId(state, course)` -> first id not completed, or `null`
- `currentStreak(activity, today)` -> consecutive days ending today, or ending yesterday when today has no activity yet
- `longestStreak(activity)` -> number
- `courseStats(state, course)` -> `{ done, total, percent }`
- `weekStats(state, week)` -> `{ done, total }` (week is a `course.weeks[]` item)

### `src/core/review.js` (Leitner boxes)
- `INTERVALS = [1, 2, 4, 8, 16]` days for box 1..5
- `lessonCardIds(lesson)` -> `['w01d1:c0', ...]`
- `ishCardId(entryId)` -> `'ish:<id>'`
- `addCards(draft, cardIds, today)` new cards start in box 1, due tomorrow. Existing cards are left alone.
- `removeCard(draft, cardId)`
- `gradeCard(draft, cardId, grade, today)` grade `'again'` -> box 1, due tomorrow. `'hard'` -> same box, due in that box's interval. `'easy'` -> next box (max 5), due in the new box's interval. Increments `reviews`. Throws on an unknown grade or card.
- `dueCardIds(state, today, limit = 20)` -> ids due on or before today, oldest due first
- `countDue(state, today)` -> number

### `src/core/content.js`
- `parseLessonId(id)` -> `{ week, day, isCheckpoint }` or `null` for a malformed id
- `personalize(text, settings)` -> replaces `{name}` with `settings.name`, or `Rahim` when the name is empty
- `createContentApi({ fetchJson, baseUrl = './content/' } = {})` -> api, with in-memory caching
  - `loadCourse()` -> Course
  - `loadWeek(weekNumber)` -> week file
  - `loadLesson(lessonId)` -> `{ kind: 'lesson' | 'checkpoint', item, week }` (`week` is the `course.weeks[]` item). Throws an Error with `code` `'NOT_FOUND'` for an unknown id.
  - `loadToolkit()`, `loadMethod()`
  - `resolveCard(cardId, state)` -> `{ id, en, bn, note, source: 'lesson' | 'ish', lessonId }` or `null` when the card no longer exists
  - The default `fetchJson(url)` uses `fetch`, and throws an Error with `code` `'CONTENT_LOAD_FAILED'` on a network error or a non-OK response.

### `src/core/text-match.js`
- `normalizeText(text)` -> lowercase words, punctuation removed, common contractions kept as one word
- `compareSpeech(target, heard)` -> `{ score, words: [{ word, matched }] }`, `score` 0..1 = share of target words found in order-tolerant matching

### Browser wrappers (feature-detect, never throw at import time)
- `src/core/speech.js`: `isSpeechSupported()`, `listEnglishVoices()` -> Promise of `[{ voiceURI, name, lang }]`, `speak(text, { rate, voiceURI } = {})` -> Promise that resolves when speech ends and cancels anything already speaking, `stopSpeaking()`
- `src/core/recorder.js`: `isRecordingSupported()`, `createRecorder()` -> `{ start(), stop(), cancel(), isRecording() }`. `start()` -> Promise, rejects with `code` `'MIC_DENIED'` or `'MIC_UNAVAILABLE'`. `stop()` -> Promise of `{ blob, seconds, mimeType }`. Microphone tracks are stopped on `stop()` and `cancel()`.
- `src/core/recordings-db.js` (IndexedDB): `saveRecording({ lessonId, label, blob, seconds, createdOn })` -> Promise of id, `listRecordings()` -> Promise of metadata without blobs, newest first, `getRecordingBlob(id)`, `deleteRecording(id)`
- `src/core/recognizer.js`: `isRecognitionSupported()`, `listenOnce({ lang = 'en-US', maxMs = 8000 } = {})` -> Promise of transcript string (empty string when nothing was heard), rejects with `code` `'MIC_DENIED'` or `'RECOGNITION_FAILED'`
- `src/core/pwa.js`: `registerServiceWorker({ onUpdateReady })`, `checkForUpdate()`, `applyUpdate()`, `canInstall()`, `promptInstall()`, `onInstallAvailabilityChange(listener)`, `isStandalone()`, `requestPersistentStorage()`

## Service worker and deploy

- `scripts/build-site.mjs` copies `index.html`, `manifest.webmanifest`, `sw.js`, `src/`, `content/`, `assets/` into `dist/` and writes `dist/precache-manifest.json`: `{ "version": "<12 hex chars>", "files": ["./", "./index.html", ...] }`. The version is a SHA-256 over every file's path and bytes, so it changes exactly when a shipped file changes.
- `sw.js` (classic script at the site root):
  - First install: fetch the manifest with `cache: 'no-store'`, cache every file into `bolo-<version>`, make it the current version.
  - Fetch: same-origin GET is answered from the current version's cache (`ignoreSearch`), then the network. An offline navigation falls back to the cached `./index.html`.
  - Message `CHECK_FOR_UPDATE`: fetch the manifest again. When the version differs, download into a new cache and keep it as pending, then post `{ type: 'UPDATE_READY', version }` to all window clients. A failed download leaves the current version untouched.
  - Message `APPLY_UPDATE`, or the next navigation request: promote pending to current and delete older `bolo-*` caches.
- `src/core/pwa.js` registers the worker only when the page is not on `localhost`/`127.0.0.1`, or when the URL has `?sw`. It sends `CHECK_FOR_UPDATE` on load and whenever the page becomes visible again (at most once per 10 minutes).
- `.github/workflows/pages.yml`: on push to `main` and manual dispatch: `npm test`, `npm run validate`, `npm run build`, upload `dist/`, deploy to GitHub Pages.

## Views

Each `src/views/<name>.js` exports:

```js
export async function mount(root, ctx) { /* render into root */ return cleanup; }  // cleanup optional
// ctx = { params, store, content, navigate(path), toast(message) }
```

The router calls `cleanup()` before the next view mounts. Routes (hash based):

| Route | Module | Screen |
| --- | --- | --- |
| `#/` | `home.js` | today: next lesson, streak, cards due |
| `#/course` | `course-map.js` | all weeks and lessons |
| `#/lesson/:id` | `lesson.js` | the 6-step lesson |
| `#/checkpoint/:id` | `checkpoint.js` | weekly checkpoint |
| `#/review` | `review.js` | spaced review session |
| `#/ish` | `ish-khata.js` | things I wished I had said |
| `#/tools` | `tools.js` | hub linking the screens below |
| `#/toolkit` | `toolkit.js` | emergency phrases |
| `#/meeting` | `meeting-prep.js` | prepare for a real meeting |
| `#/roleplays` | `roleplays.js` | AI role-play prompts |
| `#/recordings` | `recordings.js` | saved recordings |
| `#/method` | `method.js` | how the course works |
| `#/settings` | `settings.js` | name, voice, speed, backup, install |

Lesson steps, in order: ধারণা (idea), শোনো ও বলো (listen and repeat each chunk), মনে করে বলো (recall from the Bangla),
কথোপকথন (dialogue, then play your part), নিজে বলো (timed talk, record, listen back), আজকের মিশন (mission, finish).
Finishing calls `markLessonComplete` and `addCards` for the lesson's six chunks. In 15-minute mode the dialogue role-play is optional.

## Design system

Tokens, type scale and shared classes are in `src/styles/tokens.css`, `base.css`, `components.css`. Use the tokens; do not add new colours or font families. Shared components in `src/components/` are listed at the top of `components.css`.
