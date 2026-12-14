# Maani Arabic: BuildGood submission (Quran track)

**Live app:** https://maani-arabic.vercel.app
**Code and history:** https://github.com/jenanabd/maani-arabic
**Demo video:** [add the link]

No sign-in is needed. Open the link on a phone or a laptop. Your progress is saved in your browser (there's no database, so we collect no personal data). Questions you ask the tutor go to Google's Gemini so it can answer; we don't store them.

**Quran track requirement (Quran Foundation's MCP server):** all Quranic text in the app comes from Quran Foundation's MCP server, [quran.ai](https://mcp.quran.ai) ([github.com/quran/quran-mcp](https://github.com/quran/quran-mcp), data from quran.com). `npm run content:quran` fetches again every ayah that the lessons and the salah meter show, with its Sahih International translation, and checks our copy letter for letter. The latest record is `content/quran-check.json`: 19 of 19 checks match, with 0 differences.

## The short note

You say *al-ḥamdu lillāhi rabbi l-ʿālamīn* at least 17 times a day. A word list tells you ḥamd means "praise". It can't tell you why it's al-ḥamd**u** and not al-ḥamd**a**, or why the ayah says "the praise" rather than "I praise". Without that, you lean on a translation in your own salah.

**Maani Arabic teaches the grammar of the Quran the classical way (nahw, then sarf, then balāgha), in 3-minute lessons built on the ayahs you already pray.** Each lesson pays off inside a real ayah, and the "why this word" insight comes from week 1, not after a year of background lessons.

**Who it's for:** Muslims who pray every day but don't understand what they recite, especially learners who started a grammar course and stalled.

**What we learned from them (this week):**
- **Discovery form, 11 people (from about 100 we invited), plus 2 calls.**
  - "Understand what I'm saying in my own salah" was rated the most important need: 4.36 of 5.
  - "Understand why Allah chose this word" was the least satisfied: 2.00 of 5.
  - Staying consistent and getting answers when stuck were the next gaps: "consistency is hard for me"; "Missing is for me to ask questions when I have".
- **Pilot round 1, 7 testers:** the lessons were "too cluttered" and "an 18-slide lecture deck", so we rebuilt the format.
- **Pilot round 2, 9 testers:** 8 of 9 were positive ("night and day", "helped my mind focus"). Two said the start must be gentler for complete beginners, so Lesson 1 now asks for no grammar terms at all.

**What works in the app:**
- 11 lessons: Module 0 (why learn Arabic) and Modules 1–2 (naming words, *ism*, and linking words, *ḥarf*).
- 13 kinds of exercise: tap the ayah, split a word, build the ayah, sort, match, fill the gap, compare, and more.
- Read or Listen: a teacher's voice explains each card, or the full explanation is written on it. Lesson 1 is fully voiced.
- **The salah meter:** Al-Fātiḥah's 29 words light up as lessons teach you to explain them. Progress is measured in your salah, not in points.
- **Daily review with flashcards:** the words and terms each lesson teaches come back as flashcards. Each card shows the word's meaning and its job (naming word or linking word), spaced from 1 to 30 days so they stick. There's also a word bank, and every finished lesson's key takeaways in one place.
- A gentle day streak that never scolds, following Quran Foundation's guidance. A lesson or a review counts for the day.
- **A clear structure:** four tabs. **Today** has your next lesson, today's review and the salah meter. **Learn** has the path. **Review** has the flashcards, word bank and takeaways. **Profile** has Quran ID, progress and settings.
- **Sign in with Quran ID (optional).** It uses the authorization-code flow with PKCE, and the client secret stays on the server. Quran Foundation reviews production sign-in before a new app may use it. Until that review is done, the app uses Quran ID's test environment (pre-live), labelled as such. It then moves to production by itself, with no code change.
- **An AI tutor on every card** ("Ask the AI tutor"). It answers in the learner's own language, is grounded in that card, gives hints before answers, and is told never to write Quranic text that isn't on the card. It runs on Gemini 3.8 Flash through one small server function, so the AI key never reaches the browser. Anyone with the link can use it, with a fair-use limit (20 questions an hour per person).

**How it deepens the connection with the Quran:** every lesson ends inside an ayah from your salah, with a line to carry into your next prayer ("Say *al-ḥamdu lillāh* knowing: all praise, always.").

## Technical execution
- **Two small server functions on Vercel, and no database.** One is the AI tutor, which keeps the Gemini key server-side. It has the tutor's rules, input size limits, 20 questions an hour per visitor and a daily ceiling. The other is the Quran ID code exchange, which keeps the client secret server-side, accepts only exact redirect URIs and checks the token's audience and nonce.
- **Quran text is checked, not trusted:** `npm run content:quran` compares every ayah the app shows with Quran Foundation's MCP server, letter for letter. The lesson schema and content checks run before every build (`npm run build`).
- **About 100 automated tests.** There are 39 unit tests: the lesson engine, spaced review, the word bank against the Quran text, and the Quran ID function. There are 45 browser reviews: three test learners walk every lesson on phone and laptop, plus the tabs, flashcards, tutor and a stubbed Quran ID round trip. There are also 22 lesson walks on two phone sizes. The same walk runs against the live site after each deploy.
- **Privacy by design:** progress stays on the device. The privacy and terms pages are at /privacy.html and /terms.html.

## Tools, services and datasets
- **Claude Code (Claude Opus 5.5):** wrote the code, the tests and the first drafts of the lessons, which the founder edits and approves.
- **Google AI Studio (Gemini speech, voice "Charon"):** the teacher's voice, recorded by the founder from approved scripts.
- **Quran Foundation's MCP server (quran.ai):** Quran text (Uthmani, Ḥafṣ), the Sahih International translation and word-by-word grammar. The text and translation come from quran.com; the grammar data is from the Quranic Arabic Corpus. Checked by `npm run content:quran` (see above).
- **Gemini API (Gemini 3.8 Flash):** the AI tutor's answers.
- **Classical public-domain sources, via al-Maktaba al-Shamela:** Ibn Ājurrūm's al-Ājurrūmiyya and al-ʿUkbarī's at-Tibyān fī Iʿrāb al-Qurʾān.
- **Building and testing:** React, TypeScript, Vite, Tailwind, zod, Vitest and Playwright. Playwright walks every lesson on phone sizes as three test learners.
- **Hosting:** Vercel: the static app, plus one small server function for the tutor that keeps the AI key off the device.
- **Research:** Google Forms and Apps Script for the discovery form, and WhatsApp for the pilot groups.

## What existed before the event (declared, as the rules ask)
- **The name and look.** "Maani" and its orange colour come from my existing reflection app, Maani (maani.tech). Maani Arabic is a separate, new app with its own code. No Maani code is used.
- **The people.** The Maani pioneers, a community of about 100 users, are who we interviewed and tested with ("talk to the people you want to help").
- **A Gemini API key.** It belongs to my Maani account. This week it ran early voice tests on Day 3, and now it runs the tutor.
- **Commit history.** Everything else was built from 7 December onward. The work was committed in a few large commits at the end. The day-by-day record is the dated learning log in `pyramid-board.md`, together with the round 1 and round 2 pilot pages in `pilot/` and `v2/`.

## Honest limits
- Lessons 2–11 are new this week. Lesson 1 has the teacher's voice; for the other lessons, Listen mode shows the text.
- Progress stays on your device. Signing in with Quran ID doesn't sync progress yet.
- English only for now. Bangla, Indonesian, Malay, Urdu and Farsi come next.

## What's next
- Lessons in Bangla, Indonesian, Malay, Urdu and Farsi, and the rest of Stage 1 (action words, endings, one-two-many).
- Progress that follows you across devices, through Quran Foundation's User APIs once their scopes are approved.
- **Halaqa rooms:** teachers open a room for their class or halaqa, assign lessons, and the AI tutor helps students between sessions, through Quran Foundation's rooms. We'll talk to teachers first, as we did with learners.
