import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { getE2eDatabaseUrl } from "./e2e/database-url";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001";
const port = new URL(baseURL).port || "3001";
const e2eDatabaseUrl = getE2eDatabaseUrl();

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    env: { DATABASE_URL: e2eDatabaseUrl, NEXT_DIST_DIR: ".next-e2e", PORT: port },
  },
});
