/**
 * The salah meter: Al-Fātiḥah's 29 words, each lighting up once a finished lesson lets the learner explain it
 * (what kind of word it is, and why it's there). Progress is measured in the Quran, not in points.
 *
 * Text: Uthmani (Ḥafṣ) via quran.ai, 2026-12-14, shown unaltered, one ayah per line.
 * `lit` maps a word ("ayah#index") to the lesson that explains it. Only lessons that really explain a word count.
 */
export const FATIHA: { ayah: string; words: string[] }[] = [
  { ayah: "1:1", words: ["بِسْمِ", "ٱللَّهِ", "ٱلرَّحْمَـٰنِ", "ٱلرَّحِيمِ"] },
  { ayah: "1:2", words: ["ٱلْحَمْدُ", "لِلَّهِ", "رَبِّ", "ٱلْعَـٰلَمِينَ"] },
  { ayah: "1:3", words: ["ٱلرَّحْمَـٰنِ", "ٱلرَّحِيمِ"] },
  { ayah: "1:4", words: ["مَـٰلِكِ", "يَوْمِ", "ٱلدِّينِ"] },
  { ayah: "1:5", words: ["إِيَّاكَ", "نَعْبُدُ", "وَإِيَّاكَ", "نَسْتَعِينُ"] },
  { ayah: "1:6", words: ["ٱهْدِنَا", "ٱلصِّرَٰطَ", "ٱلْمُسْتَقِيمَ"] },
  { ayah: "1:7", words: ["صِرَٰطَ", "ٱلَّذِينَ", "أَنْعَمْتَ", "عَلَيْهِمْ", "غَيْرِ", "ٱلْمَغْضُوبِ", "عَلَيْهِمْ", "وَلَا", "ٱلضَّآلِّينَ"] },
];

export const TOTAL_WORDS = FATIHA.reduce((n, a) => n + a.words.length, 0);

const LIT: Record<string, string> = {
  "1:2#0": "lesson-01", // al-ḥamdu: the praise, not "I praise"; its -u ending
  "1:2#2": "lesson-02", // rabbi: a naming word
  "1:2#3": "lesson-02", // al-ʿālamīn: a naming word
  "1:1#1": "lesson-03", // Allāh
  "1:1#2": "lesson-03", // ar-Raḥmān
  "1:1#3": "lesson-03", // ar-Raḥīm
  "1:3#0": "lesson-03",
  "1:3#1": "lesson-03",
  "1:1#0": "lesson-04", // bismi: bi- + ism
  "1:2#1": "lesson-08", // lillāhi: li- + Allāh
};

/** Which words are lit, given the ids of completed lessons. */
export function litWords(done: Set<string>): Set<string> {
  return new Set(Object.entries(LIT).filter(([, id]) => done.has(id)).map(([k]) => k));
}
