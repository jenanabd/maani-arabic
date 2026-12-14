/**
 * Walk every lesson like a learner, on phone sizes, and check the lesson screen rules:
 *  - never a sideways scroll;
 *  - Read mode may scroll down [F, 2026-12-14: the reading text is descriptive on purpose], but after each answer
 *    the newest feedback is scrolled into view, so the learner never has to hunt for it;
 *  - Continue stays disabled until the card is done;
 *  - quiz options show no role colour before an answer.
 * A screenshot of every finished card goes to e2e-results/ for review.
 */
import { expect, test } from "@playwright/test";
import { brokenInline, feedbackHidden, go, load, manifest, sideways, solve } from "./walk";

// Course lessons only: previews outside the course are hidden from learners in the built app.
for (const entry of manifest.lessons.filter((e) => e.course)) {
  test(`walk ${entry.id}`, async ({ page }, info) => {
    const L = load(entry.id);
    // Read mode is the tallest layout (the teacher's text is on screen), so it is the one that must fit. No sounds in tests.
    await page.addInitScript(() =>
      localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true, soundEffects: false, haptics: false })),
    );
    await page.goto("/#/learn");
    await page.locator(".lsn", { hasText: L.title }).click();

    const bad: string[] = [];
    for (let i = 0; i < L.cards.length; i++) {
      const c = L.cards[i]!;
      await expect(page.locator(".screen h2").first()).toBeVisible();
      if (c.type !== "done" && c.type !== "intro") await expect(go(page)).toBeDisabled();
      if ((await sideways(page)) > 0) bad.push(`card ${i + 1} (${c.type}) "${c.title}": scrolls sideways`);
      await solve(page, c);
      await page.waitForTimeout(700); // let pop-in animations and the scroll settle
      const hidden = c.type === "done" ? 0 : await feedbackHidden(page);
      if (hidden > 1) bad.push(`card ${i + 1} (${c.type}) "${c.title}": newest feedback ${hidden}px out of view`);
      if ((await sideways(page)) > 0) bad.push(`card ${i + 1} (${c.type}) "${c.title}": scrolls sideways after answering`);
      for (const t of await brokenInline(page)) bad.push(`card ${i + 1} (${c.type}) "${c.title}": "${t}" is torn out of its line`);
      await page.screenshot({ path: info.outputPath(`${String(i + 1).padStart(2, "0")}-${c.type}.png`) });
      if (c.type !== "done") {
        await expect(go(page)).toBeEnabled();
        await go(page).click();
      }
    }
    await expect(page.locator(".score")).toBeVisible();
    expect(bad, "screen rules").toEqual([]);
  });
}
