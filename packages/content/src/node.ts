/** Node-only helpers: read content/ from disk, check it, and bundle it for the app. */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkAyahs, checkLesson, type Issue } from "./check.js";
import { AUTHORING_FIELDS, type Ayahs, type Lesson } from "./schema.js";
import type { BundledLesson, Manifest } from "./bundle-types.js";
import { audioDirFor, cardFile, readApprovals, recordingStatus } from "./voice.js";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const CONTENT = join(REPO, "content");

const readJson = (p: string): unknown => JSON.parse(readFileSync(p, "utf8"));
const hash = (s: string | Buffer, n = 10) => createHash("sha256").update(s).digest("hex").slice(0, n);

export type Loaded = { ayahs: Ayahs; lessons: { file: string; lesson: Lesson }[]; issues: Issue[]; contentDir: string };

export function loadAll(contentDir = CONTENT): Loaded {
  const issues: Issue[] = [];
  const a = checkAyahs(readJson(join(contentDir, "ayahs.json")));
  issues.push(...a.issues);
  const ayahs = a.ayahs ?? {};
  const lessons: Loaded["lessons"] = [];
  const ids = new Map<string, string>();
  for (const lang of readdirSync(contentDir, { withFileTypes: true })) {
    if (!lang.isDirectory()) continue;
    for (const f of readdirSync(join(contentDir, lang.name)).filter((x) => x.endsWith(".json")).sort()) {
      const file = `${lang.name}/${f}`;
      let raw: unknown;
      try {
        raw = readJson(join(contentDir, file));
      } catch (e) {
        issues.push({ level: "error", file, where: "", msg: `not valid JSON: ${(e as Error).message}` });
        continue;
      }
      const r = checkLesson(raw, file, ayahs);
      issues.push(...r.issues);
      if (!r.lesson) continue;
      if (r.lesson.language !== lang.name)
        issues.push({ level: "error", file, where: "language", msg: `is "${r.lesson.language}" but the file is in ${lang.name}/` });
      if (`${r.lesson.id}.json` !== f) issues.push({ level: "error", file, where: "id", msg: `id "${r.lesson.id}" must match the file name` });
      const key = `${r.lesson.language}/${r.lesson.id}`;
      if (ids.has(key)) issues.push({ level: "error", file, where: "id", msg: `same id as ${ids.get(key)}` });
      ids.set(key, file);
      lessons.push({ file, lesson: r.lesson });
    }
  }
  // Approval [F]: voice is made only from approved content. Say when content changed after approval,
  // and which recordings no longer match their card's script.
  const approvals = readApprovals(contentDir);
  for (const { file, lesson: L } of lessons) {
    const key = `${L.language}/${L.id}`;
    const ap = approvals[key];
    if (ap && ap.textVersion !== textVersion(L, ayahs))
      issues.push({ level: "warn", file, where: "approval", msg: `changed since it was approved on ${ap.date}; re-approve before recording` });
    if (!L.audioDir) {
      recordingStatus(L, audioDirFor(contentDir, L.language, L.id)).forEach((s, i) => {
        if (s === "stale")
          issues.push({ level: "warn", file, where: `cards[${i}]`, msg: `the recording ${cardFile(i)} is for an older script; re-record it (Read text shows meanwhile)` });
      });
    }
  }
  return { ayahs, lessons, issues, contentDir };
}

/** Hash of everything the learner reads (no audio). Approvals are tied to it. */
export function textVersion(L: Lesson, ayahs: Ayahs): string {
  const used = Object.fromEntries(
    [...new Set(L.cards.flatMap((c) => (c.type === "tap" || c.type === "missing" ? [c.ayah] : c.type === "order" && c.ayah ? [c.ayah] : [])))].map((k) => [k, ayahs[k]]),
  );
  return hash(JSON.stringify({ ...strip(L), ayahs: used }));
}

function strip<T>(x: T): T {
  if (Array.isArray(x)) return x.map(strip) as T;
  if (x && typeof x === "object")
    return Object.fromEntries(
      Object.entries(x)
        .filter(([k]) => !(AUTHORING_FIELDS as readonly string[]).includes(k) && k !== "audioDir")
        .map(([k, v]) => [k, strip(v)]),
    ) as T;
  return x;
}

const courseKey = (l: Lesson) => (l.course ? [l.course.stage, l.course.module, l.course.lesson] : [99, 0, 0]);

/** Write the app's content bundle: one manifest per language, one file per lesson, audio named by content hash. */
export function bundle(loaded: Loaded, outDir: string): Manifest[] {
  rmSync(outDir, { recursive: true, force: true });
  const byLang = new Map<string, Lesson[]>();
  for (const { lesson } of loaded.lessons) byLang.set(lesson.language, [...(byLang.get(lesson.language) ?? []), lesson]);
  const manifests: Manifest[] = [];
  for (const [lang, ls] of byLang) {
    ls.sort((a, b) => {
      const x = courseKey(a), y = courseKey(b);
      return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]! || a.id.localeCompare(b.id);
    });
    const dir = join(outDir, lang);
    mkdirSync(join(dir, "lessons"), { recursive: true });
    const entries: Manifest["lessons"] = [];
    for (const L of ls) {
      const clean = strip(L);
      const ayahs = Object.fromEntries(
        [...new Set(L.cards.flatMap((c) => (c.type === "tap" || c.type === "missing" ? [c.ayah] : c.type === "order" && c.ayah ? [c.ayah] : [])))].map((k) => [k, loaded.ayahs[k]!]),
      );
      const audio: Record<string, string> = {};
      const copy = (src: string, i: number) => {
        const name = `c${i}.${hash(readFileSync(src), 8)}.mp3`;
        mkdirSync(join(dir, "audio", L.id), { recursive: true });
        copyFileSync(src, join(dir, "audio", L.id, name));
        audio[i] = `audio/${L.id}/${name}`;
      };
      if (!L.audioDir) {
        // Recordings from the founder (AI Studio), only where they match the card's current script.
        const adir = audioDirFor(loaded.contentDir, L.language, L.id);
        recordingStatus(L, adir).forEach((s, i) => {
          if (s === "ok") copy(join(adir, cardFile(i)), i);
        });
      } else {
        L.cards.forEach((_, i) => {
          const src = join(REPO, L.audioDir!, `c${i}.mp3`);
          if (existsSync(src)) copy(src, i);
        });
      }
      const body = { ...clean, ayahs, audio };
      const version = hash(JSON.stringify(body));
      const out: BundledLesson = { ...body, contentVersion: version };
      writeFileSync(join(dir, "lessons", `${L.id}.json`), JSON.stringify(out));
      entries.push({ id: L.id, title: L.title, course: L.course, minutes: L.minutes, cards: L.cards.length, contentVersion: version });
    }
    const m: Manifest = { language: lang, lessons: entries };
    writeFileSync(join(dir, "index.json"), JSON.stringify(m, null, 1));
    manifests.push(m);
  }
  return manifests;
}

export function report(issues: Issue[]): { errors: number; warnings: number; text: string } {
  const lines = issues.map((i) => `${i.level === "error" ? "ERROR" : "warn "}  ${i.file}  ${i.where}: ${i.msg}`);
  const errors = issues.filter((i) => i.level === "error").length;
  return { errors, warnings: issues.length - errors, text: lines.join("\n") };
}
