import { deleteApp, getApps } from "firebase/app";
import { afterEach, expect, test, vi } from "vitest";

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(getApps().map(deleteApp));
});

test("initializes the Firebase clients with the configured project, without a network request", async () => {
  vi.stubEnv("REACT_APP_FIREBASE_API_KEY", "local-test-key");
  vi.stubEnv("REACT_APP_FIREBASE_PROJECT_ID", "demo-vite-test");
  vi.stubEnv("REACT_APP_FIREBASE_STORAGE_BUCKET", "demo-vite-test.appspot.com");

  const { auth, db, storage } = await import("./firebaseConfig");

  expect(auth.app.options.apiKey).toBe("local-test-key");
  expect(db.app.options.projectId).toBe("demo-vite-test");
  expect(storage.app.options.storageBucket).toBe("demo-vite-test.appspot.com");
});
