// Teacher voice for the v2 lessons (founder decision 2026-12-09: AI voice via Gemini, made once, reviewed).
// Reuses the Maani backend's own Gemini TTS path (services/gemini-speech.js: request, retries,
// C2PA clean-up, MP3 at 64 kbps), so the pilot sounds like the app's lesson narration.
// The API key is read from ../maani/backend/.env (GEMINI_API_KEY) and never printed.
//
//   node v2/voice.mjs --audition            card 1 in several voices -> v2/audio/audition/
//   node v2/voice.mjs --voice Charon        every card whose script changed since the last run
//   node v2/voice.mjs --voice Charon --only 5 --force    redo one card (numbers start at 1)
//   add  --lesson lessons/en/lesson-02-v2.json --out v2/audio/l2   for another lesson (default: Lesson 1 -> v2/audio)
// Then rebuild the page:  py -3 -I v2/build.py
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND = path.resolve(ROOT, '..', 'maani', 'backend');
const AUDITION = ['Charon', 'Algenib', 'Orus', 'Sulafat', 'Sadaltager', 'Achird'];

if (!process.env.GEMINI_API_KEY) {
  const env = fs.readFileSync(path.join(BACKEND, '.env'), 'utf8');
  const m = env.match(/^\s*GEMINI_API_KEY\s*=\s*(.*)$/m);
  if (m) process.env.GEMINI_API_KEY = m[1].trim().replace(/^['"]|['"]$/g, '');
}
if (!process.env.GEMINI_API_KEY) { console.error('No GEMINI_API_KEY in the environment or the backend .env'); process.exit(1); }

const { synthesizeGeminiMp3, geminiSpeechModel } = await import(pathToFileURL(path.join(BACKEND, 'services', 'gemini-speech.js')).href);

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const voice = opt('--voice', 'Charon');
const only = Number(opt('--only', 0));
const force = args.includes('--force');

const lesson = JSON.parse(fs.readFileSync(path.resolve(ROOT, opt('--lesson', 'lessons/en/lesson-01-v2.json')), 'utf8'));
const cards = lesson.cards;
const OUT = path.resolve(ROOT, opt('--out', 'v2/audio'));
fs.mkdirSync(OUT, { recursive: true });

if (args.includes('--audition')) {
  const dir = path.join(OUT, 'audition');
  fs.mkdirSync(dir, { recursive: true });
  for (const v of AUDITION) {
    const r = await synthesizeGeminiMp3(cards[0].voice, { voice: v });
    fs.writeFileSync(path.join(dir, `${v}.mp3`), r.mp3);
    console.log(`audition ${v}: ${r.seconds.toFixed(1)} s, ${Math.round(r.mp3.length / 1024)} KB`);
  }
  process.exit(0);
}

const manFile = path.join(OUT, 'manifest.json');
const man = fs.existsSync(manFile) ? JSON.parse(fs.readFileSync(manFile, 'utf8')) : {};
for (const [i, c] of cards.entries()) {
  if (!c.voice || (only && only !== i + 1)) continue;
  const name = `c${i}.mp3`;
  const hash = crypto.createHash('sha256').update(`${geminiSpeechModel()}|${voice}|${c.voice}`).digest('hex').slice(0, 16);
  if (!force && man[name] === hash && fs.existsSync(path.join(OUT, name))) continue;
  const r = await synthesizeGeminiMp3(c.voice, { voice });
  fs.writeFileSync(path.join(OUT, name), r.mp3);
  man[name] = hash;
  fs.writeFileSync(manFile, JSON.stringify(man, null, 1));
  console.log(`card ${i + 1}: ${name} ${r.seconds.toFixed(1)} s, ${Math.round(r.mp3.length / 1024)} KB`);
}
