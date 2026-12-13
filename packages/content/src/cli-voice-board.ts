/**
 * The voice-over tracker page: npm run voice:board
 * One page for the founder: where each lesson is (draft → approved → recorded → in the app),
 * and every card's script with a Copy button for Google AI Studio.
 * Reads the same files as voice:sheet (lessons, approvals.json, voice-lock.json), so it never disagrees with them.
 * Writes content/voice/board.html (gitignored); Claude publishes it as a private artifact.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { loadAll, REPO, textVersion } from "./node.js";
import { audioDirFor, cardFile, leftoverTransliteration, readApprovals, recordingStatus, spoken, spokenHash, wholeScript } from "./voice.js";

const STYLE = "Read in a warm, clear, encouraging teacher's voice, at a calm pace. Pronounce the Arabic words in Arabic.";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
/** Escape, then set Arabic runs in the Arabic font (copying still gives plain text). */
const withArabic = (s: string) =>
  esc(s).replace(/[؀-ۿݐ-ݿࢠ-ࣿ]+(?:\s+[؀-ۿݐ-ݿࢠ-ࣿ]+)*/g, (m) => `<span class="ar" lang="ar" dir="rtl">${m}</span>`);

const loaded = loadAll();
const approvals = readApprovals(loaded.contentDir);
const course = loaded.lessons
  .map(({ lesson: L }) => L)
  .filter((L) => L.course)
  .sort((a, b) => a.course!.stage - b.course!.stage || a.course!.module - b.course!.module || a.course!.lesson - b.course!.lesson || a.language.localeCompare(b.language));

type Step = { label: string; done: boolean; now: boolean };
const rows = course.map((L) => {
  const key = `${L.language}/${L.id}`;
  const v = textVersion(L, loaded.ayahs);
  const ap = approvals[key];
  const approved = ap?.textVersion === v;
  const adir = audioDirFor(loaded.contentDir, L.language, L.id);
  const status = recordingStatus(L, adir);
  const cards = L.cards
    .map((c, i) => {
      const text = spoken(c, L);
      return text ? { n: i + 1, title: c.title.replace(/\*/g, ""), file: cardFile(i, "wav"), text, hash: spokenHash(text), st: status[i]!, left: leftoverTransliteration(text) } : null;
    })
    .filter((x) => x !== null);
  const ok = cards.filter((c) => c.st === "ok").length;
  const all = cards.length > 0 && ok === cards.length;
  const state = !approved ? (ap ? "changed" : "draft") : all ? "live" : "record";
  const steps: Step[] = [
    { label: "Drafted", done: true, now: false },
    { label: approved ? `Approved ${ap!.date}` : ap ? "Changed: re-approve" : "Your approval", done: approved, now: !approved },
    { label: `Recorded ${ok}/${cards.length}`, done: all, now: approved && !all },
    { label: "In the app", done: approved && all, now: false },
  ];
  return { L, key, v, state, steps, cards, ok, rel: relative(REPO, adir).replace(/\\/g, "/") };
});

const NOTE: Record<string, string> = {
  draft: "Draft. Try it in the app, then tell Claude it's approved. Don't record yet.",
  changed: "Changed since you approved it. Check it again, then re-approve before recording.",
  record: "Approved. Record the cards marked “To record”.",
  live: "Every card is recorded and in the app.",
};
const CHIP: Record<string, string> = { missing: "To record", stale: "Script changed: re-record", ok: "Recorded", none: "" };

const now = new Date();
const stamp = now.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const toRecord = rows.filter((r) => r.state === "record").reduce((n, r) => n + r.cards.filter((c) => c.st !== "ok").length, 0);
const waiting = rows.filter((r) => r.state === "draft" || r.state === "changed").length;

const board = rows
  .map(
    (r) => `<a class="row" href="#${esc(r.L.id)}-${r.L.language}">
  <span class="name"><small>Lesson ${r.L.course!.lesson} · ${esc(r.L.language)}</small>${esc(r.L.title)}</span>
  <span class="steps">${r.steps.map((s) => `<span class="st${s.done ? " done" : ""}${s.now ? " now" : ""}">${esc(s.label)}</span>`).join("")}</span>
</a>`,
  )
  .join("\n");

const sections = rows
  .map(
    (r) => `<section class="band lesson" id="${esc(r.L.id)}-${r.L.language}"><div class="wrap">
  <div class="lh">
    <h2>Lesson ${r.L.course!.lesson}: ${esc(r.L.title)}</h2>
    <p class="note ${r.state}">${esc(NOTE[r.state]!)}</p>
    <p class="meta">Save files to <code>${esc(r.rel)}/</code> · content version <code>${esc(r.v)}</code></p>
  </div>
  <div class="whole">
    <div><b>Whole lesson in one go</b> <code class="file">lesson.wav</code>${r.state === "draft" || r.state === "changed" ? ` <span class="chip draft">Draft</span>` : ""}
      <p>${
        r.ok > 0 && r.ok < r.cards.length
          ? `Only needed if you want every card re-recorded in one even voice. Otherwise just record the ${r.cards.length - r.ok} card${r.cards.length - r.ok === 1 ? "" : "s"} marked “To record” below, each on its own.`
          : `All ${r.cards.length} cards, with a <code>&lt;long pause&gt;</code> between them. Keep those tags: the voice pauses there, and Claude cuts the file into cards at those pauses.`
      }</p></div>
    <pre hidden id="w-${esc(r.L.language)}-${esc(r.L.id)}">${esc(wholeScript(r.cards.map((c) => c.text)))}</pre>
    <div class="acts">
      <button type="button" class="copy" data-for="w-${esc(r.L.language)}-${esc(r.L.id)}">Copy whole lesson</button>
      <label class="tick"><input type="checkbox" id="d-${esc(r.L.language)}-${esc(r.L.id)}-whole" data-k="vo:${esc(r.key)}:whole:${spokenHash(wholeScript(r.cards.map((c) => c.text)))}"> Downloaded</label>
    </div>
  </div>
  <p class="meta">Or one card at a time, below. That's also how to redo a single card later: save it as its card file name.</p>
  <ol class="cards">
${r.cards
  .map((c) => {
    const id = `${r.L.language}-${r.L.id}-${c.n}`;
    return `    <li class="card ${c.st}">
      <div class="ch">
        <b>Card ${c.n}</b><span class="t">${esc(c.title)}</span>
        <code class="file">${esc(c.file)}</code>
        ${r.state === "draft" || r.state === "changed" ? `<span class="chip draft">Draft</span>` : `<span class="chip ${c.st}">${esc(CHIP[c.st]!)}</span>`}
      </div>
      <pre id="s-${esc(id)}">${withArabic(c.text)}</pre>
      ${c.left.length ? `<p class="warn">Latin-letter words the voice may misread: ${esc(c.left.join(", "))}. Tell Claude before recording.</p>` : ""}
      <div class="acts">
        <button type="button" class="copy" data-for="s-${esc(id)}">Copy script</button>
        <label class="tick"><input type="checkbox" id="d-${esc(id)}" data-k="vo:${esc(r.key)}:${c.n}:${c.hash}"> Downloaded</label>
      </div>
    </li>`;
  })
  .join("\n")}
  </ol>
</div></section>`,
  )
  .join("\n");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Voice-over tracker</title>
<meta name="claude:search" content="A voice-over tracker for Maani Arabic lessons. It shows each lesson's step from draft to approved to recorded to in the app, and lists every card's narration script with a Copy button for pasting into Google AI Studio. Orange and white, with Arabic set in a Naskh font.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700&family=Scheherazade+New:wght@400;700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121013);--panel:light-dark(#f7f5f2,#1c191d);--ink:light-dark(#16110f,#f4f1f6);--mute:light-dark(#5e5866,#a9a2ac);--line:light-dark(#e6e1dc,#2f2a30);--acc:light-dark(#e86b43,#f37c4a);--onacc:#16110f;--gtext:light-dark(#b94a26,#f6905f);--tint:light-dark(#fdeee7,#2a1d18)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Lexend,"Scheherazade New",system-ui,sans-serif;overflow-x:clip}
.band{padding-block:clamp(24px,4vw,48px);padding-inline:max(5vw,16px)}
.wrap{max-width:1000px;margin:0 auto}
header{background:var(--acc);color:var(--onacc)}
h1{font-size:clamp(32px,6vw,48px);line-height:1.05;margin:0 0 8px;font-weight:700}
header p{margin:0;font-weight:500}
.sum{display:flex;flex-wrap:wrap;gap:12px 28px;margin-top:18px}
.sum b{display:block;font-size:34px;line-height:1}
.rows{display:grid;gap:10px;margin-top:22px}
.row{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;background:var(--bg);color:var(--ink);text-decoration:none;border-radius:16px;padding:14px 16px}
@media(min-width:720px){.row{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);align-items:center}}
.name{font-weight:600}.name small{display:block;font-weight:500;color:var(--mute);font-size:13px}
.steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.st{font-size:13px;line-height:1.25;padding:8px 8px;border-radius:10px;background:var(--panel);color:var(--mute);text-align:center}
.st.done{background:var(--tint);color:var(--gtext);font-weight:600}
.st.now{background:var(--acc);color:var(--onacc);font-weight:600}
h2{font-size:clamp(24px,3.4vw,32px);line-height:1.1;margin:0 0 6px}
.how ol{margin:10px 0 0;padding-inline-start:22px}.how li{margin:6px 0}
.style{display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:var(--panel);border-radius:14px;padding:12px 14px;margin-top:10px}
.style q{flex:1 1 260px;font-style:italic}
.lesson{border-top:1px solid var(--line)}
.note{font-weight:600;margin:4px 0}.note.draft,.note.changed{color:var(--gtext)}
.meta{color:var(--mute);font-size:14px;margin:4px 0 0}
code{font-size:.9em;overflow-wrap:anywhere}
.whole{background:var(--tint);border-radius:16px;padding:14px 16px;margin-top:18px}.whole p{margin:6px 0 10px}
.cards{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:14px}
.card{background:var(--panel);border-radius:16px;padding:14px 16px}
.card.ok{opacity:.75}
.ch{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline}
.ch .t{font-weight:500}.file{color:var(--mute)}
.chip{margin-inline-start:auto;font-size:13px;font-weight:600;border-radius:999px;padding:2px 10px;background:var(--bg)}
.chip.missing,.chip.stale{background:var(--acc);color:var(--onacc)}.chip.draft{color:var(--gtext)}.chip.ok{color:var(--mute)}
pre{white-space:pre-wrap;font:inherit;font-size:17px;line-height:1.7;margin:10px 0;background:var(--bg);border-radius:12px;padding:12px 14px;border:1px solid var(--line)}
.ar{font-family:"Scheherazade New",serif;font-size:1.4em;line-height:1.3;unicode-bidi:isolate}
.warn{color:var(--gtext);font-size:14px;margin:0 0 8px}
.acts{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
button{font:inherit;font-weight:600;min-height:44px;padding:0 18px;border-radius:12px;border:0;background:var(--acc);color:var(--onacc);cursor:pointer}
button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.tick{display:flex;gap:8px;align-items:center;min-height:44px;color:var(--mute)}.tick input{width:22px;height:22px;accent-color:var(--acc)}
footer{color:var(--mute);font-size:14px}
@media(prefers-reduced-motion:no-preference){.row{transition:transform .15s}.row:hover{transform:translateY(-1px)}}
</style>
</head>
<body>
<header class="band"><div class="wrap">
  <h1>Voice-over tracker</h1>
  <p>Maani Arabic · from the repo, ${esc(stamp)}</p>
  <div class="sum"><span><b>${rows.length}</b>lesson${rows.length === 1 ? "" : "s"} drafted</span><span><b>${waiting}</b>waiting for your approval</span><span><b>${toRecord}</b>card${toRecord === 1 ? "" : "s"} to record</span></div>
  <div class="rows">
${board}
  </div>
</div></header>

<section class="band how"><div class="wrap">
  <h2>How to record, in Google AI Studio (free)</h2>
  <ol>
    <li>Open <a href="https://aistudio.google.com">aistudio.google.com</a> and choose <b>Generate speech</b>, single speaker.</li>
    <li>Voice: <b>Charon</b>, for every card of every lesson.</li>
    <li>Put this in the <b>style instructions</b> box, never in the text box (the model reads text-box instructions aloud):
      <div class="style"><q id="style">${esc(STYLE)}</q><button type="button" class="copy" data-for="style">Copy style</button></div></li>
    <li>Press <b>Copy whole lesson</b>, paste it into the text box, run it once, listen through, download.</li>
    <li>Save the download as <b>lesson.wav</b> in the lesson's folder (shown with each lesson below).</li>
    <li>Tell Claude the lesson's voice is in. Claude cuts it into cards at the long pauses, checks each piece against its script, and locks it in. If the pauses aren't clear, nothing is taken in, and you run it again.</li>
    <li>To redo one card: copy that card alone, record it, and save it as its file name (card03.wav…).</li>
  </ol>
  <p class="meta">Listen for the Arabic words' vowels, and that it never says “long pause” out loud. “Downloaded” ticks stay in this browser only, and reset when a script changes.</p>
</div></section>

${sections}

<footer class="band"><div class="wrap">Made by <code>npm run voice:board</code>. Claude refreshes this page after each change; the repo is the record.</div></footer>
<script>
{
  for (const b of document.querySelectorAll("button.copy")) {
    b.addEventListener("click", async () => {
      const el = document.getElementById(b.dataset.for);
      const text = el ? el.textContent : "";
      const label = b.textContent;
      try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; }
      catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = "Selected: press Ctrl+C"; }
      setTimeout(() => { b.textContent = label; }, 1600);
    });
  }
  for (const c of document.querySelectorAll(".tick input")) {
    try { c.checked = localStorage.getItem(c.dataset.k) === "1"; } catch {}
    c.addEventListener("change", () => { try { c.checked ? localStorage.setItem(c.dataset.k, "1") : localStorage.removeItem(c.dataset.k); } catch {} });
  }
}
</script>
</body>
</html>
`;

const outDir = join(loaded.contentDir, "voice");
mkdirSync(outDir, { recursive: true });
const out = join(outDir, "board.html");
writeFileSync(out, html);
console.log(`Wrote ${relative(REPO, out)}: ${rows.length} lesson(s), ${waiting} waiting for approval, ${toRecord} card(s) to record.`);
