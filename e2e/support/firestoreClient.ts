import { randomUUID } from "node:crypto";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  setLogLevel,
  terminate,
  type Firestore,
} from "firebase/firestore";
import {
  AUTH_EMULATOR_HOST,
  FIRESTORE_EMULATOR_HOST,
  PROJECT_ID,
} from "./emulators";
import { TEST_PASSWORD } from "./testUsers";

// Denied writes are expected here and the SDK would log each one as a warning.
setLogLevel("error");

export interface ClientSession {
  uid: string;
  db: Firestore;
  close(): Promise<void>;
}

// Unlike the Admin SDK seed helpers, this client goes through the security rules.
export async function openClient(email?: string): Promise<ClientSession> {
  const app = initializeApp(
    { apiKey: "demo-api-key", projectId: PROJECT_ID },
    `e2e-client-${randomUUID()}`,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${AUTH_EMULATOR_HOST}`, {
    disableWarnings: true,
  });
  const db = getFirestore(app);
  const [host, port] = FIRESTORE_EMULATOR_HOST.split(":");
  connectFirestoreEmulator(db, host, Number(port));

  const uid = email
    ? (await signInWithEmailAndPassword(auth, email, TEST_PASSWORD)).user.uid
    : "";
  return {
    uid,
    db,
    close: async () => {
      await terminate(db);
      await deleteApp(app);
    },
  };
}
