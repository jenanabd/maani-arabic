/**
 * Make the copy-paste voice-over sheet for a lesson: npm run voice:sheet -- en/lesson-01 [--draft]
 * Refuses unless the founder approved this exact content [F, 2026-12-14], except with --draft (a preview, not for recording).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { loadAll, REPO, textVersion } from "./node.js";
import { audioDirFor, cardFile, leftoverTransliteration, readApprovals, recordingStatus, spoken, spokenHash, wholeScript } from "./voice.js";

const key = process.argv[2];
const draft = process.argv.includes("--draft");
const loaded = loadAll();
const hit = loaded.lessons.find(({ lesson: L }) => `${L.language}/${L.id}` === key);
if (!key || !hit) {
  console.error("Usage: npm run voice:sheet -- <lang>/<lesson-id> [--draft]");
  process.exit(1);
}
const L = hit.lesson;
const v = textVersion(L, loaded.ayahs);
const ap = readApprovals(loaded.contentDir)[key];
const approved = ap?.textVersion === v;
if (!approved && !draft) {
  console.error(
    ap ? `${key} changed after its approval on ${ap.date}. Re-approve it first: npm run approve -- ${key}` : `${key} isn't approved yet. The founder approves content before any voice-over is made.`,
  );
  process.exit(1);
}

const adir = audioDirFor(loaded.contentDir, L.language, L.id);
const status = recordingStatus(L, adir);
const rel = relative(REPO, adir).replace(/\\/g, "/");
const lines: string[] = [];
lines.push(`# Voice-over script: ${L.title} (${key})`, "");
lines.push(
  draft && !approved
    ? "> **DRAFT: not approved yet. Don't record from this sheet.** It shows what the script will look like."
    : `Approved ${ap!.date} · content version \`${v}\``,
  "",
);
lines.push(
  "## How to record (Google AI Studio, free)",
  "1. Open [Google AI Studio](https://aistudio.google.com) and choose **Generate speech** (single speaker).",
  "2. Voice: **Charon** (the voice of every Maani Arabic lesson). Keep the same voice for every card.",
  "3. Put this in the **style instructions** box, never in the text box (the model reads text-box instructions aloud):",
  "   `Read in a warm, clear, encouraging teacher's voice, at a calm pace. Pronounce the Arabic words in Arabic.`",
  "4. Paste the **whole lesson** block below into the text box, run it once, listen through, then download it.",
  `5. Save it into \`${rel}/\` as **lesson.wav**.`,
  `6. Then tell Claude the voice for ${key} is in. It runs \`npm run voice:accept -- ${key}\`, which cuts it into cards at the long pauses, checks each piece against its script, and locks each one in.`,
  "7. To redo one card later: paste that card's block alone, record it, and save it with the card's file name (card03.wav…).",
  "",
  "Check by ear: the Arabic words' vowels, that ism / ḥarf / fiʿl sound right, and that it never says “long pause” out loud.",
  "",
);
const texts = L.cards.map((c) => spoken(c, L)).filter((t) => t);
lines.push("## Whole lesson in one go → `lesson.wav`", "", "```text", wholeScript(texts), "```", "");
L.cards.forEach((c, i) => {
  const text = spoken(c, L);
  if (!text) return;
  const left = leftoverTransliteration(text);
  const st = status[i];
  lines.push(`## Card ${i + 1}: ${c.title.replace(/\*/g, "")} → \`${cardFile(i, "wav")}\`${st === "ok" ? " (already recorded ✓)" : st === "stale" ? " (script changed: re-record)" : ""}`);
  if (left.length) lines.push(`> Note for Claude: Latin-letter words the voice may misread: ${left.join(", ")}. Add them to the lesson's \`say\` list.`);
  lines.push("", "```text", text, "```", `<!-- ${spokenHash(text)} -->`, "");
});

const outDir = join(loaded.contentDir, "voice", L.language);
mkdirSync(outDir, { recursive: true });
mkdirSync(adir, { recursive: true });
const out = join(outDir, `${L.id}.md`);
writeFileSync(out, lines.join("\n"));
const todo = status.filter((s) => s === "missing" || s === "stale").length;
console.log(`Wrote ${relative(REPO, out)}: ${todo} card(s) to record${draft && !approved ? " (DRAFT, not for recording)" : ""}.`);
