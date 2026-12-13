/**
 * Take in the founder's recordings: npm run voice:accept -- en/lesson-01 [--force]
 * Converts the recordings to small MP3s and locks each one to the script it was made from.
 * Two ways in, which mix:
 *  - lesson.wav: the whole lesson in one AI Studio run [F, 2026-12-14]. It is cut into cards at the pauses,
 *    and each clip's length is checked against its script; if any looks wrong, nothing is accepted (--force overrides).
 *  - cardNN.wav: one card on its own (a retake). It wins over that card's clip from lesson.wav.
 */
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { loadAll, REPO, textVersion } from "./node.js";
import { audioDirFor, cardFile, monoWav, pcmToMp3, readApprovals, readLock, spoken, spokenHash, splitLesson, wavToMp3, writeLock } from "./voice.js";

const key = process.argv[2];
const loaded = loadAll();
const hit = loaded.lessons.find(({ lesson: L }) => `${L.language}/${L.id}` === key);
if (!key || !hit) {
  console.error("Usage: npm run voice:accept -- <lang>/<lesson-id>");
  process.exit(1);
}
const L = hit.lesson;
const ap = readApprovals(loaded.contentDir)[key];
if (!ap || ap.textVersion !== textVersion(L, loaded.ayahs)) {
  console.error(`${key} isn't approved in its current form, so its recordings can't be accepted. Approve it first.`);
  process.exit(1);
}
const dir = audioDirFor(loaded.contentDir, L.language, L.id);
const lock = readLock(dir);
const now = new Date().toISOString();
const voiced = L.cards.map((c, i) => ({ i, text: spoken(c, L) })).filter((v) => v.text);

// The whole lesson in one file: cut it into cards first.
const whole = join(dir, "lesson.wav");
const fromWhole = new Map<number, { pcm: Int16Array; rate: number }>();
if (existsSync(whole)) {
  const { rate, mono } = monoWav(readFileSync(whole));
  const sp = splitLesson(mono, rate, voiced.map((v) => v.text));
  console.log(`lesson.wav: ${(mono.length / rate).toFixed(0)} s, cut into ${sp.clips.length} clip(s) for ${voiced.length} card(s).`);
  sp.secs.forEach((s, j) => console.log(`  card ${voiced[j]!.i + 1}: ${s} s${j ? ` (after a ${sp.gaps[j - 1]} s pause)` : ""}`));
  if (sp.problems.length) {
    console.error(`The cut may be wrong: ${sp.problems.join("; ")}.`);
    if (!process.argv.includes("--force") || sp.clips.length !== voiced.length) {
      console.error("Nothing accepted. Run the whole lesson again in AI Studio (the pauses between cards usually come out clearer), or record the named card(s) on their own as cardNN.wav.");
      process.exit(1);
    }
    console.error("--force: accepting anyway. Listen to each card in the app.");
  }
  sp.clips.forEach((pcm, j) => fromWhole.set(voiced[j]!.i, { pcm, rate }));
}

let accepted = 0;
const missing: number[] = [];
for (const { i, text } of voiced) {
  const wav = join(dir, cardFile(i, "wav"));
  const mp3 = join(dir, cardFile(i));
  const clip = fromWhole.get(i);
  const retake = existsSync(wav);
  if (retake || clip) {
    const out = retake ? wavToMp3(readFileSync(wav)) : pcmToMp3(clip!.pcm, clip!.rate);
    writeFileSync(mp3, out);
    if (retake) unlinkSync(wav);
    lock[cardFile(i)] = { spokenHash: spokenHash(text), acceptedAt: now };
    accepted++;
    console.log(`  card ${i + 1}: ${(out.length / 1024).toFixed(0)} KB${retake ? " (its own recording)" : " (from lesson.wav)"}`);
  } else if (!existsSync(mp3) || lock[cardFile(i)]?.spokenHash !== spokenHash(text)) missing.push(i + 1);
}
writeLock(dir, lock);
// Keep the whole recording, but out of the way, so a later run can't cut it against changed scripts.
if (existsSync(whole)) renameSync(whole, join(dir, "lesson.done.wav"));
console.log(`Accepted ${accepted} recording(s) into ${relative(REPO, dir)}.` + (missing.length ? ` Still to record: card ${missing.join(", ")}.` : " All cards are voiced."));
