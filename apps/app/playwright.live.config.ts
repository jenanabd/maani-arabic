import { defineConfig, devices } from "@playwright/test";

/** Smoke test the deployed app: walk every lesson on the live site (LIVE_URL, default the Vercel production URL). */
export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e-results/live",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: process.env.LIVE_URL ?? "https://maani-arabic.vercel.app", channel: "chrome", headless: true },
  projects: [{ name: "live-phone-390x844", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 390, height: 844 }, hasTouch: true } }],
});
