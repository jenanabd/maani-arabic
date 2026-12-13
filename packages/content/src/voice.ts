/**
 * Voice-over workflow [F, 2026-12-14]:
 *   1. The founder approves a lesson's content      → npm run approve -- en/lesson-01
 *   2. A copy-paste script sheet is made            → npm run voice:sheet -- en/lesson-01
 *   3. The founder records each card for free in Google AI Studio and saves card01.wav, card02.wav…
 *      into content/audio/en/lesson-01/
 *   4. The recordings are converted and locked      → npm run voice:accept -- en/lesson-01
 * Each recording is locked to the exact script it was made from: if a card's text changes later,
 * its recording is left out (Read text shows instead) and the check says which card to re-record.
 */
import { Mp3Encoder } from "@breezystack/lamejs";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Card, Lesson } from "./schema.js";

/** Grammar terms in Latin letters → how the voice should say them (founder-approved by ear, 2026-12-09). */
export const SAY_TERMS: Record<string, string> = {
  ism: "اِسْم",
  isms: "اِسْم words",
  ḥarf: "حَرْف",
  ḥarfs: "حَرْف words",
  fiʿl: "فِعِل",
  fiʿls: "فِعِل words",
  "al-": "أَلْ",
  nahw: "نَحْو",
  sarf: "صَرْف",
  balāgha: "بَلَاغَة",
  // [F, 2026-12-14] The voice "butchered" the greeting in Latin letters; Arabic script reads it right.
  // On screen it stays "Assalamu alaikum", which every learner can read.
  "Assalamu alaikum": "اَلسَّلَامُ عَلَيْكُمْ",
  "Assalamu Alaikum": "اَلسَّلَامُ عَلَيْكُمْ",
  "assalamu alaikum": "اَلسَّلَامُ عَلَيْكُمْ",
};

const LATIN_ARABIC = /[A-Za-z]*[āīūḥṣḍṭẓʿʾġĀĪŪḤṢḌṬẒ][A-Za-zāīūḥṣḍṭẓʿʾġ'-]*/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const cardFile = (i: number, ext = "mp3") => `card${String(i + 1).padStart(2, "0")}.${ext}`;

/** The words the teacher says on a card: its own voice script, or its reading text with spellings for speech. */
export function spoken(c: Card, L: Pick<Lesson, "say">): string {
  const src = c.voice ?? c.teach ?? "";
  let s = src.replace(/==(.+?)==/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");
  const map = { ...SAY_TERMS, ...(L.say ?? {}) };
  // Longest first, so "al-ḥamdu lillāh" wins over "al-".
  for (const k of Object.keys(map).sort((a, b) => b.length - a.length)) {
    const edge = /^[\p{L}]/u.test(k) ? "(?<![\\p{L}ʿ-])" : "";
    const tail = /[\p{L}]$/u.test(k) ? "(?![\\p{L}ʿ])" : "";
    s = s.replace(new RegExp(edge + escapeRe(k) + tail, "gu"), map[k]!);
  }
  return s.replace(/\s+/g, " ").trim();
}

/** Latin-letter Arabic words left in a voice script (the voice may misread them). */
export const leftoverTransliteration = (s: string) => [...new Set(s.match(LATIN_ARABIC) ?? [])];

export const spokenHash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 10);

// ---------- approvals ----------

export type Approvals = Record<string, { textVersion: string; date: string }>;
const APPROVALS = "approvals.json";

export function readApprovals(contentDir: string): Approvals {
  const p = join(contentDir, APPROVALS);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Approvals) : {};
}

export function writeApproval(contentDir: string, key: string, textVersion: string, date: string) {
  const a = readApprovals(contentDir);
  a[key] = { textVersion, date };
  const sorted = Object.fromEntries(Object.entries(a).sort(([x], [y]) => x.localeCompare(y)));
  writeFileSync(join(contentDir, APPROVALS), JSON.stringify(sorted, null, 2) + "\n");
}

// ---------- recordings ----------

export type VoiceLock = Record<string, { spokenHash: string; acceptedAt: string }>;
export const audioDirFor = (contentDir: string, lang: string, id: string) => join(contentDir, "audio", lang, id);

export function readLock(dir: string): VoiceLock {
  const p = join(dir, "voice-lock.json");
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as VoiceLock) : {};
}

export function writeLock(dir: string, lock: VoiceLock) {
  writeFileSync(join(dir, "voice-lock.json"), JSON.stringify(lock, null, 2) + "\n");
}

/** Recording status per card: "ok" (matches the current script), "stale" (script changed), "missing". */
export function recordingStatus(L: Lesson, dir: string): ("ok" | "stale" | "missing" | "none")[] {
  const lock = readLock(dir);
  return L.cards.map((c, i) => {
    const text = spoken(c, L);
    if (!text) return "none";
    const f = cardFile(i);
    if (!existsSync(join(dir, f)) || !lock[f]) return "missing";
    return lock[f]!.spokenHash === spokenHash(text) ? "ok" : "stale";
  });
}

// ---------- WAV → MP3 ----------

/** Read 16-bit PCM WAV (what AI Studio downloads). */
export function parseWav(buf: Buffer): { channels: number; sampleRate: number; samples: Int16Array } {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let off = 12;
  let fmt: { format: number; channels: number; sampleRate: number; bits: number } | null = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === "fmt ") {
      fmt = { format: buf.readUInt16LE(body), channels: buf.readUInt16LE(body + 2), sampleRate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    } else if (id === "data") {
      if (!fmt) throw new Error("WAV data before its format");
      if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`only 16-bit PCM WAV is supported (got format ${fmt.format}, ${fmt.bits}-bit)`);
      const len = Math.min(size, buf.length - body);
      const samples = new Int16Array(len / 2);
      for (let k = 0; k < samples.length; k++) samples[k] = buf.readInt16LE(body + k * 2);
      return { channels: fmt.channels, sampleRate: fmt.sampleRate, samples };
    }
    off = body + size + (size % 2);
  }
  throw new Error("WAV has no data");
}

/** A WAV as one channel. */
export function monoWav(buf: Buffer): { rate: number; mono: Int16Array } {
  const { channels, sampleRate, samples } = parseWav(buf);
  if (channels === 1) return { rate: sampleRate, mono: samples };
  if (channels !== 2) throw new Error(`${channels} channels not supported`);
  const mono = new Int16Array(samples.length / 2);
  for (let k = 0; k < mono.length; k++) mono[k] = (samples[2 * k]! + samples[2 * k + 1]!) >> 1;
  return { rate: sampleRate, mono };
}

/** Mono MP3 at 64 kbps: clear speech at about 8 KB a second. */
export function wavToMp3(buf: Buffer, kbps = 64): Buffer {
  const { rate, mono } = monoWav(buf);
  return pcmToMp3(mono, rate, kbps);
}

export function pcmToMp3(mono: Int16Array, sampleRate: number, kbps = 64): Buffer {
  const enc = new Mp3Encoder(1, sampleRate, kbps);
  const out: Uint8Array[] = [];
  for (let k = 0; k < mono.length; k += 1152) {
    const chunk = enc.encodeBuffer(mono.subarray(k, k + 1152));
    if (chunk.length) out.push(chunk);
  }
  const end = enc.flush();
  if (end.length) out.push(end);
  return Buffer.concat(out.map((u) => Buffer.from(u)));
}

// ---------- one recording for the whole lesson ----------

/**
 * The whole lesson's script, for one run in AI Studio: the card scripts in order, with Gemini's
 * <long pause> tag between them (a supported tag per Google's speech-generation docs, read 2026-12-14),
 * so the cut points are clearly longer than the pauses between sentences.
 */
export const PAUSE_TAG = "<long pause>";
export const wholeScript = (texts: string[]) => texts.join(`\n\n${PAUSE_TAG}\n\n`);

/** Rough speaking time of a script: Latin letters count 1, Arabic letters 2 (each carries a vowel); marks and spaces 0. */
export function speechWeight(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (/[A-Za-zÀ-ž]/.test(ch)) w += 1;
    else if (/[\u0621-\u064A\u0671-\u06D3]/.test(ch)) w += 2;
  }
  return Math.max(w, 1);
}

export type Split = {
  clips: Int16Array[];
  /** Seconds per clip, and the pause used before each clip after the first. */
  secs: number[];
  gaps: number[];
  /** Why the split may be wrong. Empty means every clip's length fits its script. */
  problems: string[];
};

/**
 * Cut one whole-lesson recording into one clip per card, at the <long pause>s between cards.
 * Normally the n-1 longest pauses stand clearly apart from the pauses between sentences, and those are the cuts.
 * If they don't, it still makes a best guess (long pauses near where the scripts' lengths say each card ends,
 * measured in speaking time) but reports a problem, so nothing is accepted without --force.
 * Last, it checks every clip's share of the speech against its script's share.
 */
export function splitLesson(mono: Int16Array, rate: number, texts: string[]): Split {
  const n = texts.length;
  const F = Math.max(1, Math.round(rate * 0.02)); // 20 ms frames
  const nf = Math.floor(mono.length / F);
  const rms = new Float64Array(nf);
  for (let f = 0; f < nf; f++) {
    let s = 0;
    for (let k = f * F; k < (f + 1) * F; k++) s += mono[k]! * mono[k]!;
    rms[f] = Math.sqrt(s / F);
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const loud = sorted[Math.floor(nf * 0.95)] ?? 0;
  const thr = Math.max(loud * 0.06, 120);
  const quiet = (f: number) => rms[f]! < thr;
  let first = 0;
  while (first < nf && quiet(first)) first++;
  let last = nf - 1;
  while (last > first && quiet(last)) last--;
  const sec = (frames: number) => (frames * F) / rate;
  const problems: string[] = [];
  if (first >= last) return { clips: [], secs: [], gaps: [], problems: ["the recording is silent"] };

  // Speaking time before each frame, so positions ignore the pauses themselves.
  const voicedBefore = new Int32Array(nf + 1);
  for (let f = 0; f < nf; f++) voicedBefore[f + 1] = voicedBefore[f]! + (f >= first && f <= last && !quiet(f) ? 1 : 0);
  const voiced = voicedBefore[last + 1]!;

  // Pauses of at least 0.25 s inside the speech.
  const runs: { a: number; b: number; len: number; pos: number }[] = [];
  for (let f = first; f <= last; ) {
    if (!quiet(f)) { f++; continue; }
    const a = f;
    while (f <= last && quiet(f)) f++;
    if (f - a >= Math.round(0.25 / 0.02)) runs.push({ a, b: f, len: f - a, pos: voicedBefore[a]! / voiced });
  }

  const w = texts.map(speechWeight);
  const total = w.reduce((x, y) => x + y, 0);
  const want: number[] = [];
  for (let j = 0, c = 0; j < n - 1; j++) want.push((c += w[j]!) / total);

  let cuts: typeof runs = [];
  if (n > 1) {
    if (runs.length < n - 1) {
      problems.push(`found only ${runs.length} pause(s) for ${n} cards`);
      return { clips: [], secs: [], gaps: [], problems };
    }
    const byLen = [...runs].sort((x, y) => y.len - x.len);
    const clear = byLen[n - 2]!.len >= 1.4 * (byLen[n - 1]?.len ?? 0);
    if (clear) cuts = byLen.slice(0, n - 1).sort((x, y) => x.a - y.a);
    else problems.push("the pauses between cards aren't clearly longer than the pauses between sentences");
  }
  if (n > 1 && !cuts.length) {
    // Best guess, increasing: long pauses near where each card should end.
    const maxLen = Math.max(...runs.map((r) => r.len));
    const score = (r: (typeof runs)[number], j: number) => r.len / maxLen - 6 * Math.abs(r.pos - want[j]!);
    const R = runs.length;
    const best: number[][] = [];
    const from: number[][] = [];
    for (let j = 0; j < n - 1; j++) {
      best.push(new Array(R).fill(-Infinity));
      from.push(new Array(R).fill(-1));
      let run = -Infinity, arg = -1;
      for (let r = j; r < R; r++) {
        if (j > 0 && best[j - 1]![r - 1]! > run) { run = best[j - 1]![r - 1]!; arg = r - 1; }
        const prev = j === 0 ? 0 : run;
        if (prev === -Infinity) continue;
        best[j]![r] = prev + score(runs[r]!, j);
        from[j]![r] = arg;
      }
    }
    let r = best[n - 2]!.indexOf(Math.max(...best[n - 2]!));
    for (let j = n - 2; j >= 0; j--) { cuts.unshift(runs[r]!); r = from[j]![r]!; }
  }

  const pad = (s: number) => Math.round(s / 0.02);
  const starts = [Math.max(0, first - pad(0.1)), ...cuts.map((c) => Math.max(c.a, c.b - pad(0.15)))];
  const ends = [...cuts.map((c) => Math.min(c.b, c.a + pad(0.3))), Math.min(nf, last + 1 + pad(0.3))];
  const clips = starts.map((s, j) => mono.subarray(s * F, ends[j]! * F));
  const secs = starts.map((s, j) => +sec(ends[j]! - s).toFixed(1));
  const gaps = cuts.map((c) => +sec(c.len).toFixed(1));

  // Each clip's share of the speech should be near its script's share.
  starts.forEach((s, j) => {
    const share = (voicedBefore[ends[j]!]! - voicedBefore[s]!) / voiced;
    const ratio = share / (w[j]! / total);
    if (ratio < 0.6 || ratio > 1.65) problems.push(`card ${j + 1}'s clip looks too ${ratio < 1 ? "short" : "long"} for its script (${secs[j]} s)`);
  });
  return { clips, secs, gaps, problems };
}
