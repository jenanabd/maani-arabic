/**
 * Word bank and daily review [Kano must-have, app-plan.md §7]: what the learner has met, as flashcards, on this device.
 *
 * Each item unlocks with the lesson that teaches it. Words are Al-Fātiḥah's (text from fatiha.ts, meanings from
 * content/ayahs.json `wbw`; a test keeps them in step) and the ḥarfs Lesson 10 matches. Grammar leads: the back of
 * every card says the word's job, not only its meaning [syllabus.md: vocabulary never leads].
 *
 * Review is a simple Leitner schedule: "I knew it" moves a card up a box and pushes it further out
 * (1, 2, 4, 7, 14, 30 days); "Not yet" sends it back to box 0, due again today.
 */
import { localDay } from "./streak";

export type Role = "ism" | "harf";
export type Item = {
  id: string;
  /** The front: Arabic, shown large. */
  ar: string;
  /** Latin spelling under the Arabic, for terms. */
  latin?: string;
  /** The back: meaning (words) or definition (terms). */
  back: string;
  role?: Role;
  /** One line on how it's built or why it matters. */
  note?: string;
  kind: "word" | "term";
  /** The lesson that teaches it. */
  lesson: string;
};

export const ITEMS: Item[] = [
  { id: "w-alhamdu", kind: "word", ar: "ٱلْحَمْدُ", back: "the praise", role: "ism", note: "al- + ḥamd. Not *I praise*: all praise, always.", lesson: "lesson-01" },
  { id: "w-rabbi", kind: "word", ar: "رَبِّ", back: "Lord", role: "ism", lesson: "lesson-02" },
  { id: "w-alalamin", kind: "word", ar: "ٱلْعَـٰلَمِينَ", back: "the worlds", role: "ism", lesson: "lesson-02" },
  { id: "w-allah", kind: "word", ar: "ٱللَّهِ", back: "of Allah", role: "ism", note: "Allah's names are naming words.", lesson: "lesson-03" },
  { id: "w-rahman", kind: "word", ar: "ٱلرَّحْمَـٰنِ", back: "the Entirely Merciful", role: "ism", lesson: "lesson-03" },
  { id: "w-rahim", kind: "word", ar: "ٱلرَّحِيمِ", back: "the Especially Merciful", role: "ism", lesson: "lesson-03" },
  { id: "t-ism", kind: "term", ar: "اِسْم", latin: "ism", back: "A naming word: a person, thing, place or idea.", role: "ism", lesson: "lesson-04" },
  { id: "w-bismi", kind: "word", ar: "بِسْمِ", back: "in the name", note: "bi- (in) + ism (name), written as one word.", lesson: "lesson-04" },
  { id: "t-al", kind: "term", ar: "ٱلْـ", latin: "al- at the start", back: "*the*: the word is a naming word, even one you don't know yet.", role: "ism", lesson: "lesson-05" },
  { id: "w-lillahi", kind: "word", ar: "لِلَّهِ", back: "for Allah", note: "li- (for) + Allāh, written as one word.", lesson: "lesson-08" },
  { id: "t-harf", kind: "term", ar: "حَرْف", latin: "ḥarf", back: "A linking word: it names nothing. It connects the words around it.", role: "harf", lesson: "lesson-09" },
  { id: "h-fi", kind: "word", ar: "فِي", back: "in", role: "harf", lesson: "lesson-10" },
  { id: "h-min", kind: "word", ar: "مِنْ", back: "from", role: "harf", lesson: "lesson-10" },
  { id: "h-li", kind: "word", ar: "لِـ", back: "for", role: "harf", lesson: "lesson-10" },
  { id: "h-wa", kind: "word", ar: "وَ", back: "and", role: "harf", lesson: "lesson-10" },
  { id: "h-bi", kind: "word", ar: "بِـ", back: "with, in", role: "harf", lesson: "lesson-10" },
  { id: "h-ala", kind: "word", ar: "عَلَى", back: "on", role: "harf", lesson: "lesson-10" },
];

/** The word's job, in the words the learner has been taught so far (the Arabic name only once its lesson is done). */
export function roleLabel(role: Role | undefined, done: Set<string>): string | null {
  if (role === "ism") return done.has("lesson-02") ? (done.has("lesson-04") ? "Naming word · ism" : "Naming word") : null;
  if (role === "harf") return done.has("lesson-07") ? (done.has("lesson-09") ? "Linking word · ḥarf" : "Linking word") : null;
  return null;
}

export const unlocked = (done: Set<string>) => ITEMS.filter((i) => done.has(i.lesson));

// ---- schedule ----

const KEY = "maani-ar:review";
const GAPS = [1, 2, 4, 7, 14, 30];
export type Slot = { box: number; due: string };
type Store = Record<string, Slot>;

function load(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Store) : {};
  } catch {
    return {};
  }
}

function persist(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or private mode */
  }
}

const addDays = (n: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return localDay(d);
};

export const slotOf = (id: string): Slot | undefined => load()[id];

/** Items due today or earlier; a new item (never reviewed) is due. Oldest first, new ones last, at most `max`. */
export function dueItems(done: Set<string>, max = 10, today = localDay()): Item[] {
  const s = load();
  const due = (id: string) => s[id]?.due ?? "";
  const items = unlocked(done).filter((i) => !s[i.id] || due(i.id) <= today);
  const seen = items.filter((i) => s[i.id]).sort((a, b) => due(a.id).localeCompare(due(b.id)));
  const fresh = items.filter((i) => !s[i.id]);
  return [...seen, ...fresh].slice(0, max);
}

export function grade(id: string, knew: boolean, now = new Date()) {
  const s = load();
  const box = knew ? Math.min((s[id]?.box ?? 0) + 1, GAPS.length) : 0;
  s[id] = { box, due: knew ? addDays(GAPS[box - 1] ?? 30, now) : localDay(now) };
  persist(s);
}

/** "Today", "Tomorrow", "In 4 days": when a card comes back. */
export function whenDue(id: string, today = localDay()): string {
  const slot = load()[id];
  if (!slot || slot.due <= today) return "Due today";
  const days = Math.round((Date.parse(slot.due) - Date.parse(today)) / 86_400_000);
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}
