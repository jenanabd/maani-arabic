/**
 * The whole course, for the Learn tab's map: generated from syllabus.md (v1, 2026-12-14). Do not edit by hand:
 * Stage 1's modules with their lesson counts and ayahs, and the topic outlines of Stages 2–6.
 */
export type StageInfo = { n: number; title: string; subject: string; books: string; topics: string[] };
export type ModuleInfo = { n: number; title: string; ayahs: string; lessons: number };

export const STAGES: StageInfo[] = [
  {
    "n": 1,
    "title": "Your salah: Al-Fātiḥah",
    "subject": "Beginner Nahw I",
    "books": "Ājurrūmiyya: kinds of word, iʿrāb, iḍāfa, ṣifa, mubtadaʾ and khabar, pronouns, the three verb types",
    "topics": []
  },
  {
    "n": 2,
    "title": "The short surahs you pray",
    "subject": "Beginner Nahw II + Beginner Sarf",
    "books": "The rest of the Ājurrūmiyya; Amthila-style conjugation; verb forms I–X",
    "topics": [
      "Pointing words: hādhā, dhālika",
      "inna and its sisters",
      "kāna and its sisters; “he has / there is” sentences; khabar coming first",
      "Negation in full: lam, lan, lā, mā, laysa",
      "Forbidding",
      "Question words",
      "Words that take only two endings (diptotes); special first words in iḍāfa; iḍāfa chains",
      "The passive, introduced",
      "lā that negates a whole category (lā ilāha illā llāh), introduced",
      "Root and pattern; the three-letter root",
      "Full conjugation tables for past and present",
      "Verb forms II–X, with their meanings",
      "The doer and done-to nouns",
      "Broken plurals, introduced"
    ]
  },
  {
    "n": 3,
    "title": "Āyat al-Kursī and the end of al-Baqarah",
    "subject": "Intermediate Nahw",
    "books": "Qaṭr al-Nadā",
    "topics": [
      "Relative pronouns in full",
      "Conditional sentences",
      "ḥāl",
      "Numbers in the Quran",
      "an and anna",
      "Exception with illā",
      "Calling out: rabbanā",
      "Exclamation; verbs of beginning"
    ]
  },
  {
    "n": 4,
    "title": "Al-Mulk and longer passages",
    "subject": "Intermediate Sarf",
    "books": "Shadhā al-ʿUrf: weak verbs, derived nouns",
    "topics": [
      "Weak roots: with hamza, with a weak first, middle or last letter, doubled letters, two weak letters",
      "Four-letter verbs",
      "Derived nouns: places, times, tools, comparatives, intensive forms",
      "Plural patterns in full"
    ]
  },
  {
    "n": 5,
    "title": "Why Allah chose this word",
    "subject": "Balāgha",
    "books": "Durūs al-Balāgha, then al-Jawāhir",
    "topics": [
      "Maʿānī: word order, restriction (qaṣr), emphasis, leaving words out",
      "Bayān: simile, metaphor, metonymy",
      "Badīʿ: sound and meaning patterns"
    ]
  },
  {
    "n": 6,
    "title": "Read on your own",
    "subject": "Classical reading",
    "books": "Unvowelled tafsīr and iʿrāb texts (al-ʿUkbarī, Ibn Kathīr)",
    "topics": [
      "Reading unvowelled text",
      "Advanced topics: verbs that need a ḥarf, the kinds of mā, fāʾ of cause, ishtighāl",
      "Reading al-ʿUkbarī's iʿrāb and Ibn Kathīr's tafsīr with support"
    ]
  }
];

export const STAGE1_MODULES: ModuleInfo[] = [
  {
    "n": 0,
    "title": "Start here",
    "ayahs": "1:2",
    "lessons": 1
  },
  {
    "n": 1,
    "title": "Naming words",
    "ayahs": "1:2, 1:3",
    "lessons": 5
  },
  {
    "n": 2,
    "title": "Linking words",
    "ayahs": "1:1, 1:2, 1:5",
    "lessons": 5
  },
  {
    "n": 3,
    "title": "Action words",
    "ayahs": "1:5",
    "lessons": 7
  },
  {
    "n": 4,
    "title": "Endings that change",
    "ayahs": "1:2, 1:4",
    "lessons": 9
  },
  {
    "n": 5,
    "title": "One, two, many",
    "ayahs": "1:2, 1:7",
    "lessons": 5
  },
  {
    "n": 6,
    "title": "“The” and “a”",
    "ayahs": "1:2, 1:7",
    "lessons": 5
  },
  {
    "n": 7,
    "title": "He and she",
    "ayahs": "1:6, 1:7",
    "lessons": 3
  },
  {
    "n": 8,
    "title": "Linking words in depth",
    "ayahs": "1:1, 1:7",
    "lessons": 4
  },
  {
    "n": 9,
    "title": "“Lord of the worlds”",
    "ayahs": "1:2, 1:4",
    "lessons": 5
  },
  {
    "n": 10,
    "title": "Describing words",
    "ayahs": "1:1, 1:3, 1:6",
    "lessons": 5
  },
  {
    "n": 11,
    "title": "Sentences with no verb",
    "ayahs": "1:2",
    "lessons": 6
  },
  {
    "n": 12,
    "title": "Pronouns",
    "ayahs": "1:5, 1:7",
    "lessons": 5
  },
  {
    "n": 13,
    "title": "Verbs happening now",
    "ayahs": "1:5",
    "lessons": 4
  },
  {
    "n": 14,
    "title": "Who does it, and to whom",
    "ayahs": "1:5",
    "lessons": 5
  },
  {
    "n": 15,
    "title": "“Guide us”",
    "ayahs": "1:6",
    "lessons": 4
  },
  {
    "n": 16,
    "title": "The past: “You have blessed”",
    "ayahs": "1:7",
    "lessons": 4
  },
  {
    "n": 17,
    "title": "“Those who” and “not”",
    "ayahs": "1:7",
    "lessons": 4
  },
  {
    "n": 18,
    "title": "Joining and repeating",
    "ayahs": "1:6, 1:7",
    "lessons": 5
  },
  {
    "n": 19,
    "title": "Al-Fātiḥah, all of it",
    "ayahs": "1:1–7",
    "lessons": 4
  }
];
