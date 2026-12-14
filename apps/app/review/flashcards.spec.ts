/**
 * Daily review and the word bank, as a learner who has finished Lessons 1-4: the home card, a flashcard before and
 * after it opens, the end of the review, and both word bank tabs. Screenshots go to review-results/flashcards/.
 */
import { expect, test } from "@playwright/test";
import { join } from "node:path";
import { manifest } from "../e2e/walk";

const OUT = join(import.meta.dirname, "..", "review-results", "flashcards");

for (const [name, vp, scheme] of [
  ["phone-light", { width: 360, height: 640 }, "light"],
  ["laptop-dark", { width: 1280, height: 800 }, "dark"],
] as const) {
  test(`flashcards ${name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e.stack)));
    const progress: Record<string, unknown> = {};
    for (const e of manifest.lessons.filter((l) => l.course && l.course.lesson <= 4))
      progress[`en/${e.id}`] = { contentVersion: e.contentVersion, state: { i: 0, a: {} }, status: "completed", bestScore: { right: 3, total: 3 } };
    await page.addInitScript((p) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true, soundEffects: false, haptics: false }));
      localStorage.setItem("maani-ar:progress", JSON.stringify(p));
    }, progress);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const rev = page.locator(".rev");
    await expect(rev).toContainText("8 cards due");
    await expect(page.locator(".tabbar .badge")).toHaveText("8");
    await rev.screenshot({ path: join(OUT, `home-card-${name}.png`) });

    await page.getByRole("button", { name: /Review 8 cards/ }).click();
    await expect(page.locator(".count")).toHaveText("1 of 8");
    await page.screenshot({ path: join(OUT, `front-${name}.png`) });
    await page.getByRole("button", { name: "Show the answer" }).click();
    await expect(page.locator(".fcb")).toBeVisible();
    await page.screenshot({ path: join(OUT, `back-${name}.png`) });

    // "Not yet" on the first card brings it back once at the end: 9 steps in all.
    await page.getByRole("button", { name: "Not yet" }).click();
    for (let k = 0; k < 8; k++) {
      await page.locator(".nav .go").click(); // Show the answer
      await page.getByRole("button", { name: "I knew it" }).click();
    }
    await expect(page.locator("h2")).toHaveText("Review done");
    await expect(page.locator(".rvend")).toContainText("You knew 7 of 8");
    await page.screenshot({ path: join(OUT, `done-${name}.png`) });

    await page.locator(".nav .go").click(); // Back to the path
    await expect(rev).toContainText("All done for today");
    await expect(page.locator(".schip")).toContainText("1"); // the review counted for today

    await page.locator(".tabbar button", { hasText: "Review" }).click();
    await expect(page.locator(".rv h2")).toHaveText("All caught up");
    await expect(page.locator(".wb li")).toHaveCount(8);
    await page.screenshot({ path: join(OUT, `bank-${name}.png`), fullPage: true });
    await page.getByRole("tab", { name: "Key takeaways" }).click();
    await expect(page.locator(".tk")).toHaveCount(4);
    await page.screenshot({ path: join(OUT, `takeaways-${name}.png`), fullPage: true });
    expect(errors).toEqual([]);
    await ctx.close();
  });
}
