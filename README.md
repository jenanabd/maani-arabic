# Maani Arabic

The Quran's grammar, the classical way, one ayah at a time. Plan: [app-plan.md](app-plan.md) · Course: [syllabus.md](syllabus.md) · Product board: [pyramid-board.md](pyramid-board.md).

## Layout
| Folder | What it is |
|---|---|
| `content/` | **Lessons** (`content/en/*.json`) and the ayah data (`content/ayahs.json`). The founder edits these; every change is checked automatically |
| `packages/content` | The lesson format (schema), the lesson checks (the founder's rules as code), and the bundler that turns `content/` into what the app downloads |
| `apps/app` | The app: React + TypeScript + Vite + Tailwind (Capacitor for Android and iOS comes later) |
| `v2/`, `lessons/` | The buildathon v2 lessons. **Frozen**: the submitted link must not change until winners are announced |

## Commands (Node 22+)
```
npm install
npm run dev            # bundle the lessons, then run the app at http://localhost:5180
npm run content:check  # check every lesson against the rules
npm test               # unit tests (lesson rules, player logic, player screens)
npm run build          # check, bundle and build for production
npm run e2e                         # build, then walk every lesson on phone sizes in Chrome; screenshots in apps/app/e2e-results/
npm run review                      # build, then walk the course lessons as three learners (Amina, Yusuf, Sara); screenshot sheets
                                    # and a text dump in apps/app/review-results/. Claude reviews these before a lesson goes to the founder.
                                    # One lesson: LESSON=lesson-01 npm run review
```

## Voice-overs (free, recorded in Google AI Studio)
Only after the founder approves a lesson:
```
npm run approve -- en/lesson-01       # record the approval of this exact content
npm run voice:sheet -- en/lesson-01   # copy-paste script: content/voice/en/lesson-01.md
#   record the whole lesson in one AI Studio run (voice Charon), save it as lesson.wav in content/audio/en/lesson-01/
#   (or one card alone as card03.wav, e.g. a retake)
npm run voice:accept -- en/lesson-01  # cut lesson.wav into cards at the <long pause>s, convert to MP3, lock each to its script
```

**Voice-over tracker:** `npm run voice:board` writes `content/voice/board.html`: every course lesson's step (draft → approved → recorded → in the app) and each card's script with a Copy button. Claude publishes it as the founder's private "Voice-over tracker" artifact and republishes it after each change.
If a card's text changes later, its recording is left out (the Read text shows instead) and `content:check` names the card to re-record.

## The lesson checks
`npm run content:check` blocks a lesson that:
- doesn't match the format (typos in field names included);
- has more than 2 new terms (and warns above 1, which Stage 1 aims for);
- has a quiz without exactly one right answer, or two options with the same text;
- taps a word outside its ayah, or has an ayah whose word count doesn't match its meanings;
- cites a source that isn't listed;
- doesn't end on a done card, or has stages going backwards;
- shows a reviewer marker (CHECK, [H], TODO) in text the learner sees.

Reviewer notes (`reviewer`), voice scripts (`voice`) and `status` stay in `content/` and are removed before the app gets the lesson. Each bundled lesson carries a `contentVersion` (a hash of what the learner sees), saved with progress so every result traces back to the version the person saw.
