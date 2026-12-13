import { defineConfig } from "@playwright/test";

/** Persona walkthroughs (review/): screenshots for Claude to look at before a lesson goes to the founder. Each persona sets its own screen. */
export default defineConfig({
  testDir: "review",
  outputDir: "review-results/.playwright",
  fullyParallel: true,
  timeout: 120_000,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:5181", channel: "chrome", headless: true },
  webServer: { command: "npx vite preview --port 5181 --strictPort", url: "http://localhost:5181", reuseExistingServer: true },
});
