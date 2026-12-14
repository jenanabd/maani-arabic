import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { FATIHA } from "../src/lib/fatiha";
import { dueItems, grade, ITEMS, roleLabel, unlocked, whenDue } from "../src/lib/wordbank";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const ayahs = JSON.parse(readFileSync(join(ROOT, "content", "ayahs.json"), "utf8")) as Record<string, { wbw: string[] }>;
const lessonIds = readdirSync(join(ROOT, "content", "en")).map((f) => f.replace(/\.json$/, ""));

describe("word bank content", () => {
  it("every Al-Fātiḥah word is the Quran text, with Maani's meaning from ayahs.json", () => {
    for (const it of ITEMS.filter((x) => x.id.startsWith("w-"))) {
      const hit = FATIHA.flatMap((a) => a.words.map((w, k) => ({ ayah: a.ayah, w, k }))).filter((x) => x.w === it.ar);
      expect(hit.length, it.id).toBeGreaterThan(0);
      const meanings = hit.map((h) => ayahs[h.ayah]?.wbw[h.k]);
      expect(meanings, it.id).toContain(it.back);
    }
  });

  it("every card unlocks with a real lesson, ids are unique", () => {
    for (const it of ITEMS) expect(lessonIds, it.id).toContain(it.lesson);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
  });

  it("names a word's job only in words already taught", () => {
    expect(roleLabel("ism", new Set(["lesson-01"]))).toBeNull();
    expect(roleLabel("ism", new Set(["lesson-02"]))).toBe("Naming word");
    expect(roleLabel("ism", new Set(["lesson-02", "lesson-04"]))).toBe("Naming word · ism");
    expect(roleLabel("harf", new Set(["lesson-07", "lesson-09"]))).toBe("Linking word · ḥarf");
  });
});

describe("daily review schedule", () => {
  beforeEach(() => localStorage.clear());
  const done = new Set(["lesson-01", "lesson-02", "lesson-03"]);

  it("new cards are due; at most 10 a day", () => {
    expect(unlocked(done).map((i) => i.id)).toEqual(["w-alhamdu", "w-rabbi", "w-alalamin", "w-allah", "w-rahman", "w-rahim"]);
    expect(dueItems(done)).toHaveLength(6);
    expect(dueItems(new Set(lessonIds))).toHaveLength(10);
  });

  it("'I knew it' spaces a card out; 'Not yet' keeps it due today", () => {
    const now = new Date(2026, 11, 14, 9);
    grade("w-rabbi", true, now);
    expect(dueItems(done, 10, "2026-12-14").map((i) => i.id)).not.toContain("w-rabbi");
    expect(dueItems(done, 10, "2026-12-15").map((i) => i.id)).toContain("w-rabbi");
    grade("w-rabbi", true, now); // box 2 → 2 days
    expect(dueItems(done, 10, "2026-12-15").map((i) => i.id)).not.toContain("w-rabbi");
    expect(whenDue("w-rabbi", "2026-12-14")).toBe("In 2 days");
    grade("w-rabbi", false, now);
    expect(dueItems(done, 10, "2026-12-14").map((i) => i.id)).toContain("w-rabbi");
  });
});
