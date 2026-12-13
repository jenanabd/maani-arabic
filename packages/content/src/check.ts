/**
 * Lesson checks: the founder's lesson rules, turned into tests.
 * Errors block a build; warnings are shown but don't block.
 */
import { Ayahs, Lesson, type Card, type Question } from "./schema.js";
import type { z } from "zod";

export type Issue = { level: "error" | "warn"; file: string; where: string; msg: string };

const LEAK = /\bCHECK\b|\[H\]|\bTODO\b|\breviewer\b/;

/** Every string a learner can see on a card (authoring fields excluded). */
function learnerStrings(x: unknown, path: string, out: [string, string][]): void {
  if (typeof x === "string") out.push([path, x]);
  else if (Array.isArray(x)) x.forEach((v, i) => learnerStrings(v, `${path}[${i}]`, out));
  else if (x && typeof x === "object")
    for (const [k, v] of Object.entries(x)) {
      if (k === "reviewer" || k === "voice" || k === "status") continue;
      learnerStrings(v, path ? `${path}.${k}` : k, out);
    }
}

function checkQuestion(q: Question, where: string, add: (l: Issue["level"], w: string, m: string) => void) {
  const ok = q.options.filter((o) => o.ok).length;
  if (ok !== 1) add("error", where, `needs exactly 1 correct option, has ${ok}`);
  const texts = q.options.map((o) => o.t);
  if (new Set(texts).size !== texts.length) add("error", where, "two options have the same text");
}

export function checkAyahs(raw: unknown, file = "ayahs.json"): { ayahs: z.infer<typeof Ayahs> | null; issues: Issue[] } {
  const issues: Issue[] = [];
  const r = Ayahs.safeParse(raw);
  if (!r.success) {
    for (const e of r.error.issues) issues.push({ level: "error", file, where: e.path.join("."), msg: e.message });
    return { ayahs: null, issues };
  }
  for (const [ref, a] of Object.entries(r.data)) {
    const n = a.ar.split(" ").length;
    if (a.wbw.length !== n)
      issues.push({ level: "error", file, where: ref, msg: `${n} words but ${a.wbw.length} meanings under them` });
  }
  return { ayahs: r.data, issues };
}

export function checkLesson(raw: unknown, file: string, ayahs: z.infer<typeof Ayahs>): { lesson: Lesson | null; issues: Issue[] } {
  const issues: Issue[] = [];
  const add = (level: Issue["level"], where: string, msg: string) => issues.push({ level, file, where, msg });

  const r = Lesson.safeParse(raw);
  if (!r.success) {
    for (const e of r.error.issues) add("error", e.path.join("."), e.message);
    return { lesson: null, issues };
  }
  const L = r.data;

  // New-term budget [F, 2026-12-09]: at most 2 (the schema enforces it); Stage 1 aims for 1 [H].
  if (L.terms.length > 1) add("warn", "terms", `${L.terms.length} new terms; Stage 1 aims for at most 1`);

  // Shape of the lesson.
  const last = L.cards[L.cards.length - 1];
  if (last?.type !== "done") add("error", "cards", "the last card must be a done card");
  // [F, 2026-12-14] Every course lesson opens with what it is about.
  if (L.course && L.cards[0]?.type !== "intro") add("error", "cards", "a course lesson must start with an intro card (what this lesson is about)");
  if (L.cards.some((c, i) => c.type === "intro" && i > 0)) add("error", "cards", "an intro card can only be the first card");
  if (L.cards.filter((c) => c.type === "done").length !== 1) add("error", "cards", "exactly one done card");
  let prev = 0;
  L.cards.forEach((c: Card, i) => {
    const at = `cards[${i}] (${c.type})`;
    if (c.stage >= L.stages.length) add("error", at, `stage ${c.stage} but the lesson has ${L.stages.length} stages`);
    if (c.stage < prev) add("error", at, "stages must not go backwards");
    prev = c.stage;

    for (const k of c.sources ?? []) if (!(k in L.sources)) add("error", at, `unknown source "${k}"`);
    if (c.quote && !(c.quote.source in L.sources)) add("error", at, `unknown quote source "${c.quote.source}"`);
    if (c.type !== "done") {
      // Read mode needs the written explanation; course lessons must have it.
      if (!c.teach) add(L.course ? "error" : "warn", at, "no reading text (teach) for Read mode");
      if (!c.voice && !c.teach) add("warn", at, "no teacher voice script");
    }
    if (c.teach) {
      const n = c.teach.split(/\s+/).length;
      // [F, 2026-12-14] Read mode is for people who enjoy reading: explain fully, but one card is still one idea.
      if (n > 120) add("error", at, `reading text is ${n} words; keep it to 120 or fewer (split the idea across cards)`);
      else if (n > 90) add("warn", at, `reading text is ${n} words; aim for 90 or fewer`);
    }

    switch (c.type) {
      case "tap": {
        const a = ayahs[c.ayah];
        if (!a) {
          add("error", at, `ayah ${c.ayah} is not in content/ayahs.json`);
          break;
        }
        const n = a.ar.split(" ").length;
        for (const t of c.targets) if (t >= n) add("error", at, `target ${t} is outside the ayah (${n} words)`);
        if (new Set(c.targets).size !== c.targets.length) add("error", at, "duplicate targets");
        for (const k of Object.keys(c.fb ?? {})) {
          const w = Number(k);
          if (w >= n) add("error", at, `feedback for word ${k}, outside the ayah`);
          if (c.targets.includes(w)) add("error", at, `feedback for word ${k}, which is a target`);
        }
        break;
      }
      case "quiz":
        checkQuestion(c, at, add);
        break;
      case "challenge":
        c.qs.forEach((q, j) => checkQuestion(q, `${at}.qs[${j}]`, add));
        break;
      case "fill": {
        checkQuestion({ q: c.prompt, options: c.options }, at, add);
        if (c.text.split("___").length !== 2) add("error", at, 'text needs exactly one blank, written "___"');
        c.options.forEach((o, j) => {
          if (!o.ar) add("error", `${at}.options[${j}]`, "each choice needs its Arabic (ar), to fill the blank");
        });
        break;
      }
      case "match": {
        const as = c.pairs.map((p) => p.a), bs = c.pairs.map((p) => p.b);
        if (new Set(as).size !== as.length || new Set(bs).size !== bs.length) add("error", at, "every item in a pair must be different");
        break;
      }
      case "order": {
        if (c.ayah && !ayahs[c.ayah]) add("error", at, `ayah ${c.ayah} is not in content/ayahs.json`);
        if (c.ayah && ayahs[c.ayah] && c.words.join(" ") !== ayahs[c.ayah]!.ar)
          add("error", at, `words must be the ayah's words, unaltered (${c.ayah})`);
        break;
      }
      case "pattern": {
        if (c.pattern.letters.length !== c.letters.length)
          add("error", at, `the word has ${c.letters.length} letter tiles but the pattern has ${c.pattern.letters.length}`);
        const roots = c.letters.flatMap((l, j) => (l.root ? [j] : []));
        if (roots.length < 3 || roots.length > 4) add("error", at, `needs 3 or 4 root letters, has ${roots.length}`);
        // The scale letters (fāʾ, ʿayn, lām) must sit exactly where the root letters are.
        const bare = (s: string) => s.replace(/[ً-ٰٟـ]/g, "");
        const scale = roots.length === 4 ? ["ف", "ع", "ل", "ل"] : ["ف", "ع", "ل"];
        const got = roots.map((j) => bare(c.pattern.letters[j] ?? ""));
        if (got.join() !== scale.join()) add("error", at, `pattern letters at the root positions must be ${scale.join(" ")}, found ${got.join(" ")}`);
        if (bare(c.letters.map((l) => l.ar).join("")) !== bare(c.word).replace(/\s/g, ""))
          add("error", at, "the letter tiles must spell the word");
        c.letters.forEach((l, j) => {
          if (!l.root && !l.fb) add("warn", `${at}.letters[${j}]`, "no feedback for tapping this non-root letter");
        });
        break;
      }
      case "missing": {
        if (!ayahs[c.ayah]) add("error", at, `ayah ${c.ayah} is not in content/ayahs.json`);
        const words = ayahs[c.ayah]?.ar.split(" ") ?? [];
        if (!c.tokens.some((t) => !t.from)) add("error", at, "needs at least one token with no Arabic behind it (no `from`)");
        c.tokens.forEach((t, j) => {
          if (t.from && words.length && !words.includes(t.from)) add("error", `${at}.tokens[${j}]`, `"${t.from}" is not a word of ${c.ayah}`);
        });
        break;
      }
      case "spot": {
        c.words.forEach((w, j) => {
          const bare = (s: string) => s.replace(/[\u0640]/g, "");
          if (!bare(w.ar).includes(bare(w.part)) && !bare(w.ar).endsWith(bare(w.part).slice(-2)))
            add("warn", `${at}.words[${j}]`, `the part "${w.part}" doesn't appear in "${w.ar}"; check it`);
        });
        break;
      }
      case "sort": {
        const ids = (c.buckets ?? [["ism"], ["harf"]]).map((b) => b[0]);
        if (new Set(ids).size !== ids.length) add("error", `${at}.buckets`, "bucket ids must be unique");
        const isRole = (x: string) => x === "ism" || x === "harf" || x === "fiil";
        if (ids.some(isRole) && !ids.every(isRole))
          add("error", `${at}.buckets`, "mix of role and plain buckets: the coloured one would give the answer away");
        c.items.forEach((it, j) => {
          if (!ids.includes(it.ans)) add("error", `${at}.items[${j}]`, `answer "${it.ans}" has no bucket`);
        });
        break;
      }
      default:
        break;
    }
  });

  // Varied practice [F, 2026-12-14]: never only multiple choice. [H] at least 2 kinds besides quizzes.
  const kinds = new Set(L.cards.map((c) => c.type).filter((t) => t !== "done" && t !== "quiz" && t !== "challenge"));
  if (kinds.size < 2) add("warn", "cards", `only ${kinds.size} kind(s) of interaction besides quizzes; use at least 2 (see syllabus.md, Exercise types)`);

  // Nothing meant for reviewers may reach a learner-visible field.
  const strs: [string, string][] = [];
  learnerStrings(L.cards, "cards", strs);
  learnerStrings({ title: L.title, hook: L.hook, goal: L.goal, stages: L.stages, sources: L.sources }, "", strs);
  for (const [p, s] of strs) if (LEAK.test(s)) add("error", p, `reviewer marker in learner text: "${s.slice(0, 60)}"`);

  return { lesson: L, issues };
}
