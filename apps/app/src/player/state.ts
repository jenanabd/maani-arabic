/**
 * Lesson state, kept pure so it can be unit-tested and saved as JSON.
 * Ported from the v2 player (v2/template.html), same rules.
 */
import type { BundledLesson, Card, Question, Role } from "@maani-arabic/content";

export type CardAns = {
  /** tap: word indexes found */ found?: number[];
  /** tap: last wrong word */ miss?: number | null;
  /** tiles: tiles opened */ seen?: number[];
  /** build / split / compare: revealed */ open?: boolean;
  /** quiz: options tried, in order */ tried?: number[];
  /** challenge: options tried per question */ triedQ?: Record<number, number[]>;
  /** sort: bucket id chosen per item */ sorted?: string[];
  /** sort / challenge: current item */ k?: number;
  /** match: pairs done */ matched?: number[];
  /** match: the selected left-hand item */ sel?: number | null;
  /** order: word indexes placed, in order */ used?: number[];
  /** pattern: root letters found */ letters?: number[];
};

export type LessonState = {
  i: number;
  ans: Record<number, CardAns>;
  /** First-try result per question key ("3", "7.1"), for the score. */
  first: Record<string, boolean>;
};

export const fresh = (): LessonState => ({ i: 0, ans: {}, first: {} });

export const okIndex = (q: Pick<Question, "options">) => q.options.findIndex((o) => o.ok);
export const solved = (q: Pick<Question, "options">, tried: number[] | undefined) => (tried ?? []).includes(okIndex(q));

export function complete(c: Card, a: CardAns = {}): boolean {
  switch (c.type) {
    case "tap":
      return (a.found ?? []).length === c.targets.length;
    case "tiles":
      return (a.seen ?? []).length === c.tiles.length;
    case "split":
    case "compare":
    case "build":
      return !!a.open;
    case "quiz":
    case "fill":
      return solved(c, a.tried);
    case "match":
      return (a.matched ?? []).length === c.pairs.length;
    case "order":
      return (a.used ?? []).length === c.words.length;
    case "pattern":
      return (a.letters ?? []).length === c.letters.filter((l) => l.root).length;
    case "missing":
      return (a.found ?? []).length === c.tokens.filter((t) => !t.from).length;
    case "spot":
      return (a.seen ?? []).length === c.words.length;
    case "sort":
      return (a.sorted ?? []).filter((x) => x != null).length === c.items.length;
    case "challenge": {
      const last = c.qs.length - 1;
      return (a.k ?? 0) === last && solved(c.qs[last]!, a.triedQ?.[last]);
    }
    case "intro":
    case "done":
      return true;
  }
}

export type Action =
  | { t: "tapWord"; k: number }
  | { t: "openTile"; k: number }
  | { t: "reveal" }
  | { t: "pick"; k: number }
  | { t: "pickQ"; qi: number; k: number }
  | { t: "sort"; bucket: string }
  | { t: "nextItem" }
  | { t: "matchA"; k: number }
  | { t: "matchB"; k: number }
  | { t: "place"; k: number }
  | { t: "letter"; k: number }
  | { t: "token"; k: number }
  | { t: "spot"; k: number }
  | { t: "go"; d: 1 | -1 }
  | { t: "restart" };

/** What just happened, so the UI can play the right sound and haptic. */
export type Outcome = "right" | "wrong" | "open" | "move" | "none";

const firstTry = (s: LessonState, key: string, ok: boolean) => {
  if (!(key in s.first)) s.first[key] = ok;
};

export function step(L: Pick<BundledLesson, "cards">, prev: LessonState, a: Action): { s: LessonState; out: Outcome } {
  const s: LessonState = structuredClone(prev);
  const c = L.cards[s.i]!;
  const ans = (s.ans[s.i] ??= {});

  switch (a.t) {
    case "restart":
      return { s: fresh(), out: "move" };
    case "go": {
      const j = s.i + a.d;
      if (j < 0 || j >= L.cards.length || (a.d > 0 && !complete(c, prev.ans[prev.i]))) return { s: prev, out: "none" };
      s.i = j;
      return { s, out: "move" };
    }
    case "tapWord": {
      if (c.type !== "tap" || complete(c, ans)) return { s: prev, out: "none" };
      const hit = c.targets.includes(a.k);
      const f = (ans.found ??= []);
      if (hit && !f.includes(a.k)) f.push(a.k);
      ans.miss = hit ? null : a.k;
      firstTry(s, String(s.i), hit);
      return { s, out: hit ? "right" : "wrong" };
    }
    case "openTile": {
      if (c.type !== "tiles") return { s: prev, out: "none" };
      const seen = (ans.seen ??= []);
      if (!seen.includes(a.k)) seen.push(a.k);
      return { s, out: "open" };
    }
    case "reveal":
      if (c.type !== "build" && c.type !== "split" && c.type !== "compare") return { s: prev, out: "none" };
      ans.open = true;
      return { s, out: "open" };
    case "pick": {
      if ((c.type !== "quiz" && c.type !== "fill") || solved(c, ans.tried)) return { s: prev, out: "none" };
      const tr = (ans.tried ??= []);
      if (!tr.includes(a.k)) tr.push(a.k);
      const ok = !!c.options[a.k]?.ok;
      firstTry(s, String(s.i), ok);
      return { s, out: ok ? "right" : "wrong" };
    }
    case "pickQ": {
      if (c.type !== "challenge" || a.qi !== (ans.k ?? 0)) return { s: prev, out: "none" };
      const q = c.qs[a.qi]!;
      const all = (ans.triedQ ??= {});
      const tr = (all[a.qi] ??= []);
      if (solved(q, tr)) return { s: prev, out: "none" };
      if (!tr.includes(a.k)) tr.push(a.k);
      const ok = !!q.options[a.k]?.ok;
      firstTry(s, `${s.i}.${a.qi}`, ok);
      return { s, out: ok ? "right" : "wrong" };
    }
    case "sort": {
      if (c.type !== "sort") return { s: prev, out: "none" };
      const k = Math.min(ans.k ?? 0, c.items.length - 1);
      const sorted = (ans.sorted ??= []);
      if (sorted[k] != null) return { s: prev, out: "none" };
      sorted[k] = a.bucket;
      const ok = a.bucket === c.items[k]!.ans;
      firstTry(s, `${s.i}.${k}`, ok);
      return { s, out: ok ? "right" : "wrong" };
    }
    case "matchA": {
      if (c.type !== "match" || (ans.matched ?? []).includes(a.k)) return { s: prev, out: "none" };
      ans.sel = a.k;
      ans.miss = null;
      return { s, out: "open" };
    }
    case "matchB": {
      if (c.type !== "match" || ans.sel == null || (ans.matched ?? []).includes(a.k)) return { s: prev, out: "none" };
      const ok = a.k === ans.sel;
      firstTry(s, `${s.i}.${ans.sel}`, ok);
      if (ok) {
        (ans.matched ??= []).push(a.k);
        ans.sel = null;
        ans.miss = null;
      } else ans.miss = a.k;
      return { s, out: ok ? "right" : "wrong" };
    }
    case "place": {
      if (c.type !== "order") return { s: prev, out: "none" };
      const used = (ans.used ??= []);
      if (used.includes(a.k) || used.length >= c.words.length) return { s: prev, out: "none" };
      // A repeated word may be placed from either tile.
      const ok = c.words[a.k] === c.words[used.length];
      firstTry(s, String(s.i), ok);
      if (ok) {
        used.push(a.k);
        ans.miss = null;
      } else ans.miss = a.k;
      return { s, out: ok ? "right" : "wrong" };
    }
    case "letter": {
      if (c.type !== "pattern" || complete(c, ans)) return { s: prev, out: "none" };
      const hit = !!c.letters[a.k]?.root;
      const f = (ans.letters ??= []);
      if (hit && !f.includes(a.k)) f.push(a.k);
      ans.miss = hit ? null : a.k;
      firstTry(s, String(s.i), hit);
      return { s, out: hit ? "right" : "wrong" };
    }
    case "token": {
      if (c.type !== "missing" || complete(c, ans)) return { s: prev, out: "none" };
      const tok = c.tokens[a.k];
      if (!tok) return { s: prev, out: "none" };
      const hit = !tok.from;
      const f = (ans.found ??= []);
      if (hit && !f.includes(a.k)) f.push(a.k);
      ans.miss = hit ? null : a.k;
      firstTry(s, String(s.i), hit);
      return { s, out: hit ? "right" : "wrong" };
    }
    case "spot": {
      if (c.type !== "spot") return { s: prev, out: "none" };
      const seen = (ans.seen ??= []);
      if (!seen.includes(a.k)) seen.push(a.k);
      return { s, out: "open" };
    }
    case "nextItem": {
      if (c.type === "sort") {
        const k = ans.k ?? 0;
        if (ans.sorted?.[k] == null || k >= c.items.length - 1) return { s: prev, out: "none" };
      } else if (c.type === "challenge") {
        const k = ans.k ?? 0;
        if (!solved(c.qs[k]!, ans.triedQ?.[k]) || k >= c.qs.length - 1) return { s: prev, out: "none" };
      } else return { s: prev, out: "none" };
      ans.k = (ans.k ?? 0) + 1;
      return { s, out: "move" };
    }
  }
}

export function score(s: LessonState) {
  const ks = Object.keys(s.first);
  return { right: ks.filter((k) => s.first[k]).length, total: ks.length };
}

/** Progress per lesson stage (0–1), for the three-part bar. */
export function stageProgress(L: Pick<BundledLesson, "cards" | "stages">, s: LessonState): number[] {
  const atDone = L.cards[s.i]?.type === "done";
  return L.stages.map((_, st) => {
    const idx = L.cards.flatMap((c, j) => (c.stage === st ? [j] : []));
    if (atDone || !idx.length) return atDone ? 1 : 0;
    const done = idx.filter((j) => j < s.i || (j === s.i && complete(L.cards[j]!, s.ans[j]))).length;
    return done / idx.length;
  });
}

/** Restore saved state only if it still fits this lesson. */
export function restore(L: Pick<BundledLesson, "cards">, raw: unknown): LessonState {
  const x = raw as LessonState | null;
  if (x && Number.isInteger(x.i) && x.i >= 0 && x.i < L.cards.length && x.ans && x.first) return x;
  return fresh();
}

/** A fixed shuffle (the same every time for the same seed), never left in the original order. */
export function shuffled(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const ix = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [ix[i], ix[j]] = [ix[j]!, ix[i]!];
  }
  if (n > 1 && ix.every((v, i) => v === i)) ix.push(ix.shift()!);
  return ix;
}
