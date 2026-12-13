import { defineConfig, devices } from "@playwright/test";

/** End-to-end: walk every lesson on phone sizes. Uses the installed Chrome (no browser download). */
export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e-results",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:5181", channel: "chrome", headless: true },
  projects: [
    { name: "small-phone-360x640", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 360, height: 640 }, hasTouch: true } },
    { name: "phone-390x844", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: { command: "npx vite preview --port 5181 --strictPort", url: "http://localhost:5181", reuseExistingServer: true },
});
