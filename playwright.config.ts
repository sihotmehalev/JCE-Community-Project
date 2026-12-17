import { defineConfig, devices } from "@playwright/test";
import { PROJECT_ID } from "./e2e/support/emulators";

const PORT = 5199;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? "github" : [["list"], ["html", { open: "never" }]],
  globalSetup: "./e2e/global-setup.ts",
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        // Firefox intermittently never finishes responses served from its HTTP cache
        // (304s and cached Vite deps), so page loads hang; run it without the cache.
        launchOptions: {
          firefoxUserPrefs: {
            "browser.cache.disk.enable": false,
            "browser.cache.memory.enable": false,
          },
        },
      },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    // Always start a fresh server in emulator mode so tests can never hit the real Firebase project.
    command: `npm run dev:emulators -- --port ${PORT} --strictPort --host 127.0.0.1`,
    // Process env takes precedence over .env files, including local overrides.
    env: {
      REACT_APP_USE_FIREBASE_EMULATORS: "true",
      REACT_APP_FIREBASE_API_KEY: "demo-api-key",
      REACT_APP_FIREBASE_PROJECT_ID: PROJECT_ID,
      REACT_APP_FIREBASE_AUTH_DOMAIN: `${PROJECT_ID}.firebaseapp.com`,
      REACT_APP_FIREBASE_STORAGE_BUCKET: `${PROJECT_ID}.appspot.com`,
      REACT_APP_FIREBASE_MESSAGING_SENDER_ID: "000000000000",
      REACT_APP_FIREBASE_APP_ID: "1:000000000000:web:0000000000000000",
      REACT_APP_FIREBASE_MEASUREMENT_ID: "",
      REACT_APP_EMAILJS_PUBLIC_KEY: "e2e-public-key",
      REACT_APP_EMAILJS_SERVICE_ID: "e2e-service",
      REACT_APP_EMAILJS_TEMPLATE_ID_MATCH: "e2e-match",
      REACT_APP_EMAILJS_TEMPLATE_ID_DECLINE: "e2e-decline",
    },
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
