/**
 * The AI tutor [F, MVP]: "Ask about this card". Two ways to reach a model, tried in order:
 *  1. on claude.ai, the page host's `sample` capability (Claude; no key in the app);
 *  2. elsewhere (Vercel), our own function at api/tutor, which holds the Gemini key server-side.
 * If neither is available, `useTutor()` stays null and the button is hidden.
 *
 * Rules (Quran Foundation AI rule and our own): grounded in the card and lesson; labelled as AI; never writes
 * Quranic Arabic that isn't already in the card; hints, not answers, before the learner has tried.
 * The server function keeps its own copy of the rules (api/tutor.js), so visitors can't change them.
 */
import type { BundledLesson, Card } from "@maani-arabic/content";
import { useEffect, useState } from "react";

export type Msg = { role: "user" | "assistant"; content: string };
type SampleOpts = { onText?: (x: { text: string }) => void; signal?: AbortSignal; modelTier?: "quick" | "default" | "complex"; cache?: boolean };
type Sample = (input: string | Msg[], opts?: SampleOpts) => Promise<{ text: string; truncated?: boolean }>;
/** Ask the tutor: the card's context, the conversation so far (ending with the learner's question), and a callback for streamed text. */
export type Ask = (ctx: string, history: Msg[], onText: (text: string) => void) => Promise<string>;

const RULES = `You are the tutor inside Maani Arabic, an app that teaches the grammar of the Quran (nahw, sarf, balagha) to non-Arab Muslims in 3-minute lessons built on the ayahs they pray. A learner is looking at one card of a lesson and has a question.

How to answer:
- Reply in the language the learner writes in.
- At most 120 words. Warm, plain, encouraging. Short paragraphs, plain text: no markdown headings, no lists of more than 3 items.
- Ground every answer in the CARD and LESSON data below. Use only the grammar terms the lesson has taught; if you need another, explain it in plain words.
- Quranic text: you may repeat Arabic words exactly as they appear in the card data. Never write any other Quranic Arabic, never invent or paraphrase an ayah, and never give a translation as if it were the Quran's own words.
- If the card is not answered yet and it asks a question, give a hint that helps the learner find the answer; don't give the answer itself.
- If the question needs a scholar (fiqh rulings, aqidah disputes, tafsir beyond the card's sources), or you are not sure, say so briefly and suggest asking a qualified teacher.
- Off-topic questions: answer in one line and steer back to the card.`;

const withQuestion = (ctx: string, history: Msg[]): Msg[] =>
  history.map((m, i) => (i === 0 ? { role: "user", content: `${ctx}\n\nLEARNER'S QUESTION: ${m.content}` } : m));

function viaHost(sample: Sample): Ask {
  return async (ctx, history, onText) =>
    (await sample(withQuestion(`${RULES}\n\n${ctx}`, history), { onText: ({ text }) => onText(text), modelTier: "default", cache: false })).text;
}

const API = `${import.meta.env.BASE_URL}api/tutor`;

const viaServer: Ask = async (ctx, history) => {
  const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ context: ctx, messages: history }) });
  const j = (await r.json().catch(() => ({}))) as { text?: string; code?: string };
  if (!r.ok || !j.text) throw { code: j.code ?? (r.status === 429 ? "rate_limited" : "upstream") };
  return j.text;
};

let pending: Promise<Ask | null> | null = null;

async function find(): Promise<Ask | null> {
  const host = (globalThis as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
  if (host?.use) {
    const s = await host.use("sample").catch(() => null);
    if (typeof s === "function") return viaHost(s as Sample);
  }
  try {
    const r = await fetch(API, { cache: "no-store" });
    const j = r.ok && (r.headers.get("content-type") ?? "").includes("json") ? ((await r.json()) as { ready?: boolean }) : null;
    return j?.ready ? viaServer : null;
  } catch {
    return null;
  }
}

export function useTutor(): Ask | null {
  const [a, setA] = useState<Ask | null>(null);
  useEffect(() => {
    let live = true;
    pending ??= find();
    void pending.then((x) => live && setA(() => x));
    return () => {
      live = false;
    };
  }, []);
  return a;
}

/** The card as the learner sees it, plus the lesson's ayahs: the tutor's only source. */
export function context(L: BundledLesson, c: Card, answered: boolean): string {
  const ayahs = Object.fromEntries(Object.entries(L.ayahs).map(([k, a]) => [k, { arabic: a.ar, translation: a.en, wordMeanings: a.wbw }]));
  const n = L.course?.lesson ?? 0;
  return `LESSON: ${L.title}${L.goal ? `. Goal: ${L.goal}` : ""}
Terms taught so far in the course: ${n >= 9 ? "ism (naming word), harf (linking word)" : n >= 4 ? "ism (naming word)" : "none yet"}.
CARD (JSON): ${JSON.stringify(c)}
AYAHS IN THIS LESSON (Uthmani text and Sahih International translation, via quran.com): ${JSON.stringify(ayahs)}
The learner has ${answered ? "already finished" : "NOT yet finished"} this card.`;
}

export const SUGGESTIONS = ["Explain this more simply", "Give me another example", "Why does this matter in my salah?"];

export function tutorError(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === "rate_limited") return "Lots of questions right now. Try again in a little while.";
  if (code === "not_granted") return "The tutor isn't available here.";
  return "Couldn't reach the tutor. Please try again.";
}
