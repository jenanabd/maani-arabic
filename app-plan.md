# Maani Arabic: full app plan, v2 (2026-12-14)

**Status:** a plan by Claude for the founder. Founder decisions are marked **[F]**, Claude's proposals **[H]**. Open decisions are listed at the end. The course itself is in [syllabus.md](syllabus.md).

**Changed in v2 (2026-12-14):** the AI tutor is in the MVP [F], so there is a server at launch (§2b). New: the MVP feature set and habit loop (§7). Stage 1 is now 95 lessons after the coverage check; launch scope is Modules 0–8 (44 lessons).

## 0. First: the buildathon closes tonight
- Submission deadline: **Sun 13 Dec 2026, 11:59 PM EST** ([buildathon-rules.md](buildathon-rules.md)).
- "The app and code must stay as they were at the deadline until winners are announced." So the submitted v2 link (Lessons 1–2) is **frozen**: no more publishes to it after submitting.
- The full app is built **as a new project after the deadline**. It doesn't touch the submitted link.

## 1. What we're building, and how we'll know it works
**The product [F]:** a beginner-friendly, Duolingo-style Quranic Arabic app that teaches the Quran's **grammar the classical way** (nahw, sarf, balāgha), not word lists. Short lessons, lots of tapping and quizzes, a teacher's voice on every card, an AI tutor for questions, a premium and fun feel, and part of the Maani family under one Maani subscription.

**Evidence so far:**
- Round 2 (n=9): the v2 format works, with 8 of 9 positive.
- The gap is the starting pace for complete beginners. The syllabus fixes that.
- Nobody has yet shown they come back on their own, so that is what the app has to prove.

**Success measures (the lean test):**
| Measure | Target for the closed beta [H] | Why |
|---|---|---|
| Day-1 return (learner comes back the next day) | ≥ 40% | The first sign of a habit |
| Day-7 return | ≥ 20% | Habit, not novelty |
| Lesson completion (started → finished) | ≥ 80% | The lessons are the right size |
| "How would you feel if you could no longer use it?": very disappointed | ≥ 40% of active beta users | The standard product-market fit test |

## 2. Stack: reuse Maani's, with separate data
Yes: use the same stack as Maani. You and your tools already know it, and it is already production-proven at Maani's traffic. What's needed is **separation inside the same accounts**, not new accounts.

| Part | Choice | Why | Extra cost |
|---|---|---|---|
| App | React + TypeScript + Vite + Tailwind, wrapped with **Capacitor** for Android and iOS (same as Maani) | One codebase for web, Android and iOS. Maani already has `@capacitor/haptics`, push notifications, the in-app update prompt and store experience | $0 |
| Web hosting | **Vercel**, a new project in the same account | Preview links for every change; also the easy share link for testers | $0 on the current plan [check the plan's project limits] |
| Login and data | **Appwrite**, in the **same Maani project**, with a **new database** "Maani Arabic" (see 2a) | One Maani login and one subscription across apps [F: one Maani subscription] | $0 |
| Lesson content | Lesson JSON files in **git**, checked automatically, built into versioned bundles | Lessons are reviewed like code, cached for offline use, and cost nothing to serve | $0 |
| Audio | **Cloudflare R2**, which Maani already uses (`backend/lib/r2.js`): a new bucket or a `maani-arabic/` folder | Cheap storage and free downloads; files are named by content hash, so they cache forever | pennies |
| Teacher voice | **Recorded by the founder in Google AI Studio, free** [F, 2026-12-14], from a copy-paste script sheet, only after the founder approves the lesson. Never made at run time | No API cost. Costs the founder's time: one run per lesson, plus any single-card retakes | $0 |
| Server | **A small API for the AI tutor, from launch** [F: AI tutor in the MVP]: a new Web App on Maani's **existing Azure B1 plan** (see 2b) | Lessons still come from the CDN and progress still goes to Appwrite directly. The server only does what can't happen on the phone: calling the AI with a secret key, and enforcing daily limits | $0 plan cost |
| AI tutor | **Gemini** (text), the same key and call patterns as Maani's backend [H] | Already paid for and known. Answers are grounded in the lesson card and classical sources (§7) | usage-based, capped per user per day (§9) |
| Subscriptions | **RevenueCat**, the same project and the same entitlement as Maani | One payment unlocks every Maani app, because the user ID is the same Maani login | $0 extra |
| Analytics | **PostHog**, a new project in the same organisation | Lesson funnels and day-1 / day-7 retention, kept apart from Maani's numbers | free tier |
| Error monitoring | **Sentry** (free tier), new: Maani has none today | Crashes on real phones get reported to us before users do | free tier |

### 2a. Appwrite: do we need another Pro?
**No.** Appwrite Pro is now priced per project: $25/month for the first, **$15/month for each extra project** in the same organisation ([Appwrite pricing](https://appwrite.io/pricing)). There are two options:

| | **A. Same project, new database** [H, recommended] | B. New project in the same organisation |
|---|---|---|
| Login | **One Maani account** works in every Maani app | A separate account per app, unless we build a bridge (complex) |
| Subscription | One RevenueCat user ID → **one subscription across apps** | Needs mapping between user IDs |
| Cost | $0 | +$15/month, plus its own usage |
| Isolation | Shared usage quotas, and server API keys can reach both databases | Fully separate |
| Risk to manage | Keep table permissions strict; any future Arabic server gets its own API key with minimal scopes | — |

Option A fits "one Maani subscription" [F]. Before choosing, check Maani's current usage in the Appwrite console against the Pro quotas, because both apps would share them.

### 2b. Azure: do we need another server?
**No new server, but a new app on the server you already pay for.** Because the AI tutor is in the MVP [F], add a **second Web App on the existing B1 App Service plan** from launch: no extra plan cost, its own deploys and settings, and its own Appwrite API key with only the scopes it needs.
- **Reuse Maani's backend patterns:** Express with helmet and express-rate-limit; the Gemini calls in `backend/services/gemini-speech.js`; the per-user daily cap pattern of Maani's `ai_usage_daily` table.
- **What it does, and only this:**
  - `POST /tutor/ask`: checks the Appwrite login (JWT), checks the daily cap, builds a grounded prompt from the lesson card, calls Gemini and returns the answer.
  - Logs usage to `ar_ai_usage`.
- **Watch the shared plan:** apps on one plan share its CPU and memory. Move the plan up to B2 or S1 under sustained load ([Azure App Service plans](https://learn.microsoft.com/azure/app-service/overview-hosting-plans)). Maani's own scaling notes are in `maani/docs/backend-redis-notifications-plan.md`.

## 3. How it fits together
```
 Phone / browser (React + Capacitor)
   │  lesson bundles + audio  ←──────  Cloudflare R2 / Vercel CDN  ←── CI builds from git (content checked, voice made once)
   │  login, progress, review queue ──→ Appwrite (Maani project → "Maani Arabic" database)
   │  events (lesson started/finished, answers) ──→ PostHog
   │  crashes ──→ Sentry
   │  subscription ──→ RevenueCat (shared Maani entitlement)
   └─ AI tutor ("Ask about this card") ──→ Azure Web App (existing B1 plan) ──→ Gemini
```
**Offline first:** the app ships with the current unit's lessons and audio. It saves progress on the phone and syncs it when online, so a lesson never fails on bad signal.

## 4. Data design (Appwrite, "Maani Arabic" database)
Lesson content is **not** in the database. It lives in git as versioned files. The database holds only each learner's own state. Every row is readable and writable **only by its owner** (`Role.user(id)`), with row-level security on and no public access.

| Table | Fields | Indexes | Notes |
|---|---|---|---|
| `ar_profiles` | userId, uiLanguage, lessonLanguage, startLevel, dailyGoal, reminderTime, timezone, settings {soundEffects, haptics, teacherVoice, autoplayVoice, waitForTeacher, reducedMotion, theme}, currentStreak, longestStreak, streakFreezes, createdAt | unique(userId) | One row per learner |
| `ar_lesson_progress` | userId, lessonId, contentVersion, status (started / completed), lastCard, bestScore, attempts, firstCompletedAt, lastCompletedAt | unique(userId, lessonId) | `contentVersion` records **which version of the lesson** the learner saw, so every result traces back to it |
| `ar_review_items` | userId, itemId (e.g. `term:ism`, `q:u03-l2-c4`), box, intervalDays, dueAt, lapses, lastSeenAt | (userId, dueAt) | The spaced-repetition review queue |
| `ar_daily_activity` | userId, date (learner's local date), xp, lessonsDone, minutes, sessions | unique(userId, date) | Streaks, daily goals and stats are worked out from this |
| `ar_word_bank` | userId, itemId (e.g. `term:ism`, `word:1:2:1`), kind (term / word), firstSeenLesson, addedAt, starred | unique(userId, itemId) | The word bank. Its review state lives in `ar_review_items`, so there's one queue |
| `ar_ai_usage` | userId, date, questions, inputTokens, outputTokens | unique(userId, date) | Daily caps and cost tracking. Written **only by the server** (no client write permission) |
| `ar_gems_seen` | userId, gemId, seenAt, saved | unique(userId, gemId) | Daily "why this word" gems the learner has unlocked |

**Worked out, not stored:** the key-takeaways library and the salah meter come from `ar_lesson_progress` plus the content files, so they need no tables.

Single answers and screen events go to **PostHog, not the database**. That keeps database writes low, and question-level analysis ("which question do most people get wrong?") happens there.

## 5. Lesson content pipeline
- **Format:** the v2 lesson JSON (cards: tiles, build, tap, split, quiz, compare, sort, challenge, done), plus `unit`, `type` (learn / ayah / practice / checkpoint), `terms` and `language`.
- **Checked automatically on every change (CI)**, turning the founder's lesson rules into tests:
  - the schema is valid;
  - at most 2 new terms per lesson [F] (an error), and a warning above 1, which Stage 1 aims for ([syllabus.md](syllabus.md));
  - every term is introduced before a lesson uses it;
  - every source key exists;
  - every ayah word has a meaning;
  - targets fall inside the ayah;
  - no reviewer notes leak into the app build;
  - quiz options carry no colour hints;
  - **no card scrolls** at 360×640 and 390×844 (the overflow check used on v2).
- **Reading text and voice [F, 2026-12-14]:** each card has one `teach` text, written to be read (at most 45 words, aim for 35). Read mode shows it; the teacher's voice speaks it, with the approved Arabic spellings swapped in for the speech engine (أَلْ, فِعِل). A card can have its own `voice` script when the spoken version should differ. So the founder edits one text per card, not two.
- **Voice-over workflow [F, 2026-12-14]: approve first, then record for free in AI Studio.**
  1. The founder approves a lesson → `npm run approve -- en/lesson-01` records the approval against a hash of the lesson's text.
  2. `npm run voice:sheet -- en/lesson-01` writes `content/voice/en/lesson-01.md`: the whole lesson as one copy-paste block, plus one block per card, with the AI Studio steps (voice Charon, the style line in its own box). It refuses lessons that aren't approved, or changed after approval. The same scripts, with Copy buttons and each lesson's status, are on the founder's private **Voice-over tracker** page (`npm run voice:board`).
  3. **One run per lesson [F, 2026-12-14]:** the founder pastes the whole lesson once, with Gemini's `<long pause>` tag between cards (a tag listed in Google's speech-generation docs), and saves `lesson.wav` into `content/audio/en/lesson-01/`. A single card can still be recorded alone as `card03.wav`; that wins over its clip from `lesson.wav`.
  4. `npm run voice:accept -- en/lesson-01` cuts `lesson.wav` into cards at the long pauses, converts each to a small MP3 (64 kbps, about 8 KB a second), and locks each one to its card's script. It takes nothing in unless the long pauses stand clearly apart from the pauses between sentences and every clip's length fits its script. Tested 2026-12-14 with Windows' built-in voice on Lesson 1: with pauses between cards, all 7 cuts landed within 0.1 s of each card recorded alone; without them, it refused. Not yet tested on a real AI Studio recording.
  5. If a card's text changes later, its old recording is left out of the app (the Read text shows instead), and the lesson check names the card to re-record. Only that card is redone.
- **Versions:** each lesson's version is a hash of its content. The app records it with progress and with feedback, so every result traces back to the exact version the person saw.
- **Updates without a store release:** the app checks a small manifest and downloads new or fixed lessons. Store releases are only for app code.

## 6. Engineering standards
- **Code:** TypeScript strict, ESLint and Prettier. An npm workspaces monorepo: `apps/app`, `packages/lesson-player`, `packages/content`, `tools/voice`.
- **Tests:**
  - unit tests (Vitest) for scoring, unlocking and the review queue;
  - Playwright end-to-end tests that walk every lesson on phone sizes;
  - accessibility checks with axe.
  - CI blocks merging when a test fails.
- **Environments:** dev, staging and production, each with its own Appwrite database, PostHog project and Vercel environment. Preview builds go to testers before release.
- **Security:**
  - No API keys in the app or the repo: secrets go in GitHub Actions secrets and Azure / Vercel settings.
  - Strict row permissions and a content security policy on the web.
  - Dependabot and `npm audit` run in CI.
  - Rate limits and a per-user daily cap on the AI endpoint (Maani's backend already uses helmet and express-rate-limit). The Gemini key lives only on the server.
  - The AI prompt never includes names or emails, only the lesson card and the question.
  - **Never send learners' personal data to outside services** beyond what each service needs.
- **Privacy:**
  - Collect the minimum.
  - **In-app account deletion** (required by both app stores).
  - A privacy policy, data export, and analytics events with no names or emails.
- **Accessibility:**
  - WCAG AA contrast.
  - Screen-reader labels; Arabic marked with `lang="ar"` and `dir="rtl"`.
  - Respect reduced-motion settings; touch targets of at least 44 px.
- **Performance:** first lesson usable in under 2 seconds on a mid-range Android. App bundle under 300 KB gzipped before content, and lessons preloaded one ahead.
- **Releases:** Android first (Play internal testing → closed testing with pioneers → production), then iOS TestFlight → App Store. The web version runs the same code.

## 6a. Languages [F, 2026-12-13]
**English, Bangla, Indonesian, Malay, Urdu and Farsi.** The app is built for all six from day 1; the lessons themselves can arrive language by language.
- **Right-to-left screens:** Urdu and Farsi read right to left, so the whole interface must mirror: buttons, progress bar, arrows and the path. This is built in from the start (CSS logical properties, `dir` set per language) and tested in every language.
- **Fonts:** Lexend covers English, Indonesian and Malay only. Bangla needs a Bengali font (e.g. Noto Sans Bengali), Urdu a Nastaliq font (Noto Nastaliq Urdu, which needs more line height), and Farsi a Persian Naskh font (e.g. Vazirmatn). Quranic Arabic stays in Scheherazade New in every language.
- **Lesson text:** written once in English, then translated per language and **checked by a native speaker who knows the grammar** before release. Arabic terms stay the same everywhere (ism, ḥarf, fiʿl); only their plain meaning is translated. Many Arabic words are already familiar in Urdu, Farsi, Malay and Indonesian (kitāb, ʿilm, raḥmat), so lessons can point to them.
- **Interface text:** every string lives in translation files from the start, never hard-coded.
- **Teacher voice per language:** about $3 per language for Stage 1. [CHECK] that Gemini TTS speaks Bangla, Urdu and Farsi well before relying on it; run a short test sentence per language (under 1 cent each), as with فِعِل.
- **Ayah meanings:** word-by-word and full translations per language from the Quran Foundation, where they exist for that language. [CHECK] coverage for Farsi and Malay.
- **Order of release [H]:** start the beta in English, then add the others as their translations are checked. In the pioneer form, "learn in my own language" was the lowest-rated need (2.18 of 5), and 10 of 11 were comfortable in English. But that sample barely reached people who aren't, so each language's own learners are the real test.

## 7. MVP feature set and the habit loop [plan approved 2026-12-14]
**Value proposition (v3, [pyramid-board.md](pyramid-board.md) layer 3):** for Muslims who pray every day but don't understand what they recite, Maani Arabic teaches the Quran's grammar the classical way, in 3-minute lessons that each pay off in your next salah.

### 7a. Features, sorted by the Kano model
Compared against Bayyinah Arabic ([bayyinah-teardown.md](bayyinah-teardown.md)), Kalaam, Arabic Explorer, Iqra Quranic Grammar, Hady, Warsh and Qurania ([competitors.md](competitors.md)).

| Kano | Feature | Why it's here |
|---|---|---|
| **Must-have** (expected; missing it loses users) | 3-minute interactive lessons with instant feedback and the teacher's voice (the v2 player) | Category standard; proven in round 2 (8 of 9) |
| Must-have | The path with unlocks; **Continue** one tap from opening the app; resume mid-lesson | Bayyinah, Duolingo |
| Must-have | **Daily review**: spaced repetition, about 10 questions | Bayyinah has it; it's what makes learning stick |
| Must-have | **Word bank**: the terms and ayah words met so far, by stage, with a flashcard mode. Feeds the daily review | Founder; Bayyinah |
| Must-have | **Key takeaways** library: one line per lesson | Bayyinah |
| Must-have | Streak with freezes, a daily goal the learner picks, reminders. No shaming | Category standard; Quran Foundation rules |
| Must-have | Stats: time, accuracy, sessions | Bayyinah |
| Must-have | Sound effects and haptics, each with its own switch; account, sync, delete account | Founder; store rules |
| Performance | **Read or Listen [F, 2026-12-14]:** chosen on first launch, switchable mid-lesson. Listen: the teacher explains, the screen stays light. Read: the explanation is on the card, folding to one line once answered | Some learners prefer reading; round 1 testers found text-heavy screens tiring, round 2 liked the voice. Both, without clutter. Read mode also lets a language launch before its voice is checked |
| Performance | **Varied, lesson-specific exercises [F, 2026-12-14]:** match pairs, fill the gap, find the root pattern, build the ayah, sort, tap in the ayah, split, compare, quizzes. Each lesson uses the ones that fit its idea | "More drills", "lots of quizzes" (rounds 1–2). Not one repeated multiple-choice format |
| **Performance** (where we beat everyone) | **Salah meter**: Al-Fātiḥah's 29 words, each lighting up when the learner can explain it. Progress measured in the Quran, not in XP | Nobody else measures progress in your salah. Bayyinah's first Fātiḥah lesson is #86; ours is #1 |
| Performance | **AI tutor [F, MVP]: "Ask about this card"**. Grounded in the lesson, the Quranic Arabic Corpus tags and classical iʿrāb; answers in the learner's language; labelled as AI; never rewrites Quranic text | "Answers when stuck" has opportunity score 4.91; Bayyinah has no tutor |
| Performance | **Gentle start**: idea first, Arabic name later; Stage 1 has at most 1 new term per lesson | The round 2 gap |
| **Delighter** (unexpected; wins love) | **Daily "why this word" gem**: unlocked by today's lesson, then met in your next salah | The top unmet need ("why this word", satisfaction 2.00); Bayyinah's balāgha is "coming soon" |
| Delighter | **Prayer-anchored reminder**: tied to a prayer the learner picks ("Before Maghrib: 3 minutes on what you'll recite") | Builds on a habit people already do 5 times a day |
| Delighter | Works offline | Bayyinah needs a connection |
| **Later** (cut list) | Mushaf review across real pages (v1.1, ordered by what's been taught); challenge rooms and leagues; achievements; widgets; a separate vocabulary course; sarf drill charts (with Stage 2); languages beyond English (§6a order) | Keeps the launch small |

**The AI tutor's guardrails:**
- It is labelled "AI" on every answer, with a "Report this answer" button.
- It answers only from what it's given: the card, the ayah's Corpus tags, and the lesson's sources. When unsure, it says so and suggests asking a teacher.
- It quotes Quranic text only as stored in the content files, never retyped by the model.
- No fatwas: questions about rulings get a polite "ask a scholar".
- A per-user daily cap (free quota versus paid is decision 9 in §10).

### 7b. The habit loop: the core of the app
| Step | What it is in Maani Arabic |
|---|---|
| **Cue** | The prayer-anchored reminder, plus the salah itself: "I just said this; what did it mean?" |
| **Routine** | One lesson or one review round, under 3 minutes, one tap from opening the app |
| **Reward** | Immediate: sound, haptic and a short celebration. Progress: salah-meter words light up, the skill map fills. Variable: the daily gem |
| **Investment** | The word bank grows; the review queue schedules tomorrow ("3 words due tomorrow") |

**Why streaks alone aren't enough:** the founder's own Bayyinah stats show a current streak of 0 days, a longest of 2, and 9 sessions in 3 weeks. Streaks didn't hold even a motivated learner, so the cue and the reward must come from salah itself [H].

**What we measure** (PostHog): day-1 and day-7 returns; opens within 2 hours of a prayer reminder; lesson completion; salah-meter words gained per week.

### 7c. Premium and fun
Built on the v2 design: brand orange plus one blue, Lexend and Scheherazade New, no scrolling, one idea per card.
- **Path screen:** units as a winding path. The next lesson is always one tap from opening the app.
- **Sound effects [F]:** correct, wrong (soft, never harsh), card done, lesson complete, unit complete and streak kept. **Original or licensed sounds**, not copied from Duolingo or any other app.
- **Haptics [F]:**
  - a light tap on selection;
  - a success pattern on a correct answer;
  - a gentle double tap on a wrong one;
  - a celebration pattern at lesson end.
  - Uses Capacitor Haptics, already in Maani.
- **Settings [F]:** sound effects, haptics, teacher voice, autoplay voice and "Let the teacher finish" each switch on and off independently. Reduced motion follows the phone's setting, with an override.
- **Motion:** short spring animations on taps, card changes, and word splits and swaps, as v2 started. Celebrations are brief.
- **Rewards without pressure** (Quran Foundation rule: no shaming, no hasanāt counters):
  - XP and a daily goal the learner picks.
  - Streaks with free "rest days" (freezes).
  - Gentle reminders at a time the learner chooses.
  - **No lives or hearts** [H]: running out of hearts punishes mistakes, and mistakes are how people learn here.
- **"Button before the explanation ends" (R2-9):**
  - By default, Continue works straight away, but glows when the teacher finishes.
  - The **"Let the teacher finish"** setting locks it until the voice ends, for learners like R2-9 who want that.
  - Locking it for everyone would slow fast readers and people with the voice off [H].

## 8. Timeline (starting Mon 14 Dec; Ramadan 2027 starts around 8 Feb, so check the date)
| Weeks | Build | Content (founder writes, AI drafts) |
|---|---|---|
| 1 (14–20 Dec) | Decisions in §10. Repo, CI, content schema and checker. Lesson player ported from v2 to React. Design system. Appwrite database setup script | Module 0 (the new Lesson 1) |
| 2 (21–27 Dec) | Maani login, progress sync, path screen, settings, sounds and haptics | Modules 1–2 |
| 3 (28 Dec–3 Jan) | Offline cache, PostHog, Sentry, end-to-end tests, Android internal build | Module 3 |
| 4 (4–10 Jan) | **Closed beta with pioneers** (Android + web). Measure day-1 and day-7 returns | Module 4 |
| 5–6 (11–24 Jan) | **AI tutor** (server on the B1 plan, guardrails, caps). Review queue, word bank, salah meter, streaks, daily goal, prayer reminders, daily gem. Fixes from the beta | Modules 5–6 |
| 7–8 (25 Jan–7 Feb) | Subscription (shared RevenueCat), takeaways, stats, store listings, iOS TestFlight. **Public launch before Ramadan** | Modules 7–8 |

**Week 1 progress (14 Dec):**
- **Done:**
  - the monorepo (see [README.md](README.md));
  - the lesson format and checks, plus the bundler (reviewer notes stripped, a content version on every lesson, audio named by hash);
  - the v2 player ported to React, with sounds, haptics and the settings switches;
  - unit tests (21);
  - Playwright walks of every lesson at 360×640 and 390×844, all passing with no scrolling;
  - a CI workflow.
  
  The two v2 lessons are copied into `content/en/` as previews, to build the player against.
- **Also done (14 Dec, second pass):** Read / Listen modes; four new exercise types (match, fill the gap, root pattern, build the ayah) with a preview lesson; reading text for the v2 preview lessons; the checks extended to the new types. Walks pass in Read mode, the tallest layout.
- **Next:**
  - ~~draft the new Lesson 1~~ done: `content/en/lesson-01.json`, with two more card types ("tap the missing words", "spot the part"), waiting for the founder's approval;
  - the voice-over workflow (approve → sheet → AI Studio → accept): done;
  - the path screen design;
  - the Appwrite setup script (option A [F]): the "Maani Arabic" database and its tables, with owner-only permissions.

**Content is the bottleneck,** not code. **Launch scope: Stage 1 Modules 0–8, 44 lessons, in English** ([syllabus.md](syllabus.md)). The rest of Stage 1 (51 lessons) follows during Ramadan, through content updates without a store release.

## 9. Running costs
| Item | Monthly |
|---|---|
| Appwrite | $0 extra (option A), or $15 (option B) |
| Azure | $0 extra: the AI tutor runs on the existing B1 plan |
| Vercel, R2, PostHog, Sentry | $0 to a few dollars on current plans and free tiers |
| Teacher voice | **$0**: recorded in Google AI Studio by the founder [F, 2026-12-14]. (Through the API it would have been about $4–6 for Stage 1 in English in 2026, $8–12 from 1 Jan 2027, the same again per language.) |
| Gemini AI tutor | about **0.5–1 cent per question** (Gemini 3.8 Flash at the 2027 price; half that until 31 Dec 2026). Paid with a free trial [F], and the per-user daily cap keeps it predictable: 3 questions a day for a month is about $0.45–0.90 per user. Tracked in `ar_ai_usage` |
| App stores | the existing Google Play account; Apple $99/year if not already paid |

## 10. Decisions needed from the founder
1. ~~**Appwrite:** option A or B?~~ **Decided [F, 2026-12-14]: A**, same project with a new "Maani Arabic" database; one Maani login across apps.
2. **Name and brand:** "Maani Arabic" inside the Maani family?
3. **Lives / hearts:** none (recommended), or include them?
4. **"Let the teacher finish":** default off with a setting (recommended), or locked for everyone?
5. **Free vs paid:** which units are free? Earlier split [F, 2026-12-07]: core lessons free; practice, AI and salah features paid.
6. **Launch scope by Ramadan:** Modules 0–8, 44 lessons (recommended), or fewer modules with more polish?
7. **Sound effects:** commission original sounds, or license a pack?
8. **Syllabus:** review [syllabus.md](syllabus.md), especially the Stage 1 lesson list and the new Lesson 1.
9. ~~**AI tutor: free or paid?**~~ **Decided [F, 2026-12-14]: paid, with a 7-day free trial.** Open: the daily cap for subscribers.
10. **Default prayer for the reminder:** recommended [H] the learner picks during onboarding, suggesting Maghrib or Fajr.
11. **Second reviewer:** a qualified teacher to check the Stage 1–2 order and lesson accuracy (a madrasa or pesantren graduate among the pioneers).

## 11. Risks
- **Content volume.** 95 lessons need writing and checking (44 by launch). Keep the AI-draft, founder-edit process, and add a second reviewer.
- **AI tutor accuracy.** A wrong answer about the Quran costs trust. Guardrails are in §7a; also review a sample of real questions and answers every week during the beta.
- **Shared Appwrite quotas** (option A). Check usage monthly and move to option B if the Arabic app grows large.
- **Not yet proven: retention.** Round 2 shows the format works, but not that people return. The closed beta in week 4 is where that's tested, before investing in polish.
- **Store review.** Account deletion, a privacy policy and subscription wording must be right the first time.

Sources: [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) (checked 2026-12-14: Gemini 3.8 Flash TTS $9 per 1M audio tokens until 31 Dec 2026, then $18; Gemini 3.8 Flash $0.75 / $3.75 per 1M input / output tokens, then $1.50 / $7.50), [Appwrite pricing](https://appwrite.io/pricing), [Appwrite pricing update](https://appwrite.io/blog/post/appwrite-pricing-update), [Azure App Service plans](https://learn.microsoft.com/azure/app-service/overview-hosting-plans), [Azure App Service costs](https://learn.microsoft.com/azure/app-service/overview-manage-costs).
