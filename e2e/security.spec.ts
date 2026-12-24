import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  seedConversationMessages,
  seedDocument,
  seedMatchSession,
  seedProfileUser,
  seedSupervisedMatch,
} from "./support/emulators";
import { openClient, type ClientSession } from "./support/firestoreClient";
import { UPCOMING_EVENTS } from "./support/testEvents";

// These checks talk to Firestore directly, the way a user could from the browser console.
test.describe.configure({ mode: "default" });

const [, SECOND_EVENT, THIRD_EVENT] = UPCOMING_EVENTS;

async function expectDenied(action: Promise<unknown>): Promise<void> {
  await expect(action).rejects.toMatchObject({ code: "permission-denied" });
}

let guest: ClientSession;
let requester: ClientSession;
let otherRequester: ClientSession;
let volunteer: ClientSession;
let pendingVolunteer: ClientSession;
let admin: ClientSession;
let ownMatchId: string;
let otherMatchId: string;
let otherNotificationId: string;
let poolRequestId: string;
let otherVolunteerUid: string;

test.beforeAll(async () => {
  const suffix = randomUUID().slice(0, 8);
  const requesterUser = await seedProfileUser(["Requesters"], {
    fullName: `Security requester ${suffix}`,
    approved: true,
    personal: true,
    activeMatchId: null,
  });
  const otherRequesterUser = await seedProfileUser(["Requesters"], {
    fullName: `Other requester ${suffix}`,
    approved: true,
    personal: false,
    activeMatchId: null,
  });
  const volunteerUser = await seedProfileUser(["Volunteers"], {
    fullName: `Security volunteer ${suffix}`,
    approved: "true",
    isAvailable: true,
    personal: true,
    activeMatchIds: [],
  });
  const otherVolunteerUser = await seedProfileUser(["Volunteers"], {
    fullName: `Other volunteer ${suffix}`,
    approved: "true",
    isAvailable: true,
    personal: true,
    activeMatchIds: [],
  });
  const pendingVolunteerUser = await seedProfileUser(["Volunteers"], {
    fullName: `Pending volunteer ${suffix}`,
    approved: "pending",
    isAvailable: true,
    personal: true,
    activeMatchIds: [],
  });
  const adminUser = await seedProfileUser(["Admins", "Level", "FirstLevel"], {
    fullName: `Security admin ${suffix}`,
  });
  otherVolunteerUid = otherVolunteerUser.uid;

  ({ matchId: ownMatchId } = await seedSupervisedMatch(requesterUser.uid, volunteerUser.uid));
  ({ matchId: otherMatchId } = await seedSupervisedMatch(
    otherRequesterUser.uid,
    otherVolunteerUser.uid,
  ));
  await Promise.all([seedMatchSession(ownMatchId), seedMatchSession(otherMatchId)]);
  const sentAt = new Date("2026-01-02T10:00:00.000Z");
  await seedConversationMessages(ownMatchId, [
    { id: "volunteer-hello", text: "שלום", senderId: volunteerUser.uid, seenByOther: false, timestamp: sentAt },
  ]);
  await seedConversationMessages(otherMatchId, [
    { id: "private", text: "פרטי", senderId: otherRequesterUser.uid, seenByOther: false, timestamp: sentAt },
  ]);

  otherNotificationId = `security-${suffix}`;
  await seedDocument(`notifications/${otherNotificationId}`, {
    userId: otherRequesterUser.uid,
    message: "הודעה פרטית",
    link: "/requester-dashboard",
    read: false,
    createdAt: sentAt,
  });
  poolRequestId = `security-pool-${suffix}`;
  await seedDocument(`Requests/${poolRequestId}`, {
    requesterId: otherRequesterUser.uid,
    volunteerId: null,
    matchId: null,
    status: "waiting_for_first_approval",
    declinedVolunteers: [],
    createdAt: sentAt,
  });

  [guest, requester, otherRequester, volunteer, pendingVolunteer, admin] = await Promise.all([
    openClient(),
    openClient(requesterUser.email),
    openClient(otherRequesterUser.email),
    openClient(volunteerUser.email),
    openClient(pendingVolunteerUser.email),
    openClient(adminUser.email),
  ]);
});

test.afterAll(async () => {
  await Promise.all(
    [guest, requester, otherRequester, volunteer, pendingVolunteer, admin]
      .filter(Boolean)
      .map((session) => session.close()),
  );
});

const profile = (session: ClientSession, role: "Requesters" | "Volunteers", uid = session.uid) =>
  doc(session.db, "Users", "Info", role, uid);

test("guests can read public data only", async () => {
  const { db } = guest;
  await expect(getDoc(doc(db, "admin_form_configs", "requester_config"))).resolves.toBeDefined();
  await expect(getDocs(collection(db, "Events"))).resolves.toBeDefined();

  await expectDenied(getDoc(doc(db, "Users", "Info", "Requesters", requester.uid)));
  await expectDenied(getDocs(collection(db, "Users", "Info", "Requesters")));
  await expectDenied(getDocs(collection(db, "Requests")));
  await expectDenied(getDocs(collection(db, "Matches")));
  await expectDenied(getDocs(collection(db, "notifications")));
});

test("users read only the profiles their role needs", async () => {
  await expect(getDoc(profile(requester, "Requesters"))).resolves.toBeDefined();
  // Requesters choose from approved volunteers.
  await expect(getDoc(profile(requester, "Volunteers", volunteer.uid))).resolves.toBeDefined();
  await expect(getDocs(query(
    collection(requester.db, "Users", "Info", "Volunteers"),
    where("approved", "==", "true"),
    where("isAvailable", "==", true),
  ))).resolves.toBeDefined();
  // Approved volunteers see requesters from the pool, direct requests and matches.
  await expect(getDoc(profile(volunteer, "Requesters", requester.uid))).resolves.toBeDefined();

  await expectDenied(getDoc(profile(requester, "Requesters", otherRequester.uid)));
  await expectDenied(getDocs(collection(requester.db, "Users", "Info", "Requesters")));
  await expectDenied(getDocs(collection(requester.db, "Users", "Info", "Volunteers")));
  await expectDenied(getDoc(profile(requester, "Volunteers", pendingVolunteer.uid)));
  await expectDenied(getDoc(profile(pendingVolunteer, "Requesters", requester.uid)));
  await expectDenied(getDoc(profile(volunteer, "Volunteers", otherVolunteerUid)));
});

test("users cannot grant themselves a role, an approval or a match", async () => {
  const adminProfile = (level: string) =>
    doc(requester.db, "Users", "Info", "Admins", "Level", level, requester.uid);
  await expectDenied(setDoc(adminProfile("FirstLevel"), { fullName: "Mallory" }));
  await expectDenied(setDoc(adminProfile("SecondLevel"), { fullName: "Mallory" }));
  await expectDenied(setDoc(profile(requester, "Volunteers"), { approved: "true" }));
  await expectDenied(updateDoc(profile(pendingVolunteer, "Volunteers"), { approved: "true" }));
  await expectDenied(updateDoc(profile(requester, "Requesters"), { activeMatchId: otherMatchId }));
  await expectDenied(updateDoc(profile(volunteer, "Volunteers"), { activeMatchIds: [otherMatchId] }));
  await expectDenied(updateDoc(profile(requester, "Requesters", otherRequester.uid), { fullName: "Hacked" }));
  await expectDenied(deleteDoc(profile(requester, "Requesters")));

  await expect(updateDoc(profile(requester, "Requesters"), { personal: false })).resolves.toBeUndefined();
  await expect(updateDoc(profile(pendingVolunteer, "Volunteers"), {
    lastActivity: serverTimestamp(),
  })).resolves.toBeUndefined();
});

test("matches, chats and sessions stay private to their participants", async () => {
  const { db } = requester;
  await expect(getDoc(doc(db, "Matches", ownMatchId))).resolves.toBeDefined();
  await expect(getDocs(collection(db, "conversations", ownMatchId, "messages"))).resolves.toBeDefined();
  await expect(getDocs(query(
    collection(db, "Sessions"),
    where("matchId", "==", ownMatchId),
    orderBy("scheduledTime", "asc"),
  ))).resolves.toBeDefined();
  await expect(updateDoc(doc(db, "conversations", ownMatchId, "messages", "volunteer-hello"), {
    seenByOther: true,
  })).resolves.toBeUndefined();

  await expectDenied(getDoc(doc(db, "Matches", otherMatchId)));
  await expectDenied(getDocs(query(collection(db, "Matches"), where("volunteerId", "==", otherVolunteerUid))));
  await expectDenied(getDocs(collection(db, "conversations", otherMatchId, "messages")));
  await expectDenied(getDocs(query(collection(db, "Sessions"), where("matchId", "==", otherMatchId))));
  await expectDenied(setDoc(doc(db, "Matches", `fake-${randomUUID()}`), {
    requesterId: requester.uid,
    volunteerId: otherVolunteerUid,
    status: "active",
  }));
  await expectDenied(deleteDoc(doc(volunteer.db, "Matches", ownMatchId)));
  await expectDenied(setDoc(doc(db, "conversations", ownMatchId, "messages", randomUUID()), {
    text: "מתחזה",
    senderId: volunteer.uid,
    createdAt: serverTimestamp(),
    seenByOther: false,
  }));
  // An admin chat id that points at someone else's match would expose that chat.
  await expectDenied(updateDoc(profile(otherRequester, "Requesters"), {
    conversationsWithAdminId: ownMatchId,
  }));
});

test("only the match volunteer records a session, one at a time", async () => {
  const match = doc(volunteer.db, "Matches", ownMatchId);
  await expect(updateDoc(match, { totalSessions: increment(1) })).resolves.toBeUndefined();

  await expectDenied(updateDoc(match, { totalSessions: increment(5) }));
  await expectDenied(updateDoc(match, { status: "ended" }));
  await expectDenied(updateDoc(doc(requester.db, "Matches", ownMatchId), { totalSessions: increment(1) }));
  await expectDenied(setDoc(doc(requester.db, "Sessions", randomUUID()), {
    matchId: ownMatchId,
    volunteerId: requester.uid,
    requesterId: requester.uid,
    status: "scheduled",
  }));
});

test("requests change only through the app's own transitions", async () => {
  const poolRequest = (session: ClientSession) => doc(session.db, "Requests", poolRequestId);

  await expectDenied(getDoc(poolRequest(requester)));
  await expectDenied(getDoc(poolRequest(pendingVolunteer)));
  await expectDenied(updateDoc(poolRequest(otherRequester), { status: "matched" }));
  await expectDenied(updateDoc(poolRequest(pendingVolunteer), {
    volunteerId: pendingVolunteer.uid,
    initiatedBy: pendingVolunteer.uid,
    status: "waiting_for_admin_approval",
  }));
  await expectDenied(updateDoc(poolRequest(volunteer), {
    volunteerId: volunteer.uid,
    status: "matched",
  }));
  await expectDenied(setDoc(doc(requester.db, "Requests", randomUUID()), {
    requesterId: otherRequester.uid,
    volunteerId: null,
    status: "waiting_for_first_approval",
  }));

  await expect(getDoc(poolRequest(volunteer))).resolves.toBeDefined();
  await expect(updateDoc(poolRequest(volunteer), {
    volunteerId: volunteer.uid,
    initiatedBy: volunteer.uid,
    status: "waiting_for_admin_approval",
  })).resolves.toBeUndefined();
});

test("notifications stay with their owner", async () => {
  const notification = (session: ClientSession) =>
    doc(session.db, "notifications", otherNotificationId);

  await expect(getDoc(notification(otherRequester))).resolves.toBeDefined();
  await expect(getDoc(notification(admin))).resolves.toBeDefined();

  await expectDenied(getDoc(notification(requester)));
  await expectDenied(getDocs(query(
    collection(requester.db, "notifications"),
    where("userId", "==", otherRequester.uid),
  )));
  await expectDenied(updateDoc(notification(requester), { read: true }));
  await expectDenied(deleteDoc(notification(requester)));
  await expectDenied(setDoc(doc(requester.db, "notifications", randomUUID()), {
    userId: otherRequester.uid,
    message: "לחצו כאן",
    link: "https://example.com/phishing",
    read: false,
    createdAt: serverTimestamp(),
  }));

  // Users may notify the admins' shared inbox, but only with a link to the admin dashboard or to a chat on it.
  const adminInbox = (link: string) => setDoc(doc(requester.db, "notifications", randomUUID()), {
    userId: "admins", message: "הודעה חדשה", link, read: false, createdAt: serverTimestamp(),
  });
  await expect(adminInbox(`/admin-dashboard?chatWith=${requester.uid}`)).resolves.toBeUndefined();
  await expectDenied(adminInbox("/admin-dashboard?next=https://example.com"));
  await expectDenied(adminInbox("/requester-dashboard"));
  await expectDenied(getDocs(query(
    collection(requester.db, "notifications"),
    where("userId", "==", "admins"),
  )));
  await expect(getDocs(query(
    collection(admin.db, "notifications"),
    where("userId", "in", [admin.uid, "admins"]),
    orderBy("createdAt", "desc"),
  ))).resolves.toBeDefined();
});

test("only admins manage events, form configs and counters", async () => {
  const { db } = requester;
  await expectDenied(setDoc(doc(db, "Events", `fake-${randomUUID()}`), { name: "אירוע מזויף" }));
  await expectDenied(updateDoc(doc(db, "Events", SECOND_EVENT.id), { name: "שונה" }));
  await expectDenied(updateDoc(doc(db, "Events", SECOND_EVENT.id), {
    interestedUsers: arrayUnion("someone-else"),
  }));
  await expectDenied(updateDoc(doc(db, "Events", THIRD_EVENT.id), {
    interestedUsers: arrayRemove(THIRD_EVENT.interestedUsers[0]),
  }));
  await expectDenied(setDoc(doc(db, "admin_form_configs", "requester_config"), { customFields: [] }));
  await expectDenied(getDoc(doc(db, "Users", "Info")));
  await expectDenied(setDoc(doc(db, "Users", "Info"), { Requesters: increment(1) }, { merge: true }));
  // The counter may only move in the batch that creates the caller's own profile.
  const batch = writeBatch(db);
  batch.set(doc(db, "Users", "Info"), { Volunteers: increment(100) }, { merge: true });
  await expectDenied(batch.commit());

  await expect(getDoc(doc(admin.db, "Users", "Info"))).resolves.toBeDefined();
  await expect(getDocs(collection(admin.db, "Users", "Info", "Requesters"))).resolves.toBeDefined();
});
