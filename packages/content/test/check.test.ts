import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkLesson } from "../src/check.js";
import { bundle, loadAll } from "../src/node.js";

const ayahs = {
  "1:2": { name: "Al-Fātiḥah", ar: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", en: "Praise", wbw: ["a", "b", "c", "d"], source: "s" },
};

const lessons = () => ({
  id: "t-1",
  language: "en",
  course: { stage: 1, module: 1, lesson: 4, kind: "learn" },
  title: "Test",
  minutes: 3,
  terms: ["ism"],
  stages: ["Learn it", "Find it"],
  sources: { a: "A source" },
  cards: [
    { stage: 0, type: "intro", title: "About", teach: "What this lesson is about.", points: ["one", "two"] },
    {
      stage: 0, type: "quiz", title: "Q", teach: "Read this.", q: "Which?", sources: ["a"], voice: "v",
      options: [ { t: "x", ok: true, fb: "yes" }, { t: "y", ok: false, fb: "no" } ],
    },
    {
      stage: 1, type: "tap", title: "T", teach: "Read this.", ayah: "1:2", prompt: "Tap", targets: [0, 3], reveal: "r", label: "ism", voice: "v",
    },
    { stage: 1, type: "done", title: "Done", body: "b", prayer: "p", next: "n" },
  ],
});

const errors = (raw: unknown) => checkLesson(raw, "t.json", ayahs).issues.filter((i) => i.level === "error").map((i) => i.msg);

describe("checkLesson", () => {
  it("accepts a valid lesson", () => expect(errors(lessons())).toEqual([]));

  it("needs exactly one correct option", () => {
    const l = lessons();
    (l.cards[1] as any).options[1].ok = true;
    expect(errors(l).join()).toMatch(/exactly 1 correct/);
  });

  it("rejects tap targets outside the ayah", () => {
    const l = lessons();
    (l.cards[2] as any).targets = [4];
    expect(errors(l).join()).toMatch(/outside the ayah/);
  });

  it("rejects unknown sources", () => {
    const l = lessons();
    l.cards[0]!.sources = ["nope"];
    expect(errors(l).join()).toMatch(/unknown source/);
  });

  it("blocks reviewer markers in learner text", () => {
    const l = lessons();
    l.cards[0]!.title = "CHECK this";
    expect(errors(l).join()).toMatch(/reviewer marker/);
  });

  it("allows reviewer markers in authoring fields", () => {
    const l = lessons() as any;
    l.cards[0].reviewer = "CHECK the harakāt";
    expect(errors(l)).toEqual([]);
  });

  it("enforces the 2-term budget and warns above 1", () => {
    const l = lessons();
    l.terms = ["ism", "ḥarf", "fiʿl"];
    expect(errors(l).length).toBeGreaterThan(0);
    l.terms = ["ism", "ḥarf"];
    const r = checkLesson(l, "t.json", ayahs);
    expect(r.issues.filter((i) => i.level === "warn").map((i) => i.msg).join()).toMatch(/aims for at most 1/);
  });

  it("course lessons need reading text for Read mode, kept short", () => {
    const l = lessons();
    delete (l.cards[1] as any).teach;
    expect(errors(l).join()).toMatch(/no reading text/);
    const m = lessons();
    m.cards[1]!.teach = Array(130).fill("word").join(" ");
    expect(errors(m).join()).toMatch(/120 or fewer/);
  });

  it("checks the new exercise types", () => {
    const l = lessons() as any;
    l.cards.splice(1, 0,
      { stage: 0, type: "fill", title: "F", teach: "t", prompt: "p", text: "إِيَّاكَ نَعْبُدُ", en: "e", options: [{ t: "a", ar: "أ", ok: true, fb: "f" }, { t: "b", ok: false, fb: "f" }] },
      { stage: 0, type: "pattern", title: "P", teach: "t", prompt: "p", word: "رَحِيم", en: "e", reveal: "r",
        letters: [{ ar: "رَ", root: true }, { ar: "حِ", root: true }, { ar: "ي", root: false, fb: "x" }, { ar: "م", root: true }],
        pattern: { name: "فَعِيل", letters: ["فَ", "ي", "عِ", "ل"] } },
    );
    const e = errors(l).join("\n");
    expect(e).toMatch(/exactly one blank/);
    expect(e).toMatch(/needs its Arabic/);
    expect(e).toMatch(/root positions must be ف ع ل/);
  });

  it("sort buckets: plain ids work, but never mixed with role colours", () => {
    const sort = (buckets: [string, string][], ans: string[]) => {
      const l = lessons() as any;
      l.cards.splice(1, 0, { stage: 0, type: "sort", title: "S", teach: "t", prompt: "p", buckets,
        items: ans.map((x) => ({ ar: "رَبِّ", gloss: "g", ans: x, fb: "f" })) });
      return errors(l).join("\n");
    };
    expect(sort([["words", "A word list"], ["grammar", "The grammar"]], ["words", "grammar"])).toBe("");
    expect(sort([["ism", "Ism"], ["grammar", "The grammar"]], ["ism", "grammar"])).toMatch(/mix of role and plain/);
    expect(sort([["words", "A"], ["grammar", "B"]], ["words", "vocab"])).toMatch(/has no bucket/);
  });

  it("a course lesson opens with an intro card, and only there", () => {
    const l = lessons() as any;
    const intro = l.cards.shift();
    expect(errors(l).join()).toMatch(/must start with an intro card/);
    l.cards.splice(1, 0, intro);
    expect(errors(l).join()).toMatch(/only be the first card/);
  });

  it("requires a done card last", () => {
    const l = lessons();
    l.cards.pop();
    expect(errors(l).join()).toMatch(/last card must be a done card/);
  });

  it("rejects unknown fields (typos)", () => {
    const l = lessons() as any;
    l.cards[0].titel = "x";
    expect(errors(l).length).toBeGreaterThan(0);
  });
});

describe("the real content/", () => {
  const loaded = loadAll();

  it("has no errors", () => {
    expect(loaded.issues.filter((i) => i.level === "error")).toEqual([]);
  });

  it("bundles without authoring fields, with a content version", () => {
    const out = mkdtempSync(join(tmpdir(), "maani-content-"));
    const [m] = bundle(loaded, out);
    expect(m!.lessons.length).toBe(loaded.lessons.length);
    for (const f of readdirSync(join(out, "en", "lessons"))) {
      const s = readFileSync(join(out, "en", "lessons", f), "utf8");
      expect(s).not.toMatch(/"(reviewer|voice|status|audioDir)"/);
      expect(JSON.parse(s).contentVersion).toMatch(/^[0-9a-f]{10}$/);
    }
  });
});
