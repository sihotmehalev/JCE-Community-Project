import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Must match the Firestore port in firebase.json "emulators".
const FIRESTORE_EMULATOR_URL = "http://127.0.0.1:8080";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: "./",
  envPrefix: ["REACT_APP_FIREBASE_", "REACT_APP_USE_FIREBASE_EMULATORS", "REACT_APP_EMAILJS_"],
  // AI disabled: use this instead of the line above to expose REACT_APP_GROQ_API_KEY again.
  // envPrefix: "REACT_APP_",
  build: { outDir: "build" },
  server:
    mode === "emulators"
      ? {
          // In emulator mode the app reaches Firestore through this dev server (see firebaseConfig.ts).
          // Connecting straight to the emulator is unreliable in Playwright's WebKit on Windows: the
          // emulator closes connections after each response, and WebKit's libcurl fails to resend POSTs.
          proxy: {
            "/google.firestore.v1.Firestore": FIRESTORE_EMULATOR_URL,
            "/v1/projects": FIRESTORE_EMULATOR_URL,
          },
        }
      : undefined,
  test: {
    environment: "jsdom",
    // Playwright owns e2e/**/*.spec.ts.
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/tests/setup.ts"],
  },
}));
