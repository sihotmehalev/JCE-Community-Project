import { defineConfig, devices } from "@playwright/test";
import { authDomain } from "./verifyDev";

const port = 5200;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  // Deliberately not *.spec.ts: the emulator runner must never collect these tests.
  testDir: ".",
  testMatch: "**/*.dev.ts",
  globalSetup: "./verifyDev.ts",
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  outputDir: "../../test-results/firebase-dev",
  preserveOutput: "never",
  use: { baseURL, trace: "off", video: "off", screenshot: "off" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    cwd: process.cwd(),
    command: `npm run dev -- --port ${port} --strictPort --host localhost`,
    url: baseURL,
    reuseExistingServer: false,
    env: { REACT_APP_FIREBASE_AUTH_DOMAIN: authDomain },
  },
});
