import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import {
  assertEmulatorsRunning,
  AUTH_EMULATOR_HOST,
  clearEmulatorData,
  FIRESTORE_EMULATOR_HOST,
  PROJECT_ID,
  seedEvents,
  seedRequesterFormConfig,
} from "./support/emulators";
import { ALL_TEST_USERS, TEST_PASSWORD } from "./support/testUsers";

async function seedTestUsers(): Promise<void> {
  // firebase-admin only talks to the emulators when these are set.
  process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_EMULATOR_HOST;
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;

  const app = initializeApp({ projectId: PROJECT_ID }, "e2e-seed");
  try {
    const auth = getAuth(app);
    const db = getFirestore(app);

    await Promise.all(
      ALL_TEST_USERS.map(async ({ uid, email, googleSub, profile }) => {
        if (googleSub) {
          await auth.createUser({ uid, email });
          await auth.updateUser(uid, {
            providerToLink: { providerId: "google.com", uid: googleSub, email },
          });
        } else {
          await auth.createUser({ uid, email, password: TEST_PASSWORD });
        }
        if (profile) {
          await db
            .doc(["Users", "Info", ...profile.segments, uid].join("/"))
            .set(profile.data);
        }
      }),
    );

  } finally {
    await deleteApp(app);
  }
}

export default async function globalSetup(): Promise<void> {
  await assertEmulatorsRunning();
  await clearEmulatorData();
  await seedTestUsers();
  await seedRequesterFormConfig();
  await seedEvents();
}
