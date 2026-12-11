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

export async function authUserExists(email: string): Promise<boolean> {
  const response = await fetch(
    `${AUTH_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:lookup`,
    {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ email: [email] }),
    },
  ).then(expectOk);
  const body = (await response.json()) as { users?: unknown[] };
  return (body.users?.length ?? 0) > 0;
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
