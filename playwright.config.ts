import { defineConfig } from "@playwright/test";

/**
 * Smoke tests. They run against a running site:
 *   - no E2E_BASE_URL: the config starts the dev server itself (sample content, no secrets needed) or reuses one already on port 3000;
 *   - E2E_BASE_URL=https://...: tests a deployed or preview site (content-dependent tests skip themselves when that content is missing).
 * Browser: the Google Chrome already installed on the machine (channel "chrome"), so no browser download is needed.
 * In CI set E2E_CHANNEL=chromium after `bunx playwright install --with-deps chromium`.
 */
const external = process.env.E2E_BASE_URL;
const baseURL = (external ?? "http://localhost:3000").replace(/\/+$/, "");
const channel = process.env.E2E_CHANNEL === "chromium" ? undefined : (process.env.E2E_CHANNEL ?? "chrome");

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL, channel, trace: "retain-on-failure", locale: "en-GB", colorScheme: "light" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    // The phone project re-runs only the page-structure checks (including "no sideways scroll"), not the file and data checks.
    { name: "mobile", use: { viewport: { width: 375, height: 812 }, hasTouch: true }, grep: /loads with the basic structure|every page in the sitemap/ },
  ],
  webServer: external ? undefined : { command: "bun run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000, stdout: "ignore", stderr: "pipe" },
});
