// Must match firebase.json "emulators" and .env.emulators.
export const PROJECT_ID = "demo-heartalks";
export const AUTH_EMULATOR_HOST = "127.0.0.1:9099";
export const FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

const AUTH_URL = `http://${AUTH_EMULATOR_HOST}`;
const FIRESTORE_URL = `http://${FIRESTORE_EMULATOR_HOST}`;
// The emulators accept this token as an admin credential.
const ADMIN_HEADERS = {
  Authorization: "Bearer owner",
  "Content-Type": "application/json",
};

async function expectOk(response: Response): Promise<Response> {
  if (!response.ok) {
    throw new Error(
      `Emulator request failed: ${response.status} ${response.url}\n${await response.text()}`,
    );
  }
  return response;
}

export async function assertEmulatorsRunning(): Promise<void> {
  try {
    await Promise.all([
      fetch(AUTH_URL).then(expectOk),
      fetch(FIRESTORE_URL).then(expectOk),
    ]);
  } catch (error) {
    throw new Error(
      "Firebase emulators are not reachable. Start them with `npm run emulators`.",
      { cause: error },
    );
  }
}

export async function clearEmulatorData(): Promise<void> {
  await Promise.all([
    fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT_ID}/accounts`, {
      method: "DELETE",
    }).then(expectOk),
    fetch(
      `${FIRESTORE_URL}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
      { method: "DELETE" },
    ).then(expectOk),
  ]);
}

export async function seedRequesterFormConfig(): Promise<void> {
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
  const app = initializeApp(
    { projectId: PROJECT_ID },
    `e2e-requester-config-${randomUUID()}`,
  );
  try {
    await getFirestore(app)
      .doc("admin_form_configs/requester_config")
      .set({
        hideNoteField: false,
        customFields: [
          {
            name: "preferredSupport",
            label: "תחום תמיכה נוסף",
            type: "text",
            required: false,
          },
        ],
      });
  } finally {
    await deleteApp(app);
  }
}

export async function authUserExists(email: string): Promise<boolean> {
  return (await getAuthUserUid(email)) !== null;
}

export async function getAuthUserUid(email: string): Promise<string | null> {
  const response = await fetch(
    `${AUTH_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:lookup`,
    {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ email: [email] }),
    },
  ).then(expectOk);
  const body = (await response.json()) as {
    users?: Array<{ localId?: string }>;
  };
  return body.users?.[0]?.localId ?? null;
}

export async function getRequesterRegistrationData(uid: string): Promise<{
  profile: Record<string, unknown> | undefined;
  requests: Array<Record<string, unknown>>;
  requesterCount: number | undefined;
}> {
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
  const app = initializeApp(
    { projectId: PROJECT_ID },
    `e2e-read-${randomUUID()}`,
  );
  try {
    const db = getFirestore(app);
    const [profile, requests, counter] = await Promise.all([
      db.doc(`Users/Info/Requesters/${uid}`).get(),
      db.collection("Requests").where("requesterId", "==", uid).get(),
      db.doc("Users/Info").get(),
    ]);

    return {
      profile: profile.data(),
      requests: requests.docs.map((snapshot) => snapshot.data()),
      requesterCount: counter.data()?.Requesters,
    };
  } finally {
    await deleteApp(app);
  }
}

export async function createPasswordUser(
  email: string,
  password: string,
): Promise<void> {
  await fetch(
    `${AUTH_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`,
    {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ email, password }),
    },
  ).then(expectOk);
}

interface OobCode {
  email: string;
  requestType: string;
}

export async function hasPasswordResetEmail(email: string): Promise<boolean> {
  const response = await fetch(
    `${AUTH_URL}/emulator/v1/projects/${PROJECT_ID}/oobCodes`,
  ).then(expectOk);
  const body = (await response.json()) as { oobCodes?: OobCode[] };
  return (body.oobCodes ?? []).some(
    (code) => code.email === email && code.requestType === "PASSWORD_RESET",
  );
}
import { randomUUID } from "node:crypto";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
