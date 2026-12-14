/**
 * Persona walkthroughs [F, 2026-12-14]: before a lesson goes to the founder, Claude walks it as different learners,
 * looks at every screen, and fixes what it finds. Run: npm run review   (one lesson: LESSON=lesson-01 npm run review)
 *
 * Output, per persona and lesson, in apps/app/review-results/:
 *   <persona>/<lesson>/card-NN.png   one sheet per card: before answering (whole card), after a wrong try, after answering (as seen)
 *   <lesson>-text.md                 every word the learner can see or hear, card by card, for the wording review
 *
 * What to look for (the founder's feedback so far; add to it as it grows):
 *  1. A word mentioned as a word ("is", "of", li-) is in quotes and orange: “==is==”.
 *  2. Every takeaway passes "so what?": it says why it matters to the learner (salah, reading without a translation), not just a fact.
 *  3. Read mode carries the full explanation: nothing the voice says is missing from the text.
 *  4. A new term is explained in plain words the first time, next to its meaning.
 *  5. Titles are familiar, everyday words.
 *  6. No coloured side-bars or shadows on boxes; no colour hints on quiz options before an answer.
 *  7. After an answer the feedback is in view; nothing scrolls sideways.
 *  8. Arabic shows with all its vowel marks; ḥ ā ʿ draw correctly.
 *  9. Amina (new to Arabic) is never left wondering what something means.
 *  10. Open every card's sheet, the done card too (a broken prayer line on the done card was missed once).
 */
import type { BundledLesson, Card } from "@maani-arabic/content";
import { test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { go, load, manifest, solve } from "../e2e/walk";

type Persona = { id: string; who: string; viewport: { width: number; height: number }; scheme: "light" | "dark"; mode: "read" | "listen"; wrongFirst: boolean };

const PERSONAS: Persona[] = [
  { id: "amina", who: "New to Arabic script. Small phone, light theme, Read mode. Tries a wrong answer first.", viewport: { width: 360, height: 640 }, scheme: "light", mode: "read", wrongFirst: true },
  { id: "yusuf", who: "Loves reading every word. Laptop, dark theme, Read mode.", viewport: { width: 1280, height: 800 }, scheme: "dark", mode: "read", wrongFirst: false },
  { id: "sara", who: "Listens on the bus. Phone, dark theme, Listen mode (cards without a recording show the text).", viewport: { width: 390, height: 844 }, scheme: "dark", mode: "listen", wrongFirst: false },
];

const OUT = join(import.meta.dirname, "..", "review-results");
const only = process.env.LESSON;
const lessons = manifest.lessons.filter((e) => (only ? e.id === only : e.course));

/** A wrong first try, where the card type has one. Returns false if there is nothing wrong to try. */
async function tryWrong(p: Page, c: Card): Promise<boolean> {
  const opts = p.locator(".screen .opt");
  switch (c.type) {
    case "tap": {
      const k = [...Array(20).keys()].find((x) => !c.targets.includes(x));
      if (k === undefined || (await p.locator(".aw .w").count()) <= k) return false;
      await p.locator(".aw .w").nth(k).click();
      return true;
    }
    case "quiz":
    case "fill":
      await opts.nth(c.options.findIndex((o) => !o.ok)).click();
      return true;
    case "challenge":
      await opts.nth(c.qs[0]!.options.findIndex((o) => !o.ok)).click();
      return true;
    case "sort": {
      const wrong = (c.buckets ?? [["ism"], ["harf"]]).map((b) => b[0]).find((b) => b !== c.items[0]!.ans)!;
      await p.locator(`.screen .opt[data-b="${wrong}"]`).click();
      return true;
    }
    case "missing": {
      const k = c.tokens.findIndex((t) => t.from);
      if (k < 0) return false;
      await p.locator(`.etok[data-k="${k}"]`).click();
      return true;
    }
    case "pattern": {
      const k = c.letters.findIndex((l) => !l.root);
      if (k < 0) return false;
      await p.locator(`.let[data-k="${k}"]`).click();
      return true;
    }
    case "order":
      if (c.words.length < 2) return false;
      await p.locator(`.tok[data-k="1"]`).click();
      return true;
    default:
      return false;
  }
}

/** Finish a card after a wrong try (a sort item can't be re-picked, so carry on from the next one). */
async function finish(p: Page, c: Card) {
  if (c.type !== "sort") return solve(p, c);
  for (let k = 0; k < c.items.length; k++) {
    if (k > 0) await p.locator(`.screen .opt[data-b="${c.items[k]!.ans}"]`).click();
    if (k < c.items.length - 1) await p.locator(".screen .big .act").click();
  }
}

/** The whole card, as if the screen were tall enough (Read mode can scroll). */
async function wholeCard(p: Page): Promise<Buffer> {
  await p.addStyleTag({ content: "html,body{overflow:visible!important;height:auto!important}.app{height:auto!important}.screen{overflow:visible!important;flex:none!important}", });
  const vw = p.viewportSize()!.width;
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  const shot = await p.screenshot(vw > 600 ? { fullPage: true, clip: { x: (vw - 860) / 2, y: 0, width: 860, height: h } } : { fullPage: true });
  await p.evaluate(() => document.querySelectorAll("style").forEach((s) => s.textContent?.includes(".screen{overflow:visible") && s.remove()));
  return shot;
}

async function sheet(p: Page, file: string, title: string, shots: { label: string; png: Buffer }[]) {
  // Phones side by side; a laptop screen is too wide for that, so its shots stack, cropped to the lesson column.
  const wide = p.viewportSize()!.width > 600;
  const w = wide ? 860 : Math.min(420, p.viewportSize()!.width);
  const html = `<body style="margin:0;background:#ddd;font:15px system-ui;padding:12px">
    <div style="font-weight:600;margin-bottom:8px">${title.replace(/</g, "&lt;")}</div>
    <div style="display:flex;flex-direction:${wide ? "column" : "row"};gap:12px;align-items:flex-start">${shots
      .map((s) => `<figure style="margin:0;width:${w}px"><figcaption style="margin-bottom:4px">${s.label}</figcaption><img style="width:100%;border:1px solid #999" src="data:image/png;base64,${s.png.toString("base64")}"></figure>`)
      .join("")}</div></body>`;
  const sp = await p.context().newPage();
  await sp.setViewportSize({ width: wide ? w + 24 : shots.length * (w + 12) + 24, height: 600 });
  await sp.setContent(html);
  await sp.screenshot({ path: file, fullPage: true });
  await sp.close();
}

/** Every word the learner can see or hear, for the wording review. */
function textDump(L: BundledLesson): string {
  const out = [`# ${L.title} (${L.id}) — what the learner reads`, "", `Hook: ${L.hook ?? ""}`, ""];
  L.cards.forEach((c, i) => {
    const x = c as Record<string, unknown>;
    out.push(`## Card ${i + 1} · ${c.type} · ${c.title}`);
    for (const k of ["teach", "calm", "prompt", "q", "reveal", "takeaway", "body", "prayer", "next", "label", "button"]) if (typeof x[k] === "string") out.push(`- **${k}:** ${x[k]}`);
    const lists: [string, unknown][] = [["options", x.options], ["items", x.items], ["qs", x.qs], ["tokens", x.tokens], ["words", x.words], ["pairs", x.pairs]];
    for (const [k, v] of lists) if (Array.isArray(v)) out.push(`- **${k}:** ${JSON.stringify(v)}`);
    if (x.first || x.second) out.push(`- **compare:** ${JSON.stringify({ first: x.first, second: x.second })}`);
    out.push("");
  });
  return out.join("\n");
}

for (const persona of PERSONAS) {
  for (const entry of lessons) {
    test(`${persona.id} · ${entry.id}`, async ({ browser }) => {
      const L = load(entry.id);
      const dir = join(OUT, persona.id, entry.id);
      mkdirSync(dir, { recursive: true });
      if (persona.id === PERSONAS[0]!.id) writeFileSync(join(OUT, `${entry.id}-text.md`), textDump(L));
      const ctx = await browser.newContext({ viewport: persona.viewport, colorScheme: persona.scheme, hasTouch: persona.viewport.width < 600 });
      const p = await ctx.newPage();
      await p.addInitScript((mode) => localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: mode, modeChosen: true, soundEffects: false, haptics: false })), persona.mode);
      await p.goto("/#/learn");
      await p.locator(".lsn", { hasText: L.title }).click();
      for (let i = 0; i < L.cards.length; i++) {
        const c = L.cards[i]!;
        await p.locator(".screen h2").first().waitFor();
        const shots = [{ label: "Before answering (whole card)", png: await wholeCard(p) }];
        const seen = async () => {
          const vw = persona.viewport.width;
          return vw > 600 ? p.screenshot({ clip: { x: Math.max(0, (vw - 860) / 2), y: 0, width: Math.min(860, vw), height: persona.viewport.height } }) : p.screenshot();
        };
        if (c.type !== "done") {
          const wrong = persona.wrongFirst && (await tryWrong(p, c));
          if (wrong) {
            await p.waitForTimeout(500);
            shots.push({ label: "After a wrong try (as seen)", png: await seen() });
            await finish(p, c);
          } else await solve(p, c);
          await p.waitForTimeout(700);
          shots.push({ label: "After answering (as seen)", png: await seen() });
        }
        await sheet(p, join(dir, `card-${String(i + 1).padStart(2, "0")}.png`), `${persona.id}: ${persona.who} · ${L.title} · card ${i + 1}/${L.cards.length} (${c.type})`, shots);
        if (c.type !== "done") await go(p).click();
      }
      await ctx.close();
    });
  }
}
