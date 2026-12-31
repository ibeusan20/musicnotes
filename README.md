# musicnotes


MusicNotes is a browser-based music theory practice application
built with React, TypeScript, Vite and VexFlow.

## Features

- Note recognition in treble, bass, alto and tenor clefs
- Written interval recognition
- Major and minor scale recognition
- Chord recognition: major, minor, diminished and augmented triads, seven seventh-chord types, and their inversions (40 forms)
- Diatonic mode recognition
- Movable-do solfège practice in major and natural minor keys (do-based), with a tonic reference in playback
- Independent settings and statistics for each practice mode
- Croatian and English interface
- Croatian note naming by default, with optional international note names and fixed-do solfège independent of interface language and octave notation
- Light, dark and system themes
- Local progress persistence
- Key signature recognition: 15 major and 15 relative minor keys
- Audio playback for notes, melodic intervals, chords, scales and modes
- Mixed practice: combine selected exercise types in one session, using their individual settings and separate mixed-mode statistics
- Exam mode: 10, 20 or 50 questions with delayed feedback, percentage scoring and a detailed answer review.
- JSON backup and restore for all practice settings, statistics, legacy statistics, language and theme preferences.
- Printable A4 exam worksheets with 10, 20 or 50 questions, compact layouts, readable notation, answer lines and a separate answer key.
- Automatic octave-based audio normalization for improved audibility on small speakers and headphones, preserving melodic intervals and chord voicing.
- Key signature recognition: 15 major and 15 relative minor keys, with explicit major/minor prompts to avoid ambiguity.
- Printable A4 exam worksheets with 10, 20 or 50 questions, including music notation, blank answer lines and a separate answer key.
- Independent limits of 0–7 sharps and flats in key signatures for keys, scales and modes (also used in mixed practice and exams).
- Balanced question allocation across selected exercise types in online and printable mixed exams, with randomized question order.

### Audio playback normalization

Playback is automatically shifted by whole octaves toward the preferred C4–B5 range (approximately 262–988 Hz).

The same octave shift is applied to the entire playback sequence, preserving musical relationships between notes.

Written notation, expected answers and original note frequencies remain unchanged. Octave normalization is disabled when ear training requires octave identification.

### Note naming

The note naming preference defaults to Croatian on new installations and when
restoring older settings or backups. International naming or fixed-do solfège can be selected in
the settings for exercises that require note names (including mixed practice).

In Croatian notation, H is B natural and B/hes is B flat. In international
notation, B is B natural and Bb is B flat. ASCII and musical accidental symbols
are accepted in international mode, including double accidentals and naturals.
Fixed-do solfège maps do, re, mi, fa, sol, la, si to C–B. So and ti are
accepted aliases for sol and si; altered notes use accidentals (e.g. do#,
sib, fa##). This is absolute naming, not movable-do or chromatic solfège.
Both scientific (C4) and traditional (c1) octave notation remain supported.
Croatian and English scale, mode and key terms are accepted with every naming
system. Correct answers and worksheet solutions use the selected interface
language for terminology and the selected naming system for pitches.
Changing the naming convention does not reset current practice statistics or
change the generated pitches. Exams preserve the selected naming convention
for grading and answer keys.

### Movable-do solfège

Choose the dedicated movable-do practice mode to identify a scale degree
relative to the given tonic. In major, use do, re, mi, fa, sol, la, si
(ti). In natural minor this exercise uses do-based minor: do, re, me,
fa, sol, le, te. So and ti are accepted aliases where applicable.
The selected key and its signature establish the tonal context; audio
plays the tonic followed by the target note. Clefs, key type and key
signature limits are configurable. Practice, mixed sessions, exams,
printable worksheets, mistake review and progress use the same generator.
No chromatic or la-based minor exercises are included.

## Local development

Requirements: Node.js 24 and npm.

```bash
cd musicnotes-src
npm ci
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Application architecture

- `src/App.tsx` coordinates the application workflows and composes the UI.
- `src/hooks/usePracticeSession.ts` owns the practice reducer, practice settings, statistics, persistence, and backup restoration.
- `src/hooks/useExamSession.ts` manages online and printable exam sessions independently of practice statistics.
- `src/hooks/useQuestionAudio.ts` manages playback state, audio errors, and keyboard shortcuts.
- `src/hooks/useUiPreferences.ts` manages language, theme, octave notation, and their persistence.
- `src/components/` holds UI presentation; `src/domain/` retains music theory and pure application rules; `src/lib/` manages browser integrations.

## Automated tests

- Domain and storage tests run in Vitest's Node environment.
- `tests/app*.test.tsx` contains React Testing Library integration tests
  for practice, exams, audio controls, layout/settings, privacy, mistake
  review and progress history. Each suite shares the test-only
  `tests/helpers/appTest.tsx` setup.
- Component tests cover the contact form and printable exam layout.
- `tests/audioEngine.test.ts` exercises the Web Audio adapter with mocked
  browser audio nodes, including cancellation and error recovery.
- `tests/setup.ts` supplies a reproducible random sequence reset before
  each test. Tests may override Math.random when a particular choice is
  required. Use real browser tests for actual SVG rendering and layout.

From `musicnotes-src/`:

```bash
npm test
npm run test:watch
npm run test:coverage
npm run build
```

Open `coverage/index.html` for the per-file report. Coverage includes
all TypeScript source files, including unimported files. The terminal
summary reports statements, branches, functions and lines; check missed
branches and critical workflows before increasing the test count.
Coverage is a guide, not a pass/fail target. Reproduce a single failure
with, for example, `npm test -- tests/appExam.test.tsx`.
The GitHub Actions workflows run the test suite and production build.

### Browser tests (Playwright)

The dedicated `e2e/` suite runs on Chromium, Firefox and WebKit using a local Vite preview of
the production build at `http://127.0.0.1:4173/musicnotes/`.
Each test has an isolated browser context and predictable randomness.
External requests are blocked; the contact form uses a simulated response.

From `musicnotes-src/`, install the Playwright browsers once and run the complete suite:

```bash
npx playwright install chromium firefox webkit
npm run test:e2e
```

On Linux, if browser system dependencies are missing, use
`npx playwright install --with-deps chromium firefox webkit`.

`npm run test:e2e` builds the app first. Run a focused test or a headed
browser as follows:

```bash
npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit e2e/exams.spec.ts
npm run test:e2e -- --headed
npx playwright show-report
```

After building, `npx playwright test --ui` opens interactive test mode.
If the preview port is occupied, stop the other server and rerun the tests.
The HTML report is in `playwright-report/`; failure screenshots and traces
are in `test-results/`. GitHub Actions uploads failure diagnostics for
seven days.

Pull requests run the unit/integration tests and build, then a parallel
matrix runs the same E2E suite on each browser. Each browser has an
independent status and failure diagnostics. Deployment to the website
retains the Chromium check.

Firefox does not support full Playwright mobile emulation (`isMobile`).
The touch test therefore uses a narrow viewport and touch input on all
engines. WebKit coverage tests the browser engine, not the installed
Safari application or an actual iOS device.

Firefox needs a working audio output for the real Web Audio playback
test. The Linux CI job configures a virtual PulseAudio sink; on a local
machine, ensure that an audio output is available. The test verifies
native oscillator creation, not the sound heard through speakers.

### Production JavaScript bundle

Measured on version 1.24.0 with the same locked dependencies and
`npm run build` (Vite 8.4.4):

| Initial JavaScript | Before | After |
| --- | ---: | ---: |
| Minified | 1,457.74 kB | 1,057.11 kB |
| Gzipped | 792.80 kB | 490.05 kB |
| Largest chunk (minified) | 1,457.74 kB | 391.35 kB |

Initial size includes the entry script and all statically imported chunks,
not just the entry script. Gzip sizes are summed per chunk from Vite's output.

Bundle inspection identified VexFlow (about 1.33 MB of rendered module
code before minification) and React DOM (about 0.54 MB) as the largest
dependencies. VexFlow's full entry includes unused Gonville, Petaluma
and Petaluma Script fonts. The official `vexflow/bravura` entry retains
the existing Bravura and Academico fonts, reducing initial JavaScript
by about 27% minified and 38% gzipped.

Rolldown splits the notation renderer and its fonts into separate
cacheable chunks. Notation remains eagerly loaded because it is needed
for the initial exercise; splitting alone does not reduce initial bytes.
No extra dependency or higher chunk warning threshold is required.
Reproduce the measurement with `npm run build` in `musicnotes-src/`.

## CI/CD Pipeline

Deployment is automated using **GitHub Actions** and follows a cross-repository CI/CD workflow.

On every push to `main` (or manual trigger):

1. **Checkout** – Fetch the MusicNotes source code.
2. **Install** – Set up Node.js and install locked dependencies using `npm ci`.
3. **Test** – Run automated tests with Vitest.
4. **Build** – Validate TypeScript and generate production assets using Vite.
5. **Browser tests** – Install Chromium and run Playwright against the production build.
6. **Deploy** – If all checks pass, use `rsync --delete` to replace the `musicnotes/` directory in the [website repository](https://github.com/ibeusan20/ibeusan20.github.io) with the contents of `dist/`.
7. **Commit & publish** – Commit and push only when generated files have changed, triggering GitHub Pages deployment.

**Security:** Cross-repository authentication uses a fine-grained GitHub PAT stored as an Actions secret (`SITE_REPO_TOKEN`), with write access restricted to the destination repository.

**Result:** Every successful deployment is traceable to a source commit. Failed tests or builds prevent deployment, keeping the previously published version intact.

**Live:** [ivanbeusan.from.hr/musicnotes](https://ivanbeusan.from.hr/musicnotes/)

**Workflow:** [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)

## Privacy

MusicNotes operates entirely in the browser and does
not require user accounts or use visitor analytics,
advertising or tracking cookies.

Practice statistics and preferences are stored locally
to allow users to continue practising between visits.

Users can clear their saved MusicNotes data through
the privacy policy.

[Privacy Policy](https://ivanbeusan.from.hr/musicnotes/#privacy)

## License

Copyright © 2026 Ivan Beusan. All rights reserved.

This project is proprietary software, not open source.
Reuse, modification or distribution of the source code requires
prior written permission from the copyright holder.

See [LICENSE](LICENSE) for details.