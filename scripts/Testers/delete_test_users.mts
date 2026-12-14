import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { maintenanceApp } from "../maintenanceApp.mts";

const auth = getAuth(maintenanceApp);
const db = getFirestore(maintenanceApp);

function isTestEmail(email: string | undefined): email is string {
  return email !== undefined && /^(req|vol)\d+t@test\.com$/.test(email);
}

async function deleteFirestoreData(uid: string, isRequester: boolean) {
  const userPath = isRequester
    ? `Users/Info/Requesters/${uid}`
    : `Users/Info/Volunteers/${uid}`;

  // Delete user profile document
  await db.doc(userPath).delete();
  console.log(`🗑️ Deleted Firestore document: ${userPath}`);

  // If requester — delete all related Requests
  if (isRequester) {
    const requests = await db
      .collection("Requests")
      .where("requesterId", "==", uid)
      .get();

    for (const doc of requests.docs) {
      await doc.ref.delete();
      console.log(`🗑️ Deleted related request: ${doc.id}`);
    }
  }
}

async function deleteTestUsers() {
  let nextPageToken: string | undefined;

  do {
    const result = await auth.listUsers(1000, nextPageToken);
    for (const user of result.users) {
      if (!isTestEmail(user.email)) continue;
      const isRequester = user.email.startsWith("req");

      console.log(`🔍 Deleting: ${user.email}`);
      await deleteFirestoreData(user.uid, isRequester);
      await auth.deleteUser(user.uid);
      console.log(`✅ Deleted Auth user: ${user.email}`);
    }

    nextPageToken = result.pageToken;
  } while (nextPageToken);

  console.log("✅ All test users and related Firestore data deleted.");
}

await deleteTestUsers();
