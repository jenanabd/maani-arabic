/**
 * The AI tutor [F, MVP]: "Ask about this card". Answers come from Claude through the page host's `sample`
 * capability (claude.ai artifacts), so there is no server and no API key in the app. Where the host can't
 * provide it (dev, tests, other hosts, viewers who aren't signed in), `useTutor()` stays null and the button is hidden.
 *
 * Rules (Quran Foundation AI rule and our own): grounded in the card and lesson; labelled as AI; never writes
 * Quranic Arabic that isn't already in the card; hints, not answers, before the learner has tried.
 */
import type { BundledLesson, Card } from "@maani-arabic/content";
import { useEffect, useState } from "react";

export type Msg = { role: "user" | "assistant"; content: string };
type SampleOpts = { onText?: (x: { text: string }) => void; signal?: AbortSignal; modelTier?: "quick" | "default" | "complex"; cache?: boolean };
export type Sample = (input: string | Msg[], opts?: SampleOpts) => Promise<{ text: string; truncated?: boolean }>;

let pending: Promise<Sample | null> | null = null;

function load(): Promise<Sample | null> {
  if (!pending) {
    const host = (globalThis as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
    pending = host?.use
      ? host.use("sample").then(
          (s) => (typeof s === "function" ? (s as Sample) : null),
          () => null,
        )
      : Promise.resolve(null);
  }
  return pending;
}

export function useTutor(): Sample | null {
  const [s, setS] = useState<Sample | null>(null);
  useEffect(() => {
    let live = true;
    void load().then((x) => live && setS(() => x));
    return () => {
      live = false;
    };
  }, []);
  return s;
}

const RULES = `You are the tutor inside Maani Arabic, an app that teaches the grammar of the Quran (nahw, sarf, balagha) to non-Arab Muslims in 3-minute lessons built on the ayahs they pray. A learner is looking at one card of a lesson and has a question.

How to answer:
- Reply in the language the learner writes in.
- At most 120 words. Warm, plain, encouraging. Short paragraphs, plain text: no markdown, no headings, no lists of more than 3 items.
- Ground every answer in the CARD and LESSON data below. Use only the grammar terms the lesson has taught; if you need another, explain it in plain words.
- Quranic text: you may repeat Arabic words exactly as they appear in the card data. Never write any other Quranic Arabic, never invent or paraphrase an ayah, and never give a translation as if it were the Quran's own words.
- If the card is not answered yet and it asks a question, give a hint that helps the learner find the answer; don't give the answer itself.
- If the question needs a scholar (fiqh rulings, aqidah disputes, tafsir beyond the card's sources), or you are not sure, say so briefly and suggest asking a qualified teacher.
- Off-topic questions: answer in one line and steer back to the card.`;

/** The card as the learner sees it, plus the ayahs it uses: the tutor's only source. */
export function context(L: BundledLesson, c: Card, answered: boolean): string {
  const ayahs = Object.fromEntries(Object.entries(L.ayahs).map(([k, a]) => [k, { arabic: a.ar, translation: a.en, wordMeanings: a.wbw }]));
  return `${RULES}

LESSON: ${L.title}${L.goal ? `. Goal: ${L.goal}` : ""}
Terms taught so far in the course: ${L.course && L.course.lesson >= 9 ? "ism (naming word), harf (linking word)" : L.course && L.course.lesson >= 4 ? "ism (naming word)" : "none yet"}.
CARD (JSON): ${JSON.stringify(c)}
AYAHS IN THIS LESSON (Uthmani text and Sahih International translation, via quran.com): ${JSON.stringify(ayahs)}
The learner has ${answered ? "already finished" : "NOT yet finished"} this card.`;
}

export const SUGGESTIONS = ["Explain this more simply", "Give me another example", "Why does this matter in my salah?"];

export function tutorError(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === "rate_limited") return "Lots of questions right now. Try again in a minute.";
  if (code === "not_granted") return "The tutor isn't available here.";
  return "Couldn't reach the tutor. Please try again.";
}
