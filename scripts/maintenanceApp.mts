import { cert, initializeApp } from "firebase-admin/app";

function initializeMaintenanceApp() {
  const { FIREBASE_AUTH_EMULATOR_HOST, FIRESTORE_EMULATOR_HOST, GOOGLE_APPLICATION_CREDENTIALS } = process.env;
  if (FIREBASE_AUTH_EMULATOR_HOST || FIRESTORE_EMULATOR_HOST) {
    if (FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" || FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080") {
      throw new Error("Set both emulator hosts to the local Auth (127.0.0.1:9099) and Firestore (127.0.0.1:8080) endpoints.");
    }
    return initializeApp({ projectId: "demo-heartalks" });
  }
  if (!GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS to the service-account JSON for the intended Firebase project.");
  }
  return initializeApp({ credential: cert(GOOGLE_APPLICATION_CREDENTIALS) });
}

export const maintenanceApp = initializeMaintenanceApp();
