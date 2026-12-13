/** Shared by the lesson checks (e2e/) and the persona walkthroughs (review/): load lessons and answer cards like a learner. */
import type { BundledLesson, Card, Manifest } from "@maani-arabic/content";
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const PUB = join(import.meta.dirname, "..", "public", "content", "en");
export const manifest = JSON.parse(readFileSync(join(PUB, "index.json"), "utf8")) as Manifest;
export const load = (id: string) => JSON.parse(readFileSync(join(PUB, "lessons", `${id}.json`), "utf8")) as BundledLesson;

export const ok = (q: { options: { ok: boolean }[] }) => q.options.findIndex((o) => o.ok);
export const go = (p: Page) => p.locator(".nav .go");

/**
 * Words inside running text must stay inline: a stray rule like ".key span{display:block}" once tore
 * "al-ḥamdu" out of the prayer line. Returns the text of any inline-text element shown as a block.
 */
export async function brokenInline(p: Page) {
  return p.evaluate(() =>
    [...document.querySelectorAll(".screen p :is(.nw, .ar.run, .hl, b, i)")]
      .filter((e) => getComputedStyle(e).display === "block")
      .map((e) => e.textContent ?? ""),
  );
}

/** Sideways scroll of the page: must always be 0. */
export async function sideways(p: Page) {
  return p.evaluate(() =>
    Math.max(...[document.documentElement, document.querySelector(".screen")].map((e) => (e ? e.scrollWidth - e.clientWidth : 0))),
  );
}

/**
 * After answering, the newest feedback (takeaway, or else the last feedback line) must be on screen without the
 * learner scrolling: the player scrolls it into view. Returns how many px of it are hidden (0 = fully visible).
 */
export async function feedbackHidden(p: Page) {
  return p.locator(".screen").evaluate((el) => {
    const all = [...el.querySelectorAll(".key, .fb, .pop, .big")];
    const last = all.at(-1);
    if (!last) return 0;
    const s = el.getBoundingClientRect();
    const r = last.getBoundingClientRect();
    // Taller than the screen: its start must show. Otherwise all of it.
    return Math.round(r.height > s.height ? Math.max(0, s.top - r.top, r.top - s.bottom) : Math.max(0, r.bottom - s.bottom, s.top - r.top));
  });
}

export async function solve(p: Page, c: Card) {
  const opts = p.locator(".screen .opt");
  switch (c.type) {
    case "tiles":
      for (let k = 0; k < c.tiles.length; k++) await p.locator(".tile").nth(k).click();
      break;
    case "build":
    case "split":
    case "compare":
      await p.locator(".screen .act").click();
      break;
    case "tap":
      for (const k of c.targets) await p.locator(".aw .w").nth(k).click();
      break;
    case "quiz":
      for (const cls of await opts.evaluateAll((bs) => bs.map((b) => b.className))) expect(cls).not.toMatch(/r-(ism|harf|fiil)/);
      await opts.nth(ok(c)).click();
      break;
    case "sort":
      for (let k = 0; k < c.items.length; k++) {
        await p.locator(`.screen .opt[data-b="${c.items[k]!.ans}"]`).click();
        if (k < c.items.length - 1) await p.locator(".screen .big .act").click();
      }
      break;
    case "challenge":
      for (let k = 0; k < c.qs.length; k++) {
        for (const cls of await opts.evaluateAll((bs) => bs.map((b) => b.className))) expect(cls).not.toMatch(/r-(ism|harf|fiil)/);
        await opts.nth(ok(c.qs[k]!)).click();
        if (k < c.qs.length - 1) await p.getByRole("button", { name: "Next question" }).click();
      }
      break;
    case "fill":
      await opts.nth(ok(c)).click();
      break;
    case "match":
      for (let k = 0; k < c.pairs.length; k++) {
        await p.locator(`.ma[data-k="${k}"]`).click();
        await p.locator(`.mb[data-k="${k}"]`).click();
      }
      break;
    case "order":
      for (let k = 0; k < c.words.length; k++) await p.locator(`.tok[data-k="${k}"]`).click();
      break;
    case "pattern":
      for (let k = 0; k < c.letters.length; k++) if (c.letters[k]!.root) await p.locator(`.let[data-k="${k}"]`).click();
      break;
    case "missing":
      for (let k = 0; k < c.tokens.length; k++) if (!c.tokens[k]!.from) await p.locator(`.etok[data-k="${k}"]`).click();
      break;
    case "spot":
      for (let k = 0; k < c.words.length; k++) await p.locator(`.spotw[data-k="${k}"]`).click();
      break;
    case "intro":
    case "done":
      break;
  }
}

