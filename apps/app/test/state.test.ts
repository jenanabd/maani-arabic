import type { BundledLesson, Card } from "@maani-arabic/content";
import { describe, expect, it } from "vitest";
import { complete, fresh, okIndex, score, shuffled, stageProgress, step, type Action, type LessonState } from "../src/player/state";
import { bundledLessons } from "./lessons";

const lessons = bundledLessons();

/** The actions a learner takes to finish a card, with one wrong try first where possible. */
function solve(c: Card): Action[] {
  switch (c.type) {
    case "tap":
      return c.targets.map((k) => ({ t: "tapWord", k }));
    case "tiles":
      return c.tiles.map((_, k) => ({ t: "openTile", k }));
    case "build":
    case "split":
    case "compare":
      return [{ t: "reveal" }];
    case "quiz": {
      const ok = okIndex(c);
      return [{ t: "pick", k: ok === 0 ? 1 : 0 }, { t: "pick", k: ok }];
    }
    case "sort":
      return c.items.flatMap((it, k) => [{ t: "sort", bucket: it.ans } as Action, ...(k < c.items.length - 1 ? [{ t: "nextItem" } as Action] : [])]);
    case "challenge":
      return c.qs.flatMap((q, k) => [{ t: "pickQ", qi: k, k: okIndex(q) } as Action, ...(k < c.qs.length - 1 ? [{ t: "nextItem" } as Action] : [])]);
    case "fill": {
      const ok = okIndex(c);
      return [{ t: "pick", k: ok === 0 ? 1 : 0 }, { t: "pick", k: ok }];
    }
    case "match":
      return c.pairs.flatMap((_, k) => [{ t: "matchA", k } as Action, { t: "matchB", k } as Action]);
    case "order":
      return c.words.map((_, k) => ({ t: "place", k }));
    case "pattern":
      return c.letters.flatMap((l, k) => (l.root ? [{ t: "letter", k } as Action] : []));
    case "missing": {
      const wrong = c.tokens.findIndex((t) => t.from);
      return [{ t: "token", k: wrong } as Action, ...c.tokens.flatMap((t, k) => (t.from ? [] : [{ t: "token", k } as Action]))];
    }
    case "spot":
      return c.words.map((_, k) => ({ t: "spot", k }));
    case "intro":
    case "done":
      return [];
  }
}

const run = (L: BundledLesson, s: LessonState, a: Action) => step(L, s, a).s;

describe.each(lessons.map((l) => [l.id, l] as const))("walk-through: %s", (_, L) => {
  it("every card can be finished, and Continue is blocked until it is", () => {
    let s = fresh();
    for (let i = 0; i < L.cards.length - 1; i++) {
      const c = L.cards[i]!;
      if (c.type !== "done" && c.type !== "intro") {
        // Not finished yet: Continue does nothing. (The intro card has nothing to answer.)
        expect(step(L, s, { t: "go", d: 1 }).s.i).toBe(i);
      }
      for (const a of solve(c)) s = run(L, s, a);
      expect(complete(c, s.ans[i]), `card ${i} (${c.type})`).toBe(true);
      s = run(L, s, { t: "go", d: 1 });
      expect(s.i).toBe(i + 1);
    }
    expect(L.cards[s.i]!.type).toBe("done");
    expect(stageProgress(L, s).every((p) => p === 1)).toBe(true);
    const sc = score(s);
    expect(sc.total).toBeGreaterThan(0);
    // Quizzes got one wrong try first; everything else was right first time.
    const quizzes = L.cards.filter((c) => c.type === "quiz" || c.type === "fill" || c.type === "missing").length;
    expect(sc.right).toBe(sc.total - quizzes);
  });
});

describe("rules", () => {
  const L = lessons.find((l) => l.id === "demo-v2-l1")!;
  it("a wrong word in a tap card counts as a miss, not progress", () => {
    const i = L.cards.findIndex((c) => c.type === "tap");
    const c = L.cards[i] as Extract<Card, { type: "tap" }>;
    const wrong = [0, 1, 2, 3, 4, 5].find((k) => !c.targets.includes(k))!;
    let s: LessonState = { ...fresh(), i };
    const r = step(L, s, { t: "tapWord", k: wrong });
    expect(r.out).toBe("wrong");
    s = r.s;
    expect(s.ans[i]!.found ?? []).toEqual([]);
    expect(s.first[String(i)]).toBe(false);
  });

  it("only the first try counts for the score", () => {
    const i = L.cards.findIndex((c) => c.type === "quiz");
    const c = L.cards[i] as Extract<Card, { type: "quiz" }>;
    let s: LessonState = { ...fresh(), i };
    s = run(L, s, { t: "pick", k: okIndex(c) });
    s = run(L, s, { t: "pick", k: okIndex(c) === 0 ? 1 : 0 }); // ignored once solved
    expect(s.first[String(i)]).toBe(true);
    expect(s.ans[i]!.tried).toEqual([okIndex(c)]);
  });

  it("match: a wrong partner is a miss and the pair stays open", () => {
    const D = lessons.find((l) => l.id === "demo-exercises")!;
    const i = D.cards.findIndex((c) => c.type === "match");
    let s: LessonState = { ...fresh(), i };
    expect(step(D, s, { t: "matchB", k: 0 }).out).toBe("none"); // nothing selected yet
    s = run(D, s, { t: "matchA", k: 0 });
    const r = step(D, s, { t: "matchB", k: 1 });
    expect(r.out).toBe("wrong");
    expect(r.s.ans[i]!.matched ?? []).toEqual([]);
    expect(step(D, r.s, { t: "matchB", k: 0 }).out).toBe("right");
  });

  it("order: only the next word in reading order is accepted", () => {
    const D = lessons.find((l) => l.id === "demo-exercises")!;
    const i = D.cards.findIndex((c) => c.type === "order");
    let s: LessonState = { ...fresh(), i };
    expect(step(D, s, { t: "place", k: 1 }).out).toBe("wrong");
    s = run(D, s, { t: "place", k: 0 });
    expect(s.ans[i]!.used).toEqual([0]);
  });

  it("pattern: a pattern letter is not a root letter", () => {
    const D = lessons.find((l) => l.id === "demo-exercises")!;
    const i = D.cards.findIndex((c) => c.type === "pattern");
    const c = D.cards[i] as Extract<Card, { type: "pattern" }>;
    const notRoot = c.letters.findIndex((l) => !l.root);
    const r = step(D, { ...fresh(), i }, { t: "letter", k: notRoot });
    expect(r.out).toBe("wrong");
    expect(complete(c, r.s.ans[i])).toBe(false);
  });

  it("shuffles are fixed and never the original order", () => {
    for (const n of [2, 3, 4, 5, 7]) {
      const a = shuffled(n, "seed");
      expect(shuffled(n, "seed")).toEqual(a);
      expect(a).not.toEqual([...Array(n).keys()]);
      expect([...a].sort()).toEqual([...Array(n).keys()]);
    }
  });

  it("does not mutate the previous state", () => {
    const s = fresh();
    const before = JSON.stringify(s);
    step(L, s, { t: "openTile", k: 0 });
    expect(JSON.stringify(s)).toBe(before);
  });
});
