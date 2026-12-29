import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:4173", launchOptions: process.env.SADSOL_BROWSER_EXECUTABLE ? { executablePath: process.env.SADSOL_BROWSER_EXECUTABLE } : {} },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    env: { SADSOL_DATABASE_PATH: join(mkdtempSync(join(tmpdir(), "sadsol-test-")), "learning.sqlite") },
    reuseExistingServer: !process.env.CI,
  },
});
