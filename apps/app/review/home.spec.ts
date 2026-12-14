/**
 * The path screen, as a new learner and as one who has finished Lessons 1-4 today:
 * next lesson, gentle streak, salah meter. Screenshots go to review-results/home/.
 */
import { test } from "@playwright/test";
import { join } from "node:path";
import { manifest } from "../e2e/walk";

const OUT = join(import.meta.dirname, "..", "review-results", "home");
const pad = (n: number) => String(n).padStart(2, "0");
const day = (back: number) => {
  const d = new Date();
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

for (const [name, vp, scheme] of [
  ["phone-light", { width: 360, height: 640 }, "light"],
  ["laptop-dark", { width: 1280, height: 800 }, "dark"],
] as const) {
  for (const who of ["new", "after-4"] as const) {
    test(`home ${who} ${name}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme });
      const page = await ctx.newPage();
      const progress: Record<string, unknown> = {};
      if (who === "after-4")
        for (const e of manifest.lessons.filter((l) => l.course && l.course.lesson <= 4))
          progress[`en/${e.id}`] = { contentVersion: e.contentVersion, state: { i: 0, a: {} }, status: "completed", bestScore: { right: 3, total: 3 } };
      const days = who === "after-4" ? [day(2), day(1), day(0)] : [];
      await page.addInitScript(
        ([p, d]) => {
          localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true }));
          localStorage.setItem("maani-ar:progress", JSON.stringify(p));
          localStorage.setItem("maani-ar:days", JSON.stringify(d));
        },
        [progress, days] as const,
      );
      await page.goto("/");
      await page.locator(".meter").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const tab of ["Today", "Learn", "Review", "Profile"]) {
        await page.locator(".tabbar button", { hasText: tab }).click();
        await page.locator(".ph h1", { hasText: tab }).waitFor();
        // First what a visitor sees, then the whole scrolling page.
        await page.setViewportSize(vp);
        await page.screenshot({ path: join(OUT, `${who}-${name}-${tab.toLowerCase()}.png`) });
        const h = await page.locator(".screen").evaluate((el) => el.scrollHeight);
        await page.setViewportSize({ width: vp.width, height: Math.min(vp.height + h, 4000) });
        await page.screenshot({ path: join(OUT, `${who}-${name}-${tab.toLowerCase()}-full.png`), fullPage: true });
      }
      await ctx.close();
    });
  }
}
