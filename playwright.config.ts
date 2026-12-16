import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Each test tears down/recreates a full WebGL (R3F) canvas; on a loaded
  // machine, Chromium's GPU process can stall transiently across many heavy
  // context creations in one run. One retry absorbs that without masking
  // real failures (a genuine bug fails on retry too).
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    {
      // Chromium (not WebKit) with a phone viewport + touch — keeps the
      // suite to a single installed browser while still covering touch input.
      name: "mobile-375x667",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 667 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "desktop-1280x800",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        hasTouch: false,
      },
    },
  ],
});
