import { randomUUID } from "node:crypto";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { ALL_TEST_EVENTS } from "./testEvents";
import { TEST_PASSWORD } from "./testUsers";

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

export async function seedVolunteerFormConfig(): Promise<void> {
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
  const app = initializeApp(
    { projectId: PROJECT_ID },
    `e2e-volunteer-config-${randomUUID()}`,
  );
  try {
    await getFirestore(app)
      .doc("admin_form_configs/volunteer_config")
      .set({
        customFields: [
          {
            name: "supportArea",
            label: "תחום תמיכה",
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

export async function getVolunteerRegistrationData(uid: string): Promise<{
  profile: Record<string, unknown> | undefined;
  volunteerCount: number | undefined;
}> {
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
  const app = initializeApp(
    { projectId: PROJECT_ID },
    `e2e-volunteer-read-${randomUUID()}`,
  );
  try {
    const db = getFirestore(app);
    const [profile, counter] = await Promise.all([
      db.doc(`Users/Info/Volunteers/${uid}`).get(),
      db.doc("Users/Info").get(),
    ]);

    return {
      profile: profile.data(),
      volunteerCount: counter.data()?.Volunteers,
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

async function withAdminApp<T>(
  name: string,
  run: (app: App) => Promise<T>,
): Promise<T> {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_EMULATOR_HOST;
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR_HOST;
  const app = initializeApp({ projectId: PROJECT_ID }, `${name}-${randomUUID()}`);
  try {
    return await run(app);
  } finally {
    await deleteApp(app);
  }
}

export interface SeededProfileUser {
  uid: string;
  email: string;
  profilePath: string;
}

// Each call creates a new user, so parallel tests never edit the same profile.
export async function seedProfileUser(
  segments: readonly string[],
  data: Record<string, unknown>,
): Promise<SeededProfileUser> {
  const uid = `e2e-profile-${randomUUID()}`;
  const email = `${uid}@example.com`;
  const profilePath = ["Users", "Info", ...segments, uid].join("/");

  await withAdminApp("e2e-profile-seed", async (app) => {
    await getAuth(app).createUser({ uid, email, password: TEST_PASSWORD });
    await getFirestore(app)
      .doc(profilePath)
      .set({ email, ...data });
  });
  return { uid, email, profilePath };
}

export async function getProfileDoc(
  profilePath: string,
): Promise<Record<string, unknown> | undefined> {
  return withAdminApp("e2e-profile-read", async (app) =>
    (await getFirestore(app).doc(profilePath).get()).data(),
  );
}

export async function getAdminEventByName(
  name: string,
): Promise<(Record<string, unknown> & { id: string; scheduledAt?: string }) | undefined> {
  return withAdminApp("e2e-admin-event-read", async app => {
    const snapshot = await getFirestore(app)
      .collection("Events")
      .where("name", "==", name)
      .get();
    const event = snapshot.docs[0];
    if (!event) return undefined;
    const data = event.data();
    return {
      id: event.id,
      ...data,
      scheduledAt: data.scheduled_time instanceof Timestamp
        ? data.scheduled_time.toDate().toISOString()
        : undefined,
    };
  });
}

export async function getAdminEventNotifications(
  eventId: string,
): Promise<Array<Record<string, unknown>>> {
  return withAdminApp("e2e-admin-event-notifications", async app => {
    const snapshot = await getFirestore(app)
      .collection("notifications")
      .where("link", "==", `/events?eventId=${eventId}`)
      .get();
    return snapshot.docs.map(notification => notification.data());
  });
}

export async function getUserNotifications(
  userId: string,
): Promise<Array<Record<string, unknown>>> {
  return withAdminApp("e2e-user-notifications", async app => {
    const snapshot = await getFirestore(app)
      .collection("notifications")
      .where("userId", "==", userId)
      .get();
    return snapshot.docs.map(notification => notification.data());
  });
}

export async function deleteTestAdminEvent(name: string, knownEventId?: string): Promise<void> {
  await withAdminApp("e2e-admin-event-cleanup", async app => {
    const db = getFirestore(app);
    const events = await db.collection("Events").where("name", "==", name).get();
    const eventIds = new Set(events.docs.map(event => event.id));
    if (knownEventId) eventIds.add(knownEventId);
    if (eventIds.size === 0) return;
    const notificationSnapshots = await Promise.all([...eventIds].map(eventId =>
      db.collection("notifications").where("link", "==", `/events?eventId=${eventId}`).get()));
    const batch = db.batch();
    eventIds.forEach(eventId => batch.delete(db.doc(`Events/${eventId}`)));
    notificationSnapshots.forEach(snapshot =>
      snapshot.docs.forEach(notification => batch.delete(notification.ref)));
    await batch.commit();
  });
}

// Fixed ids make seeding idempotent, so every spec sees the same events.
export async function seedEvents(): Promise<void> {
  await withAdminApp("e2e-events-seed", async (app) => {
    const db = getFirestore(app);
    const batch = db.batch();
    for (const { id, scheduledAt, ...data } of ALL_TEST_EVENTS) {
      batch.set(db.doc(`Events/${id}`), {
        ...data,
        scheduled_time: Timestamp.fromDate(new Date(scheduledAt)),
      });
    }
    await batch.commit();
  });
}

export async function updateProfileDoc(
  profilePath: string,
  data: Record<string, unknown>,
): Promise<void> {
  await withAdminApp("e2e-profile-update", async (app) => {
    await getFirestore(app).doc(profilePath).update(data);
  });
}

export async function seedDocument(
  path: string,
  data: Record<string, unknown>,
): Promise<void> {
  await withAdminApp("e2e-document-seed", async (app) => {
    await getFirestore(app).doc(path).set(data);
  });
}

export async function deleteDocument(path: string): Promise<void> {
  await withAdminApp("e2e-document-delete", async app => {
    await getFirestore(app).doc(path).delete();
  });
}

export async function seedConversationMessages(
  conversationId: string,
  messages: Array<{ id: string; text: string; senderId: string; seenByOther: boolean; timestamp: Date }>,
): Promise<void> {
  await withAdminApp("e2e-conversation-seed", async app => {
    const db = getFirestore(app);
    const batch = db.batch();
    for (const message of messages) {
      const { id, ...data } = message;
      batch.set(db.doc(`conversations/${conversationId}/messages/${id}`), data);
    }
    await batch.commit();
  });
}

export async function getConversationMessages(
  conversationId: string,
): Promise<Array<Record<string, unknown>>> {
  return withAdminApp("e2e-conversation-read", async app => {
    const snapshot = await getFirestore(app)
      .collection(`conversations/${conversationId}/messages`)
      .orderBy("timestamp")
      .get();
    return snapshot.docs.map(message => ({ id: message.id, ...message.data() }));
  });
}

export async function seedWaitingRequest(requesterId: string): Promise<string> {
  return withAdminApp("e2e-admin-request", async app => {
    const request = getFirestore(app).collection("Requests").doc();
    await request.set({
      requesterId, status: "waiting_for_first_approval", personal: true,
      createdAt: Timestamp.now(), messageRequest: "Admin matching test",
    });
    return request.id;
  });
}

export async function seedApprovalRequest(
  requesterId: string,
  volunteerId: string,
  createdAt: Date,
): Promise<string> {
  return withAdminApp("e2e-admin-approval-request", async app => {
    const request = getFirestore(app).collection("Requests").doc();
    await request.set({
      requesterId,
      volunteerId,
      status: "waiting_for_admin_approval",
      personal: true,
      createdAt: Timestamp.fromDate(createdAt),
    });
    return request.id;
  });
}

export async function seedSupervisedMatch(
  requesterId: string,
  volunteerId: string,
): Promise<{ matchId: string; requestId: string }> {
  return withAdminApp("e2e-supervised-match", async app => {
    const db = getFirestore(app);
    const request = db.collection("Requests").doc();
    const match = db.collection("Matches").doc();
    const now = Timestamp.fromDate(new Date("2026-01-01T00:00:00.000Z"));
    const batch = db.batch();
    batch.set(request, {
      requesterId,
      volunteerId,
      status: "matched",
      matchId: match.id,
      createdAt: now,
      matchedAt: now,
    });
    batch.set(match, {
      requesterId,
      volunteerId,
      requestId: request.id,
      status: "active",
      startDate: now,
      endDate: null,
      totalSessions: 0,
      notes: "",
    });
    batch.update(db.doc(`Users/Info/Requesters/${requesterId}`), { activeMatchId: match.id });
    batch.update(db.doc(`Users/Info/Volunteers/${volunteerId}`), { activeMatchIds: [match.id] });
    await batch.commit();
    return { matchId: match.id, requestId: request.id };
  });
}

export async function seedMatchSession(matchId: string): Promise<string> {
  return withAdminApp("e2e-match-session", async app => {
    const session = getFirestore(app).collection("Sessions").doc();
    await session.set({
      matchId,
      scheduledTime: Timestamp.fromDate(new Date("2026-02-01T10:30:00.000Z")),
      status: "completed",
      durationMinutes: 45,
      location: "מרכז קהילתי",
      notes: "הערת בדיקה",
      sessionSummary: "סיכום פגישה לבדיקה",
    });
    return session.id;
  });
}

export async function getManualMatchData(requesterId: string, volunteerId: string): Promise<{
  requester: Record<string, unknown> | undefined;
  volunteer: Record<string, unknown> | undefined;
  matches: Array<Record<string, unknown>>;
  requests: Array<Record<string, unknown>>;
  notifications: Array<Record<string, unknown>>;
}> {
  return withAdminApp("e2e-admin-match-read", async app => {
    const db = getFirestore(app);
    const [requester, volunteer, matches, requests, notifications] = await Promise.all([
      db.doc(`Users/Info/Requesters/${requesterId}`).get(),
      db.doc(`Users/Info/Volunteers/${volunteerId}`).get(),
      db.collection("Matches").where("requesterId", "==", requesterId).get(),
      db.collection("Requests").where("requesterId", "==", requesterId).get(),
      db.collection("notifications").where("userId", "in", [requesterId, volunteerId]).get(),
    ]);
    return {
      requester: requester.data(), volunteer: volunteer.data(),
      matches: matches.docs.map(item => ({ ...item.data(), id: item.id })),
      requests: requests.docs.map(item => ({ ...item.data(), id: item.id })),
      notifications: notifications.docs.map(item => item.data()),
    };
  });
}
