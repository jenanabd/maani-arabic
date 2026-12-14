/**
 * Sign in with Quran ID, end to end in the browser, with Quran Foundation's pages and our api/quranid stubbed:
 * the button, the authorize request (PKCE S256, exact redirect URI), the way back, the greeting, signing out,
 * a cancelled sign-in, and no button at all while the client id isn't set. Screenshots: review-results/quranid/.
 */
import { expect, test, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "..", "review-results", "quranid");

async function setup(page: Page, clientId: string) {
  await page.addInitScript(() => {
    localStorage.setItem("maani-ar:settings", JSON.stringify({ lessonMode: "read", modeChosen: true, soundEffects: false, haptics: false }));
  });
  const posted: any[] = [];
  let authorize: URL | null = null;
  await page.route("**/api/quranid", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { clientId, env: "production" } });
    posted.push(route.request().postDataJSON());
    return route.fulfill({ json: { user: { sub: "u-1", firstName: "Amina", lastName: "" }, nonce: authorize?.searchParams.get("nonce"), scope: "openid" } });
  });
  await page.route("https://oauth2.quran.foundation/**", async (route) => {
    authorize = new URL(route.request().url());
    const back = new URL(authorize.searchParams.get("redirect_uri")!);
    if (authorize.searchParams.get("login_hint") === "cancel") back.search = `?error=access_denied&state=${authorize.searchParams.get("state")}`;
    else back.search = `?code=the-code&state=${authorize.searchParams.get("state")}&scope=openid`;
    return route.fulfill({ status: 302, headers: { location: back.toString() } });
  });
  return { posted, authorize: () => authorize };
}

test("sign in with Quran ID on a small phone", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, colorScheme: "light" });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.stack)));
  const s = await setup(page, "client-1");
  await page.goto("/");
  const btn = page.getByRole("button", { name: "Sign in with Quran ID" });
  await expect(btn).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(OUT, "signed-out.png") });

  await btn.click();
  await expect(page.locator(".phs")).toHaveText("As-salāmu ʿalaykum, Amina");
  await page.locator(".tabbar button", { hasText: "Profile" }).click();
  await expect(page.locator(".acct")).toContainText("Signed in with Quran ID");
  await expect(page.locator(".acct")).toContainText("Amina");
  const a = s.authorize()!;
  expect(a.origin + a.pathname).toBe("https://oauth2.quran.foundation/oauth2/auth");
  expect(a.searchParams.get("client_id")).toBe("client-1");
  expect(a.searchParams.get("response_type")).toBe("code");
  expect(a.searchParams.get("scope")).toBe("openid");
  expect(a.searchParams.get("redirect_uri")).toBe("http://localhost:5181/");
  expect(a.searchParams.get("code_challenge_method")).toBe("S256");
  // The verifier sent to our server must hash to the challenge sent to Quran ID.
  const verifier = s.posted[0].verifier as string;
  expect(createHash("sha256").update(verifier).digest("base64url")).toBe(a.searchParams.get("code_challenge"));
  expect(s.posted[0]).toMatchObject({ code: "the-code", redirectUri: "http://localhost:5181/", env: "production" });
  expect(page.url()).toBe("http://localhost:5181/#/profile"); // the code is cleared from the address bar
  await page.screenshot({ path: join(OUT, "signed-in.png") });

  await page.reload();
  await expect(page.locator(".acct")).toContainText("Amina"); // remembered
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator(".acct").getByRole("button", { name: "Sign in with Quran ID" })).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});

test("a cancelled sign-in says so, and nothing is saved", async ({ page }) => {
  await setup(page, "client-1");
  await page.goto("/");
  await page.evaluate(() => sessionStorage.setItem("maani-ar:quranid-pkce", JSON.stringify({ verifier: "v", state: "s1", nonce: "n", env: "production" })));
  await page.goto("/?error=access_denied&state=s1");
  await expect(page.getByRole("alert")).toContainText("Sign-in was cancelled.");
  await expect(page.getByRole("button", { name: "Sign in with Quran ID" })).toBeVisible();
});

test("no Quran ID button until the client id is set", async ({ page }) => {
  await setup(page, "");
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Quran ID" })).toHaveCount(0);
});
