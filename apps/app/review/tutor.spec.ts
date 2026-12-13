/**
 * The AI tutor sheet with a stand-in for the host's `sample` capability (the real one only exists on claude.ai).
 * Checks the button appears only when the host offers it, that a suggestion streams an answer, and what the tutor is told.
 */
import { expect, test } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "..", "review-results", "tutor");

test("tutor on a small phone", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, colorScheme: "light" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.stack));
  page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
  await page.addInitScript(() => {
    localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true, soundEffects: false, haptics: false }));
    const w = window as unknown as { claude: unknown; __asked: unknown[] };
    w.__asked = [];
    w.claude = {
      use: async (name: string) =>
        name === "sample"
          ? async (input: unknown, opts: { onText?: (x: { text: string }) => void }) => {
              w.__asked.push(input);
              await new Promise((r) => setTimeout(r, 150));
              opts.onText?.({ text: "A naming word, an ism, names a person, a thing, a place or an idea." });
              await new Promise((r) => setTimeout(r, 150));
              return { text: "A naming word, an ism, names a person, a thing, a place or an idea. In رَبِّ, *Lord*, the word names Allah. Try asking yourself: does this word name something?" };
            }
          : null,
    };
  });
  await page.goto("/");
  await page.locator(".lsn", { hasText: "Words that name things" }).click();
  await page.getByRole("button", { name: /Continue/ }).click();
  await expect(page.locator(".askbtn")).toBeVisible();
  await page.screenshot({ path: join(OUT, "1-card-with-button.png"), fullPage: true });
  await page.locator(".askbtn").click();
  await page.screenshot({ path: join(OUT, "2-sheet.png") });
  await page.locator(".chip").first().click();
  await expect(page.locator(".tua")).toContainText("Try asking yourself");
  await page.screenshot({ path: join(OUT, "3-answer.png") });
  const asked = await page.evaluate(() => (window as unknown as { __asked: unknown[] }).__asked);
  writeFileSync(join(OUT, "prompt.json"), JSON.stringify(asked, null, 2));
  await ctx.close();
});

test("no tutor button without the host", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true })));
  await page.goto("/");
  await page.locator(".lsn", { hasText: "Words that name things" }).click();
  await expect(page.locator(".askbtn")).toHaveCount(0);
});
