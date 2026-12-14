import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { STAGE1_MODULES, STAGES } from "../src/lib/course";
import { bundledLessons } from "./lessons";

const syllabus = readFileSync(join(import.meta.dirname, "..", "..", "..", "syllabus.md"), "utf8");

it("the course map matches syllabus.md: 6 stages, Stage 1 in 20 modules and 95 lessons", () => {
  expect(STAGES.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6]);
  const total = STAGE1_MODULES.reduce((n, m) => n + m.lessons, 0);
  expect(syllabus).toContain(`**Stage 1 in numbers:** ${STAGE1_MODULES.length} modules, ${total} lessons`);
  for (const s of STAGES.slice(1)) expect(s.topics.length, `stage ${s.n}`).toBeGreaterThan(0);
});

it("every course lesson sits in a module the map knows", () => {
  for (const L of bundledLessons().filter((l) => l.course)) expect(STAGE1_MODULES.map((m) => m.n), L.id).toContain(L.course!.module);
});
