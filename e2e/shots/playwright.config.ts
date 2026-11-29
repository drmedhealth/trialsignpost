import { defineConfig, devices } from "@playwright/test";

/** Screenshot run for visual review; expects a server already running at SHOTS_BASE. */
export default defineConfig({
  testDir: ".",
  testMatch: /.*\.shots\.ts/,
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  timeout: 90_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.SHOTS_BASE ?? "http://localhost:3202",
  },
});
