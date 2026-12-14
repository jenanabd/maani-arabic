# Pyramid Board: Quranic Arabic app (working name), updated 2026-12-07

Sprint: BuildGood, LaunchGood's Ramadan Global Buildathon. **Mon 7 Dec to Sun 13 Dec 2026, 11:59 PM EST.** Track: **Quran** (proposed). Full rules are in [buildathon-rules.md](buildathon-rules.md).

Founder's statements are marked **[F]**. Coach suggestions are marked **[H]**: they are hypotheses to test, not decisions.

## Sprint calendar
| Day | Date | Steps | Output by end of day |
|---|---|---|---|
| 1 | Mon 7 | 1, 2 (start) | Form sent to all pioneers, 3 calls booked, blank project created (git from commit 1) |
| 2 | Tue 8 | 2 (finish), 3 | Ratings tallied by language, sprint language chosen, Bayyinah Arabic teardown, value proposition sentence |
| 3 | Wed 9 | 4, 5 (start) | Core flow + cut list, **scope frozen**, lesson 1 built on Quran Foundation content |
| 4 | Thu 10 | 5 (finish), 6 round 1 | **Live public link**, 5 pioneers testing, findings sorted by layer |
| 5 | Fri 11 | Iterate, 6 round 2 | Fix the lowest broken layer, second round of tests, daily-return hook in place |
| 6 | Sat 12 | Evidence | Day-1 and day-3 return numbers, quotes, demo script, test account with sample data |
| 7 | Sun 13 | Submit | Demo video of 4 minutes or less, short note, tools list, social reach numbers. Submit well before 11:59 PM EST |

## Rules that shape this board [H]
- **"New idea, not an existing product" + "blank project at kickoff".** This app must be its own product, built from scratch this week, not a Maani feature. Talking to the pioneers counts as allowed preparation ("talk to the people you want to help"). If you reuse any Maani content, branding or code, the rules say to declare it, and it may hurt the newness check. → Moat 4 (Maani integration) is now on the **post-buildathon** list.
- **Judging = Useful, Works, Clear, Creative + "deepens connection with the Quran and lasting community benefit".** "No points for polish." So pioneer evidence (Useful) and a working core flow (Works) count more than UX polish. Layer 5 stays minimal.
- **Quran track uses Quran Foundation content and Quran ID.** Use their text and translations instead of building your own. Check which languages and word-level data they provide (this could speed up multilingual support).
- **The event is framed around Ramadan** (Ramadan 2027 starts around mid-February, about 9 weeks away). [H] "Understand taraweeh this Ramadan" could be a strong hook. The form already rates "understand the imam".
- **Best Social Reach** rewards public sharing during the week. Maani's social channels are an asset here.
- **Live link + frozen code at the deadline.** Deploy by Day 4, not Day 7.

## Quran Foundation (QF) constraints (from api-docs.quran.foundation, 2026-12-07)
- **Decision [F] (2026-12-07): public Content APIs only. No Quran ID or user APIs.** This removes the 24-hour scope approval and the separate-console-project concern below. The app needs its own lightweight way to identify returning users, so we can measure day-1 and day-3 returns.
- **Access.** The founder already has QF access through Maani. [H] Create a **separate Developer Console project** for this app. Reason: the Quran ID consent screen shows the app's name, and a "Maani" sign-in would make this look like an existing product. Content read access is instant. **User-data scopes (Quran ID) need manual approval, "reviewed within 24 hours", so request them on Day 1.** Use Maani's credentials only as a fallback during development, and declare it.
- **Pre-live environment = Surahs 1 and 2 only.** That's enough for lessons on Al-Fatiha and early Al-Baqarah. Production has everything.
- **AI rule:** "AI must not rewrite Quranic Arabic or named translations", and generated commentary must be labelled and kept separate from sourced text. → This shapes the "Ask AI" design (layer 4).
- **Display:** Quranic text unaltered, with `translate="no"` on Quranic text containers. Attribution: "Quran data provided by Quran Foundation", plus the translation edition names.
- **Streaks and badges must not shame or pressure users.** No hasanat counters. → This shapes the retention hook (Day 5).
- **Unverified:** whether word-by-word translations exist in Bangla, Urdu, Indonesian and Malay, and whether QF has morphology data (roots, patterns, i'rab). Check this in the Developer Console or API docs before scope freeze on Day 3. It decides how much multilingual grammar content must be written by hand.

## 1. Target customer: Signal (form n=11 + 2 calls, 2026-12-07)
Hypothesis:
- [F] Non-Arab Muslims who read the Quran daily without understanding it. Lessons in their own language (Malay, Bangla, Urdu, Indonesian and more).
- [F] Test pool: the **Maani pioneers**, about 100 people from 24 countries.

**Who answered (11 of ~100, so 11%):**
- **First language:** Malay 3, Urdu 3 (one "Urdu & Hindi"), English 2, Bangla 1, Indonesian 1, Arabic 1.
- **Country:** India 3, Malaysia 2, Bangladesh 2, and 1 each in Singapore, Pakistan, Indonesia and Algeria.
- **English:** 10 of 11 rate their comfort learning in English 4 or 5. Only the Indonesian respondent rates it 2.
- **Recitation:** 7 daily, 3 a few times a week, 1 weekly. In salah they understand "the general meaning" (8), "most of it, word by word" (2), "a few words" (1).
- **Arabic study:** 8 still learning, 2 stopped, 1 never tried. On Bayyinah, 7 have used it and 4 have heard of it.
- **Calls:** both are Dream/Bayyinah students who read the Arabic script fine and are comfortable in English. One is also comfortable in Malay.

**Finding [H]:** the pioneers who answered are mostly **English-comfortable learners already studying, mostly with Bayyinah, who keep stalling**. The "first language not English or Arabic" group (n=8) rates the needs almost exactly like everyone else.

Early adopter (revised) [H]: **Muslims who recite daily and have already started learning Quranic Arabic, often with Bayyinah, but stall because lessons are long and questions wait.** Persona: "a Malay- or Urdu-speaking professional, studying Dream or Bayyinah Arabic in English, who falls behind because a class takes an hour (two with notes), and whose questions sit in a WhatsApp group."

Not yet reachable: learners who are **not** comfortable in English. Only 1 of 11 is in the sample (Indonesian: stopped, rated "own language" 5 of 5). That's too few to judge either way.

⚠ The form's "Could we talk for 10 minutes?" column is empty for all 11 rows. Check whether that question was saved.

Caveats [H]:
- Pioneers chose Maani, which is presumably English-first. So they may be more comfortable in English than your wider target. If so, the multilingual ratings from this group *understate* the need, and that's worth knowing.
- They like you, so expect warm answers. Count what they *do* (reply fast, refer friends, come back on day 3), not what they say.

Gate: 5+ reachable people in one segment. → **Met for the revised early adopter** (8 still learning, 7 Bayyinah users). **Not met for any non-English-comfortable language segment.**

## 2. Underserved needs: Signal (form n=11, 2 calls, 2026-12-07)
Founder position [F]:
- Truly understanding the Quran requires learning Arabic itself: nahw, sarf and balagha. Vocabulary alone doesn't get you there (following Ustadh Nouman Ali Khan's approach).
- Teaching in the learner's own language is a real need, based on the founder's own experience and research.

Ratings from 1 to 5. Sorted by opportunity, all respondents (n=11). The "non-EN" column is the 8 whose first language isn't English or Arabic. Quotes in "double quotes" are verbatim from the form. Call notes are paraphrased from the Gemini summary.

| Need | Importance | Satisfaction | Opportunity (all) | Opportunity (non-EN, n=8) | Key evidence |
|---|---|---|---|---|---|
| **Understand *why* Allah chose this word or form** (balāgha) | 4.18 | **2.00** (lowest) | **6.36** | 6.38 | No free-text quote yet. Rated as the least-met need of all |
| **Learn Arabic properly** (grammar, word patterns) | 3.91 | 2.18 | **5.64** | 6.38 | "I stopped because I had difficulty understanding more complex topics and I struggled to memorize the vocabulary." |
| Understand what I'm saying in my own salah | **4.36** (highest) | 3.18 | 5.55 | 5.75 | "I really want to understand the Quranic language insyaAllah especially when it is recited in solat". Call 2: not understanding bothers them regularly, especially in prayer |
| **Keep going** instead of starting and stopping | 4.27 | 3.27 | 5.27 | 5.00 | "consistency is hard for me"; "I keep stopping and starting again due to daily life circumstances". Call 1: a Dream class is over an hour, two with notes, so it only happens first thing in the morning. Call 2: works full-time and listens to lessons while driving, but loses track and repeats them |
| **Get my questions answered when stuck** | 4.09 | 3.27 | 4.91 | 4.62 | "Missing is for me to ask questions when I have"; "the thing I missed most is one-to-one guidance". Call 1: stuck on a muḍāf, posts in WhatsApp and waits; challenge-room timers leave no time to read explanations |
| Understand the imam in jumu'ah / taraweeh | 3.27 | 2.27 | 4.27 | 5.38 | — |
| Learn from material in my own language, not English | **2.18** (lowest) | 2.82 | **2.18** (last) | 2.25 (last) | Lowest in every segment (Malay 2.0, Urdu 2.0). The Indonesian respondent (English comfort 2) rated it 5. Both callers: English is comfortable |

Opportunity = importance + max(importance − satisfaction, 0)

Current alternatives (evidence, 2026-12-07):
- **Bayyinah Arabic / Dream / Bayyinah TV:** 7 of 11 have used it. People love Ustadh's teaching: "Ustadh is a wonderdul teacher, made it super easy, couldnt have been better tgan that"; "the way ustad teaches, learning Arabic became easy". What's missing for them:
  - asking questions (2 people)
  - one-to-one guidance
  - "a buddy to compete with… or someone to track my progress"
  - "The order at some places should be changed"
  - notes and highlights in the app
  - price: "I wanted to use bayyinah but I didn't have the option to use subscription option"

  Call 1 uses Bayyinah Arabic daily, in challenge rooms of about 15 people that are coordinated on WhatsApp because the app has no messaging.
- **Others:** translation plus Maani (several), tafsir apps, YouTube, the Madinah book course, Rumaysho Academy (Indonesian), offline classes. Hands-on teardown: [bayyinah-teardown.md](bayyinah-teardown.md).

Gate: 1 to 3 needs with high importance and low satisfaction, quotes from 3+ people. → **Met at Signal level**:
1. **The "why this word" moment.** It has the lowest satisfaction of all; it has no quotes yet, so ask about it in tests.
2. **Grammar properly**, in **short lessons you can keep up with.** Consistency has 4+ voices.
3. **Instant answers when stuck.** It has 3+ voices.

Caveat: n=11 is a warm, self-selected 11% of the pioneers.

## 3. Value proposition: Signal (draft v3, plan approved 2026-12-14)
**Sentence (v3, 2026-12-14):** "For Muslims who pray every day but don't understand what they recite, Maani Arabic teaches the Quran's grammar the classical way, in 3-minute lessons that each pay off in your next salah. A teacher's voice guides you, a tutor answers your questions in your language, and a daily 'why this word' moment makes you want to come back. Unlike video courses, you don't sit through background lessons, or wait 80+ lessons, before your first ayah."

**What it rests on:**
- "Understand my own salah" has the highest importance (4.36).
- "Why this word" has the lowest satisfaction (2.00).
- "Keep going" has 4+ voices.
- "Answers when stuck" has opportunity 4.91.
- Round 2 (n=9): the format works, but the start must be gentler.
- Bayyinah's first Fātiḥah lesson is #86 ([syllabus.md](syllabus.md), Academic approach).

**Gate still open:** a target customer repeats it back after hearing it once. Test it in onboarding and the store listing during the beta.

Kano grid v2 and the habit loop: [app-plan.md](app-plan.md) §7. Gamified grammar (streaks, XP, drills) is now a must-have, not an edge: Arabic Explorer has it too ([competitors.md](competitors.md), 2026-12-14).

Sentence (draft v2, 2026-12-07, superseded) [H]:
"For Muslims who recite every day and have started learning Quranic Arabic but keep stalling, [product] teaches real grammar in 5-minute lessons built on the ayahs you pray, shows you *why* Allah chose each word, and answers your question the moment you're stuck, unlike video courses where you watch, and your questions wait in a WhatsApp group." *(Changed 2026-12-08: Bayyinah Arabic's edited Basic Nahw videos are 2 to 20 minutes long, so "hour-long" is true only of the live Dream class recordings.)*

Kano grid v1 [H]:

| Need | Kano | Bayyinah Arabic today | Us |
|---|---|---|---|
| Short lessons, and progress that remembers where you stopped | Must-have | Yes (bite-sized videos, streaks, daily review) | Must match |
| Grammar depth | Performance | Strong (Nahw live; Sarf locked; Balāgha "coming soon") | Classical path, ayah examples from lesson 1 |
| Instant answers when stuck | **Performance: where we win** | Post-quiz explanations only, no way to ask | AI tutor grounded in the lesson + classical iʿrāb, labelled as AI |
| "Why Allah chose this word" | **Delighter** | Not built (Balāgha "coming soon") | One balāgha moment per lesson (Lesson 1: al-ḥamdu, with no verb) |
| Own language | Delighter for a small segment; low for this sample | English only | Available in several languages, but not the headline (see risks) |

**Localised version [F: multilingual from the start, 2026-12-08]** [H]: the same sentence per market, adding "…in Bahasa Melayu / Urdu / বাংলা / Bahasa Indonesia". The needs (short lessons, the "why", instant answers) lead; the language is how we reach each market.

Previous draft (v1): "For [language]-speaking Muslims… in [language]… unlike Bayyinah Arabic, which teaches in English only." **The form doesn't support this as the headline: "own language" is the lowest-rated need.**

**Competitor sweep, 2026-12-07** ([competitors.md](competitors.md)). This partly contradicts the founder's multilingual-moat belief:
- **Kalaam already ships in 80+ languages, including Urdu, Bengali, Indonesian and Malay** (4.8★ / 336). But it's vocabulary-first with light grammar.
- **AI is everywhere:** Qurania, Warsh (an AI tutor in Urdu), Fisabil, Kalaam. It's a must-have or performance feature, not a moat.
- **The gap that survives:** *deep* grammar (nahw → sarf → balāgha), Quran-first, taught natively. We found nothing digital doing this in **Bangla, Indonesian or Malay**. Urdu is contested (the Lisan ul Quran book and app, Warsh).
- → Revised positioning hypothesis: **"Bayyinah-depth grammar, Kalaam-reach languages."**

Moat check [H]:
"Bayyinah Arabic in Urdu, with AI" is a feature gap. A well-funded competitor can close it with a translation budget and one AI integration. These candidate moats are harder to copy, so test them:
1. **Native-language pedagogy, not translation.** Urdu, Malay, Indonesian and Bangla already contain many Arabic-root words (ilm, kitab, sabr, rahmat...). Lessons that start from "you already know this word" turn their language into a head start. An English-first product can't do this. *Possible delighter.*
2. **Language cohorts / community.** Learners progress together in their own language, which supports the "I started and quit" need.
3. **Local pricing.** USD pricing is steep in Dhaka, Karachi or Jakarta (check Bayyinah Arabic's actual price).
4. **Maani integration** (*after the buildathon*: the newness rule means the sprint build must stand alone). Arabic lessons tied to the verses pioneers already reflect on in Maani: you learn the grammar of the ayah you reflected on today.
5. **An AI tutor grounded in your curriculum and in their language.** On its own it's copyable, but it compounds with 1 and 4.

Kano grid (need x alternative): Day 2, once the ratings and the Bayyinah Arabic teardown are done.

## 4. MVP feature set: Defined, to test (2026-12-14)
**Current:** the Kano-sorted feature set, core habit loop and cut list are in [app-plan.md](app-plan.md) §7; the syllabus is in [syllabus.md](syllabus.md).
- **Performance (where we win):** the salah meter, the AI tutor [F, MVP] and the gentle start.
- **Delighters:** the daily "why this word" gem, the prayer-anchored reminder, offline use.
- **Core flow:** open the app, tap Continue, do a 3-minute lesson, see a salah-meter word light up and today's gem, then a reminder before the chosen prayer.
- **Gate to test in the closed beta:** day-1 ≥ 40%, day-7 ≥ 20%, completion ≥ 80%.

The sprint-era notes below are kept for history.

Founder's list [F]:
- Structured curriculum from basic to advanced (nahw, sarf, balagha)
- "Ask AI about the lesson" (founder marked it as an assumption)
- Lessons in the learner's language

[H] For the sprint:
- Only the first 3 to 5 lessons can be built and tested in a week. They need to produce a grammar "aha" fast. For example: one sarf pattern lets you decode several words in Al-Fatiha you've never studied. If lesson 1 is just the alphabet or vocabulary, testers will never reach the part that sets you apart.
- One language only.

**Lesson order: test it, don't decide it [F, 2026-12-07].** The founder doubts that starting from the ayah is sound academically, so we test the alternatives with users:
- **A: concept first.** A systematic order (ism/fiʿl/ḥarf → iʿrāb …). Each lesson **ends on a real ayah within about 5 minutes**, so the learner gets the payoff without the order changing.
- **B: ayah first.** Start from ﴿الْحَمْدُ لِلَّهِ﴾ and draw the concept out of it.
- The same concept, the same length, the same language. About 5 pioneers per version. Measure: did they get the concept (quiz)? Did they reach the "aha"? Would they come back tomorrow? Did they actually come back on day 1?
- Cost control: **build 1 lesson per version** in the main test languages. Decide by the scope freeze on Wednesday.

**Brainstorm parking lot [F, 2026-12-07]: each item needs a need from layer 2 before it gets built**
| Idea | Need it could serve | Coach note [H] |
|---|---|---|
| A habit loop (cue → routine → reward) as a moat | "Keep going: I started and quit" (in the form) | Generic habit features (streaks, freezes, reminders, widgets, daily review) are **already in Bayyinah Arabic**, so they're must-haves, not a moat. A *distinctive cue* could be one: see the next row |
| **Salah-anchored loop**: the cue is the next prayer; the routine is 3 minutes on the Arabic of what you'll recite in it; the reward is understanding it *in the salah itself* | "Understand what I'm saying in my own salah" (in the form) | The strongest candidate here. It builds on a habit people already do 5 times a day, and the reward is intrinsic, which fits the Quran Foundation rule against shaming. **Test it if the salah need scores high** |
| **A reward strong enough that users crave it daily** [F, 2026-12-08] | "Keep going" (opportunity 5.27; 4+ voices) | Quran Foundation rules forbid shaming streaks and hasanat counters, so the craving has to come from the content. Candidate: a **new "why Allah chose this word" moment every day** (variable, intrinsic, the top-rated need), paid off in that day's salah. Measure day-1 and day-3 returns, not stated liking |
| Flexibility (non-linear paths) | Unknown | Bayyinah Arabic has a locked linear path (pass the quiz to unlock; Sarf locked behind 118 lessons). Ask on calls whether that frustrates people |
| Audio mode that remembers where you stopped | "Keep going" (call 2 learns while driving and loses their place) | One caller. "Resume where you stopped" is cheap and serves everyone; full audio lessons are not sprint-sized |
| A memorisation add-on | Hifz is a different job | A crowded market with separate needs. **→ Cut list** |

Core flow: Day 3.
Cut list: Day 3. So far: the memorisation add-on.

## 5. UX: Assumed
Known friction: none yet.

## Learning log
| Date | Test / source | n | Finding | Layer | Change made |
|---|---|---|---|---|---|
| 2026-12-07 | Board v1 | 0 | Every layer assumed; customer too broad | 1 | — |
| 2026-12-07 | Founder input | — | Test pool = ~100 Maani pioneers (24 countries); main competitor = Bayyinah Arabic | 1, 2 | Form rewritten for pioneers; sprint language to be chosen from their answers |
| 2026-12-07 | Form + calls (in progress) | 9 responses, 2 calls | Pending: the founder will share the sheet and call notes | 1, 2 | — |
| 2026-12-07 | Competitor sweep (store pages) | 12 apps | Kalaam is already multilingual (incl. all 4 target languages) but vocabulary-first; AI is common; no deep-grammar app found in Bangla, Indonesian or Malay; Urdu is contested | 3 | Moat narrowed to "deep grammar, natively taught"; language choice should weigh competitive gap, not just pioneer counts |
| 2026-12-07 | Bayyinah Arabic teardown (hands-on, Android) | 1 app | English only, no AI; Nahw only live, Balāgha not built; 4 background lessons before grammar; first ayah lesson #86; strong mushaf review + spaced repetition | 3, 4 | Our lesson 1 starts inside Al-Fātiḥah; balāgha moment as a delighter candidate; retention features beyond one daily hook go on the cut list |
| 2026-12-07 | Discovery form | ~100 sent | Form live and sent to all pioneers | 1, 2 | Tally script ready for Day 2 |
| 2026-12-07 | Buildathon rules | — | Must be a new standalone product; judged on Useful/Works/Clear/Creative + Quran track question; no points for polish | 3, 4, 5 | Maani integration moved to post-buildathon; deploy target moved to Day 4 |
| 2026-12-07 | Pioneer form | 11 | "Why Allah chose this word" has the highest opportunity (6.36; satisfaction 2.0). "Own language" is the lowest (2.18) in every segment. 10 of 11 are comfortable in English; 8 still learning; 7 used Bayyinah | 1, 2, 3 | Early adopter narrowed to stalled learners; value prop v2 leads on short lessons + "why" + instant answers; multilingual demoted from the headline (founder to confirm) |
| 2026-12-07 | 2 pioneer calls (Gemini notes) | 2 | Both Dream/Bayyinah students: hour-long classes break consistency; questions wait on WhatsApp; English is comfortable; one learns by audio while driving and loses their place | 2, 4 | Instant answers and "resume where you stopped" go to Layer 4; audio mode goes in the parking lot |
| 2026-12-07 | Bayyinah policy, "What is not permitted" | — | App lessons from their material are barred even if rewritten; so is selling access in a bundle | 4 | Dream dropped as a source; founder writes own lessons on the classical path |
| 2026-12-08 | Founder review of Lesson 7 | — | Grammar terms ("verbal sentence", "attached/detached") may sound unfamiliar or hard | 5 | Lesson-writing rules added; Lesson 7 rewritten (4 new terms, each with its meaning and repeated, plus a review quiz); Lesson 1 quote translations glossed |
| 2026-12-08 | Dream unit list (founder screenshots) | 16 units | 600 lessons, about 685 h, about 68 min each; first whole-surah unit after about 410 h; Unit 5 (Intermediate Nahw) alone is 156 lessons and about 173 h | 1, 2, 3 | Supports the value proposition (short lessons, the ayah from day 1). New test question: "Which Dream unit did you stop at?" Details in competitors.md |
| 2026-12-08 | Bayyinah Arabic Basic Nahw video list (pasted by the founder) | about 89 videos | Videos are 2 to 20 minutes, so the "68-minute lessons" figure applies only to the live Dream recordings. 12 videos on the ism come before any sentence; the first Quran video ("Surah Fatiha - Implementation") is about #27. Topic titles use the Arabic term. Founder: the Lesson 7 heading felt unfamiliar; "if we can't make the course comprehensive and cohesive enough we are doomed" | 3, 4 | Value proposition no longer says "hour-long". [curriculum-map.md](curriculum-map.md) v1 drafted (Unit 1 = Al-Fātiḥah, 15 lessons). Lesson titles are now topic-first. Lesson 7 became Lesson 10 |
| 2026-12-08 | Founder tried the drafts | 1 | "I see what we are doing and I think it's amazing... the aha moments". Decided to test with pioneers now [F] | 6 | Pilot page built (pilot/): a start screen offering Lesson 1 (new to grammar; A or B at random) and Lesson 10 (studied some grammar) [F], no reviewer notes, phone and PC layouts, ends by asking for feedback in the pioneers' WhatsApp group [F] (no form). Risk accepted: group answers influence each other, quieter people may not post, and there is no automatic score or time data. To ask in the group: what stayed with you most (the aha, unprompted), what was confusing, would you do the next lesson tomorrow, clearer than how you learned before? Plus 2 to 3 watched calls |
| 2026-12-08 | Pilot sent to pioneers | ~100 | Gap found after sending: nothing recorded which A/B version each person saw (the form had done that). Feedback posted before the fix can't be tied to a version unless the person reopens the link | 6 | Finish screen now says "mention that you saw version A/B" (same link; the version is stored on each device, so people who already finished see theirs too). Follow-up message asks pioneers to include A or B |
| 2026-12-08 | Pilot feedback T1 (WhatsApp) | 1 | Lesson 10: "The explanations" helped; "too cluttered"; return "Maybe"; "Ustadh's app is clear, uncluttered, fun... This felt not fun. I didn't care for the Arabic source." | 5, 4, 3 | None yet (n=1). Logged in pilot/feedback-log.md. Follow-up to ask: which screen, what makes the other app fun. Watch whether others also call it cluttered or don't value the classical quotes |
| 2026-12-08 | T1 follow-up, with screenshots | 1 | Our screen "feels clunky"; Bayyinah's video lessons "feel airy": light, avatar coming in and out (fun), seamless transitions, a few highlight colours, "boxing and structure... instead of just text on a screen" | 5 | Proposed screen principles for the app (one idea per screen, boxed and labelled words, step-by-step reveal, light default, sources behind a tap). Founder to decide on a second highlight colour and a guide character |
| 2026-12-08 | Pilot feedback T2, T3 (WhatsApp) | 2 | Lesson 1: nothing confusing (2 of 2); "signs of ism" helped; return "maybe" / "can try In sha Allah"; "same" / "more simplified than what I have learned before". Versions not given | 3, 6 | Logged. After 3 responses: clarity good, no one excited, 0 clear yes to coming back. Ask T2 and T3 for their version and their "aha" moment |
| 2026-12-08 | Founder's take + another pioneer | 1 + founder | Pioneer: "Maani's lesson is a lot of reading" (exact quote to be logged). Founder: Bayyinah's videos show less text because of the voice-over, but videos move fast and you have to scrub back and forth, which is annoying | 5, 4 | **Decision [F]: a voice-over for each screen (Gemini text-to-speech), so the learner controls the pace.** Ayahs may be read plainly by the AI voice while explaining, as a teacher would (not recited with tajwīd) [F]. Guardrails [H]: check the vowels of every ayah reading by ear and use a reciter's clip where it's wrong; label it an AI voice. **Further decisions [F]:** the voice reads the screen's text aloud and the text stays on screen (like Coursera); audio is pre-generated and reviewed; it plays only when the learner taps play. Still to do [H]: shorten the text on each screen (one idea, boxes and labels), since reading aloud doesn't shorten it |
| 2026-12-08 | Pilot feedback T4, T5 (round 1 complete, n=5) | 2 | Lesson 10 confusing for 3 of 3 (muttaṣil/munfaṣil named twice; "lots of repitition... overwhelming"; one "wouldn't be very keen to study further"). Lesson 1 clear for 4 of 4. "The fun and helpful part was questions in the middle... There should be more drills." | 3, 4, 5 | Proposed [H]: at most 2 new terms per lesson; repeat terms through questions, not restated text; a question every 2–3 screens; drills as a core feature; take Lesson 10 off the pilot page. Awaiting founder |
| 2026-12-08 | Pilot feedback T6 | 1 | Lesson 10 feels like "an 18-slide lecture deck... textually too dense": too much text and too many cards per screen; key takeaways "visually invisible"; "Tapping Continue 18 times... feels like flipping pages in a textbook... learners go into passive reading mode and forget the rule" | 5, 4 | Confirms the pattern (4+ testers on text density, 2 on interaction, 2 on highlighting). Proposed lesson-screen rules for the app [H], awaiting founder |
| 2026-12-09 | Pilot feedback T7 | 1 | Lesson 1: "Too much writing... people want more videos, more visuals... Felt clunky... didn't even want to try lesson 10." Wants it "lighter, more straight forward (writing and definitions)", more visuals, "more gamefying" for a younger audience. Echoes an earlier tester | 5, 4 | Format problem now covers Lesson 1 too (n=7). Still awaiting founder's decision on the 6 lesson-screen rules (scope freeze today) |
| 2026-12-09 | Founder accepted the 15 lesson screen rules + orange and one blue [F] | — | — | 4, 5 | Lesson 1 v2 built (lessons/en/lesson-01-v2.json, v2/): 9 cards in 3 stages; tap-to-discover, split animation, quizzes, compare, sort drill, 3-question challenge, celebration with score; ism orange, ḥarf blue; no scrolling at 390×690. Fiʿl moved out of Lesson 1 to meet the 2-term rule (teased at the end). Audio not yet included. Private artifact for founder review |
| 2026-12-09 | Founder reviewed v2 (ayah-first) | — | "I don't like the ayah first approach... I would the other approach" | 4 | **Decision [F]: concept first, then the ayah** (version A's order) for v2 and the app. Lesson 1 v2 rebuilt: Learn it (tap the two word cards, add al-, put fī in front) → Find it in the ayah (find both al- words, split lillāhi, why not "I praise") → Quick practice (sort, challenge). 10 cards. The A/B test's question is now decided by the founder; pilot A/B data was never reported, so none to weigh |
| 2026-12-09 | Founder on v2 | — | "We have to include audio in a way that feels like a teacher is teaching in each screen"; founder (a Bayyinah student) "did not find the first draft that much clunky"; voice must be AI (Gemini), not the founder's own | 5, 4 | Fixed the Ism card ("Here: a book") and the prayer tip (now tied to the al-ḥamdu meaning). **Voice style (b) [from the founder's words]: the AI voice teaches around each card, not reading the text word for word.** Teacher scripts written per card (lesson-01-v2.json "voice"); v2/voice.mjs generates them once through the Maani backend's own Gemini 3.8 Flash TTS code (the backend notes this model reads style instructions aloud, so only the words are sent); voiced in Charon, the app's lesson voice, 3.5 min, about $0.08 including a 6-voice audition. Listen button ("AI voice") in the page. Founder to review the audio |
| 2026-12-09 | Founder tried v2 with voice in the claude.ai panel | — | "this is super cluttered, did you not get the feedbacks??"; the Listen button "looks like a 5 years old child drew it... make the audios automatically run and a mute option will be there on the top right" | 5 | Cut the on-screen text on every card (the voice now explains, the screen keeps only labels and takeaways); sources moved to a "Sources" panel; all 10 cards checked with no scrolling at 400×600 (the panel size, not 690). **Decision [F]: the voice plays automatically on each card, with a mute toggle (labelled "AI voice") at the top right; this replaces tap-to-play.** Browsers block sound until the first tap, so card 1 starts on the learner's first tap |
| 2026-12-09 | v2 Lesson 2 built for pioneer round 2 | — | Founder asked for Lesson 2 before re-sharing v2. Lesson 2 = **fiʿl, the action word** (keeps Lesson 1's 'action word is next' promise): signs from al-Ājurrūmiyya (sa-) and Qaṭr al-Nadā (a time), find naʿbudu and nastaʿīnu in 1:5, na- = 'we', and Ibn Kathīr on 'we, not I'. One new term. Same link as Lesson 1, with a lesson picker; Lesson 1's finish screen leads to Lesson 2. Voice: 10 cards, about $0.04. Also: translator name moved to Sources; 1:2's closing dash dropped [F] | 4, 5 | [H] fiʿl shown in plain ink (not a third colour) to keep 'orange + one blue' [F]. CHECK: curriculum map still lists iʿrāb as Lesson 2; it becomes Lesson 3 |
| 2026-12-13 | Pilot round 2: v2 Lessons 1–2 (WhatsApp group) | 9 | **The format is fixed:** 8 of 9 positive ("night and day", "no too much reading and lots of quizzes", "helped my mind focus"), and no one called it cluttered. **New gap: who it's for.** 2 testers say it suits people who already know some Arabic, not complete beginners. 1 asks to hold Continue until the voice ends. Return intent still unmeasured. Log: pilot/feedback-log.md | 5 ✓; **1, 2, 4** | **Decisions [F]:** target **complete beginners** (who can read the script) and build up gradually, Duolingo style; the Bayyinah app only reaches the three kinds of words at lesson 5. Plan the full app on Maani's stack, production-ready, with premium and fun UI, sound effects and haptics, each switchable in settings. → [course-outline.md](course-outline.md) and [app-plan.md](app-plan.md) (drafts for the founder) |
| 2026-12-13 | Founder: launch languages | — | **English, Bangla, Indonesian, Malay, Urdu and Farsi** [F] (adds English and Farsi to the earlier four) | 1, 4 | Urdu and Farsi need a mirrored right-to-left interface and their own fonts, built in from day 1. Lessons are translated from English and checked by a native speaker. [H] Beta in English first. See app-plan.md §6a |
| 2026-12-14 | Syllabus, value proposition and MVP (plan approved) | — | **Decisions [F]:** AI tutor in the MVP; classical big-scale order (nahw → sarf → intermediate → balāgha → reading), since no curriculum found finishes nahw first; Lesson 1 must not look like a vocabulary app ("many apps just teach vocab like this tapping"). Founder's own Bayyinah stats: streak 0, longest 2, 9 sessions, so streaks alone don't hold learners. Coverage check against Dream and the Bayyinah app's 118 lessons found 8 topics Al-Fātiḥah needs that we'd missed | 3, 4 | [syllabus.md](syllabus.md): 6 stages, Stage 1 = 95 lessons in 20 modules (was 81 in 17), new Lesson 1. Value proposition v3 (layer 3). Kano grid and habit loop in app-plan.md §7; server at launch for the AI tutor; launch = Modules 0–8, 44 lessons, English. Competitors: Arabic Explorer, Iqra Quranic Grammar, Hady added |
| 2026-12-14 | Founder decisions after the plan | — | **[F]:** Appwrite option A (one Maani login); the AI tutor is paid, with a free trial; two ways to take a lesson, **Read or Listen** ("there are people who really enjoy reading instead of listening"); exercises must be "very interactive and creative… custom to each lesson", not all the same multiple choice (e.g. visual pattern matching for sarf, fill in the blanks). Asked the Gemini cost of building Stage 1 | 4, 5 | Built: Read / Listen modes (one `teach` text per card serves both; in Read mode it folds once answered, so nothing scrolls), and 4 new exercise types (match, fill the gap, root pattern, build the ayah) with a preview lesson. Exercise catalogue and the "not only multiple choice" rule in syllabus.md. Costs in app-plan.md §9: Gemini TTS price doubles on 1 Jan 2027 |
| 2026-12-14 | Founder: trial, approval and voice | — | **[F]:** the AI tutor's free trial is 7 days. The founder approves each lesson's content before any voice-over. The voice is recorded by the founder for free in Google AI Studio from a copy-paste script, instead of through the paid API | 4 | Built the workflow: approve → script sheet → AI Studio → accept (WAV converted to MP3 and locked to its script; a changed card is flagged for re-recording). Lesson 1 drafted per syllabus.md (6 cards, no terms, 1 meanings card, why/how check) with two new card types: tap the missing words (**is**, **of**), spot the ending. Waiting for the founder's approval |
| 2026-12-14 | Submission build (founder: "build the full app end to end", deadline 10:59 AM BST) | — | **[F]:** submit the first 11 lessons, the AI tutor in, commit and push. Built: Lessons 2–11 (Modules 1–2, AI drafts awaiting approval), a path screen with the **salah meter** (Al-Fātiḥah's 29 words light up as lessons explain them) and a gentle day streak, and the **AI tutor** on every card (Claude through the artifact host; hidden where the host can't provide it). Live at claude.ai artifact 3c6a22b7…; code on github.com/jenanabd/maani-arabic; [submission.md](submission.md) and [demo-video-script.md](demo-video-script.md) | 4, 5 | [H] Retention is still unmeasured: the app has no analytics backend yet. Next: day-1 and day-7 returns, once sync and analytics exist |
| 2026-12-14 | Submission build, part 2 (founder: Vercel; "copy the key and switch the tutor on"; "use Quran ID too… the flashcard"; Quran track rules screenshot) | — | **[F]:** host on Vercel, tutor on for everyone, Quran ID and the Kano must-haves in. Built: live at https://maani-arabic.vercel.app (static app plus two server functions: the tutor on Gemini 3.8 Flash with the key server-side, 20 an hour per visitor and 300 a day; Quran ID's code exchange). **Quran track requirement met and proved:** `npm run content:quran` checks every ayah the app shows against Quran Foundation's MCP server (19 of 19 match; content/quran-check.json). **Daily review flashcards, word bank and key takeaways** (on device, Leitner spacing; a review counts for the streak). **Sign in with Quran ID** (code + PKCE), waiting on the founder's client id from the QF console. Vercel's GitHub builds disconnected, so pushes can't change the live app after the deadline | 3, 4 | [H] Cut for now: progress sync (Appwrite, or QF User APIs, whose scopes take up to 24 hours to review), stats beyond a simple count, prayer-anchored reminders, offline |

## Lesson-writing rules (2026-12-08) [F]
The founder's rule: **lessons must be super easy to grasp.** Explain every unfamiliar term simply the first time it appears, then repeat it several times so it becomes familiar.

How we apply it:
- **New-term budget: at most 2 new terms per lesson** [F, 2026-12-09; was "a few", and Lesson 10's 4 overwhelmed pilot testers]. Each new term is announced at the start.
- **Term and meaning together, every time**, e.g. "fāʿil, the doer" and "mafʿūl bihi, the done-to". The meaning is never dropped within the lesson that introduces the term. Later lessons can drop it once a review shows it has stuck.
- **Repeat it through questions, not restated text** [F, 2026-12-09]. Say the term with its meaning in the explanation, then practise it in the questions, word labels and the end-of-lesson mini-challenge. Pilot testers found repeated explanations "overwhelming". In the app, terms return in spaced-review drills.
- **Explain, don't name.** Extra technical names (mustatir, maḥall naṣb, iltifāt, jumla fiʿliyya) are explained in plain words but kept out of learner text. Only reviewer notes name them.
- **Arabic term plus the easiest plain meaning.** Choose whichever wording learners grasp fastest, wherever it comes from. Common grammar words like "doer", "done-to", "attached" and "independent pronoun" are used by teachers everywhere, and no one owns them [F, 2026-12-08]. Avoid heavy jargon ("verbal sentence", "detached"). Translators render the plain meaning in each language.
- **Wording [F, 2026-12-08]:** use the common terms (the same ones Dream uses): muttaṣil = "attached", munfaṣil = "independent", and a doer you can't see is "inside the verb". The founder found "glued on", "stands alone" and "tucked inside" harder.
- **What we don't take from Dream:** its explanations, examples, exercises and lesson order (see Content sources). Shared everyday terms are fine.
- **Quotes from classical sources** get the plain meaning in [brackets] inside the translation.
- **Patterns, not memorising [F, 2026-12-09].** Example words (kitāb, kataba, yaktubu…) are there to show a pattern. When a lesson brings in several new example words, say plainly, on screen and in the voice, that the learner doesn't need to memorise them, only notice the pattern.

## Lesson screen rules for the app (2026-12-09) [F]
Accepted by the founder on 2026-12-09 (scope freeze day).
From pilot round 1 (n=7, see pilot/feedback-log.md), merging Claude's proposal with Tester 6's written fixes. Content is clear; the format is too dense and too passive.

**Shape of a lesson**
1. **8–10 cards per lesson** (not 15–18), about 5 minutes.
2. **Three stages, shown in the progress bar: 1. Learn it (the idea, with simple examples) → 2. Find it in the ayah (including the "why this word" moment) → 3. Quick practice.** Concept first, then the ayah [F, 2026-12-09: the founder prefers this to ayah-first].
3. **End with a quick win:** a 2–3 question mini-challenge, then a small celebration screen. This feeds the daily reward system [F].
4. **At most 2 new terms per lesson**, repeated through questions, not restated text.

**Each card**
5. **No scrolling.** Everything fits above the bottom buttons on a phone.
6. **2–3 short lines, about 25–35 words.** Split longer explanations into two cards.
7. **Boxes and labels, not paragraphs:** the ayah, with the key words boxed and labelled. **Each ayah word shows its meaning underneath** [F, 2026-12-09], not a separate translation line, so the learner can find the word by its meaning. The full translation goes in Sources.
8. **One "Key takeaway" box** where a rule is learned. It's the only thing that stands out on the card.
9. **Titles that say why it matters** ("Why does You come first?"), not dry descriptions.
10. **Prerequisite notes become a small "Need a refresher?" pill**, not a big grey box.
11. **Sources behind a tap** ("Where does this come from? ›").

**Interaction**
12. **Something to do at least every 2–3 cards:** tap the doer, pick the ending, sort the words.
13. **Tap to discover:** sometimes the learner taps the word first, and the explanation unlocks.
14. **Small animations for word order:** tap to watch the words swap (e.g. naʿbuduka → iyyāka naʿbudu).
15. **Audio:** a speaker icon on every Arabic phrase, and tap-to-play read-aloud of each card [F]. Pre-generated and reviewed [F].

**Colour [F, 2026-12-09]:** brand orange plus **one second colour** (blue), used to mark grammar roles. Orange stays the brand and button colour.

**Still open**
- **The Lesson 1 A/B test:** the three-stage shape starts from the ayah, which is version B's order. If adopted, the A/B result matters less.

## Content sources (updated 2026-12-07)
**Direction (2026-12-07):** lessons are **written by the founder in their own words**. The founder has completed Bayyinah's Dream programme through advanced nahw and sarf [F]. **The Dream Textbook is not used as a source.** That means no copying its explanations, examples, exercises or sequence. The reason is Bayyinah's policy (17 Nov 2026): it bars "app lessons… whether or not you have edited… or rewritten it" and selling access "in a bundle". Writing "your own lesson plans… in your own words" is allowed. Everything stays ours to translate, put behind the paywall, feed to the AI and bundle. The permission email is now optional: [bayyinah-permission-email.md](bayyinah-permission-email.md).

| Role | Source | Notes |
|---|---|---|
| Lesson text | **Founder-written**, in their own words and with their own examples. AI may draft only from the public-domain sources below, and the founder edits | A second qualified reviewer when possible (a pioneer with madrasa or pesantren training) |
| Syllabus structure + rules to cite | The classical public-domain path: Ājurrūmiyya → Qaṭr al-Nadā (nahw), Amtsilah → Shadhā al-ʿUrf (sarf), Durūs al-Balāgha → Jawāhir (balāgha) | Academically rigorous; already familiar in pesantren and Dars-e-Niẓāmī. See [content-sources.md](content-sources.md) §2b |
| Quranic examples + checking | Quranic Arabic Corpus tags; al-ʿUkbarī and Ibn Khālawayh iʿrāb (Shamela) | Every Quranic grammar claim is checked against one of these |
| Order of lessons | **Our own: ayah-first.** Each concept is introduced where it first appears in Al-Fātiḥah, then Juz ʿAmma | This is our difference from Bayyinah Arabic (4 background lessons; first ayah lesson #86) |
| Quran text + translations | Quran Foundation Content API | Required by the track; unaltered text; attribution |
| Word-level i'rab and morphology (grounding for AI answers) | Classical works from the founder's local **Shamela** library, plus an open morphology dataset if available | Use public-domain classics first. Check copyright on modern i'rab works before quoting them |
| Balāgha moments | Classical tafsir with balāgha commentary (from Shamela) | Short, sourced, written by a person, not generated |

## Beyond the sprint (founder's vision, 2026-12-07) [F]
- This app will join **a family of apps sold under one Maani subscription**. Others planned: a prophetic-routine app (in the spirit of the Productive Muslim Company's "barakah culture"), and a **maqāmāt** app (AI teaching the melodic modes of recitation, with real-time feedback).
- The founder's motivation: the buildathon is a forcing function for an app they've wanted to build for a long time.
- [H] Notes:
  - Each app needs its own pyramid. Bundling only adds value once each app is retained on its own (BayyinahOne is the model to compare against).
  - **Monetisation split [F, 2026-12-07]:** core lessons are free. Quizzes and practice, AI and salah are paid. Since the lessons are now founder-written, not Dream-based, Bayyinah's condition doesn't apply. Keeping the core lessons free is still the founder's call.
  - Productive Muslim's "barakah culture" is their brand and content, so the same permission question applies.
  - Nothing from this vision goes into this week's build. The newness rule means the submission must stand alone.

## Risks accepted
- **Several languages in the sprint, not one.** Founder's call: the demo must *show* several major languages, because that's the differentiator. Risk: each language multiplies content review, testers and support. Mitigation: write each lesson once as structured content, have it machine-translated, then **reviewed by one native-speaker pioneer per language**. Test deeply in the languages with the most pioneers, and show the others in the demo.
- **No Quran ID.** Founder's call: content APIs only. Risk: the Quran track's description says "connecting users through Quran ID", so judges may see the app as a weaker fit for the track. Mitigation: use QF content visibly, credit it, and say in the submission why sign-in wasn't needed for the MVP.
- **Full grammar curriculum (nahw/sarf/balagha) over a lighter comprehension tool.** Founder's call, based on conviction and NAK's approach. Risk: long grammar curricula usually lose most learners early, and a week only tests the first lessons. Mitigation: put a grammar "aha" in lessons 1 to 3, and measure the day-3 return.
- **Multilingual as the core moat.** Founder's call, based on experience and research. Risk: a well-funded competitor can add languages. Mitigation: pioneers rate it directly in the form; pair it with moats 1 and 4 above.
  - **Evidence update (2026-12-07): the form went against it.** "Own language" is the lowest-rated need (2.18 of 5) in every segment, including non-English first-language speakers (2.25). The sample is biased, though: 10 of 11 are comfortable in English, so it barely reaches the people this moat is for. **Founder's decision [F, 2026-12-08]: multilingual from the start.** The reasons: the sample is small and English-skewed (only pioneers answered), the product should be ready when the market is, and it can be sold market by market in local languages. → Build the language layer into the content and the app from day 1. [H] Cheap behavioural evidence during the tests: offer every tester a language choice and **record which language they pick and finish in**. Fastest better evidence: put the 7 rating questions to learners who aren't comfortable in English, through the Indonesian respondent's circles and Bangla, Urdu and Malay groups, in their own languages.
