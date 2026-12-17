// @vitest-environment node
import { deleteApp, getApps } from "firebase/app";
import { afterEach, expect, test, vi } from "vitest";

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
  await Promise.all(getApps().map(deleteApp));
});

test("initializes the Firebase clients with the configured project, without a network request", async () => {
  vi.stubEnv("REACT_APP_FIREBASE_API_KEY", "local-test-key");
  vi.stubEnv("REACT_APP_FIREBASE_PROJECT_ID", "demo-vite-test");
  vi.stubEnv("REACT_APP_FIREBASE_STORAGE_BUCKET", "demo-vite-test.appspot.com");
  vi.stubEnv("REACT_APP_USE_FIREBASE_EMULATORS", "false");

  const { auth, db, storage } = await import("../config/firebaseConfig");

  expect(auth.app.options.apiKey).toBe("local-test-key");
  expect(db.app.options.projectId).toBe("demo-vite-test");
  expect(storage.app.options.storageBucket).toBe("demo-vite-test.appspot.com");
  expect(auth.emulatorConfig).toBeNull();
});

test("connects Auth to its emulator and Firestore to the dev server proxy when the flag is on", async () => {
  vi.stubEnv("REACT_APP_FIREBASE_API_KEY", "demo-api-key");
  vi.stubEnv("REACT_APP_FIREBASE_PROJECT_ID", "demo-heartalks");
  vi.stubEnv("REACT_APP_USE_FIREBASE_EMULATORS", "true");
  vi.stubGlobal("location", new URL("http://127.0.0.1:5199/login"));

  const { auth, db } = await import("../config/firebaseConfig");

  expect(auth.emulatorConfig).toMatchObject({ host: "127.0.0.1", port: 9099 });
  expect(db.toJSON()).toMatchObject({
    settings: { host: "127.0.0.1:5199", ssl: false },
  });
});
