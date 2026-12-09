# Tracking: বলো speaking course

Update this file at every milestone. After a context compaction, read this before doing anything else.

## Decisions made

- Format: interactive web app, installable PWA, offline, GitHub Pages. Static vanilla ES modules, no bundler.
- Explanations in Bangla script, তুমি form. English lines in English.
- Course: 12 weeks, 6 lessons + 1 checkpoint per week. Default 30 minutes a day, 15-minute short mode.
- Theme: paper-light "খাতা" (ruled paper, red margin, ballpoint blue). Fonts self-hosted: Tiro Bangla, Anek Bangla.
- Deploy: GitHub Actions workflow builds `dist/` and deploys to Pages.
- Service worker is not registered on localhost unless the URL has `?sw` (dev stays cache-free).
- Sub-agents: opus, xhigh. Main thread writes the shell and design system.

## Open points for the user

- Resolved 2026-12-09: the user created `masmilondev/speak-english` (public, empty) and asked for everything to be
  pushed there. Remote: `git@github.com-masmilondev:masmilondev/speak-english.git` (SSH alias, so the missing
  `workflow` scope on the `gh` HTTPS token does not matter). Branch `main`.
- Live link once Pages is on: `https://masmilondev.github.io/speak-english/`.

## Status

| Phase | State |
| --- | --- |
| 0 Plan, curriculum, contracts | done |
| 1 Engine and content (wave 1) | done: `npm test` 278 pass, `npm run validate` OK (15 files, 72 lessons, 432 chunks) |
| 2 Shell and design system | done: boots at `npm start`, shows the error state until views exist |
| 3 Screens (wave 2) | done: 13 views, `npm test` 347 pass |
| 4 Integration and verification | done: browser walk-through at phone size; on `dist/` the app loaded with the server stopped, and a rebuilt version showed the update offer and applied it |
| 5 Publish | deployed: https://masmilondev.github.io/speak-english/ (version `cac2b23c5fe7`, 139 files cached by the service worker in desktop Chrome). Remaining: the user installs it on the phone and checks offline start, voice, microphone |

## Log

- 2026-12-09: Plan, curriculum spine, contracts written. Wave 1 dispatched (7 agents: core logic, platform/PWA,
  lessons 1-3, 4-6, 7-9, 10-12, toolkit+method).
- 2026-12-09: Shell written by main thread: `index.html`, `manifest.webmanifest`, fonts and icons in `assets/`,
  `src/styles/{fonts,tokens,base,components,chrome}.css`, `src/main.js`, `src/router.js`, `src/routes.js`,
  `src/ui/{dom,icons}.js`, `src/components/{app-nav,page-header,say-button,sentence-sheet,toast,empty-state,error-state}.js`,
  `.claude/launch.json` (bolo-dev on 4173, bolo-dist on 4174). Not yet run in a browser (waits for core modules).
  `index.html` links `src/styles/learn.css` and `src/styles/tools.css`, which the wave 2 agents create.
- 2026-12-09: Wave 2 done (learning screens, tool screens). Integration fixes by main thread: `stopListening()` in
  recognizer, `startInstallTracking()` called at boot, `navigate(path, { replace })` in the router, scroll padding
  for the tab bar, `bnDuration` input check, `resolveCard` returns null for a notebook entry with no English line.
- Not verified by automation: real speech output, real speech recognition, real microphone recording, the
  install prompt on a phone. These need a check on the phone after the first deploy.
- 2026-12-09: Pushed 8 commits to `main`, enabled Pages (Actions source), first deploy run succeeded. Live site
  checked in desktop Chrome: lesson loads under the sub-path, service worker activated and controlling the page.
