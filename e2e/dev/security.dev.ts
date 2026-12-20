import { expect } from "@playwright/test";
import {
  collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";
import { test } from "./fixtures";

// Probes the rules deployed on Dev the way a signed-in user could from the browser console.
// Every write targets this run's own test accounts, so an open rule set cannot touch real data.
test("Dev security rules keep users out of other users' data", async ({ page, dev }) => {
  const requester = await dev.register(page, "requester");
  const pendingVolunteer = await dev.register(await dev.newPage(), "volunteer");
  const [guestDb, requesterDb, volunteerDb] = await Promise.all([
    dev.client(), dev.client(requester), dev.client(pendingVolunteer),
  ]);
  const requesterProfile = (db = requesterDb) => doc(db, "Users", "Info", "Requesters", requester.uid);
  const volunteerProfile = (db = volunteerDb) => doc(db, "Users", "Info", "Volunteers", pendingVolunteer.uid);
  const denied = (name: string, action: Promise<unknown>) =>
    expect.soft(action, name).rejects.toMatchObject({ code: "permission-denied" });

  await expect(getDoc(requesterProfile())).resolves.toBeDefined();
  await expect(getDocs(query(collection(guestDb, "Events"), limit(1)))).resolves.toBeDefined();

  await denied("guest reads a profile", getDoc(requesterProfile(guestDb)));
  await denied("guest lists requests", getDocs(query(collection(guestDb, "Requests"), limit(1))));
  await denied("requester lists requesters", getDocs(query(collection(requesterDb, "Users", "Info", "Requesters"), limit(1))));
  await denied("requester lists all volunteers", getDocs(query(collection(requesterDb, "Users", "Info", "Volunteers"), limit(1))));
  await denied("requester lists requests", getDocs(query(collection(requesterDb, "Requests"), limit(1))));
  await denied("requester reads the counters", getDoc(doc(requesterDb, "Users", "Info")));
  await denied("requester reads a pending volunteer", getDoc(volunteerProfile(requesterDb)));
  await denied("pending volunteer reads a requester", getDoc(requesterProfile(volunteerDb)));
  await denied("requester assigns itself a match", updateDoc(requesterProfile(), { activeMatchId: `fake-${dev.id}` }));
  await denied("pending volunteer approves itself", updateDoc(volunteerProfile(), { approved: "true" }));
  await denied("requester notifies another user", setDoc(doc(collection(requesterDb, "notifications")), {
    userId: pendingVolunteer.uid,
    message: `Dev security probe ${dev.id}`,
    link: "https://example.com",
    read: false,
    createdAt: serverTimestamp(),
  }));
});
