import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../../config/firebaseConfig";

export async function notifyEventUsers(message: string, eventId: string): Promise<void> {
  const [volunteers, requesters] = await Promise.all([
    getDocs(query(collection(db, "Users", "Info", "Volunteers"))),
    getDocs(query(collection(db, "Users", "Info", "Requesters"))),
  ]);
  const batch = writeBatch(db);
  const notification = {
    message,
    link: `/events?eventId=${eventId}`,
    createdAt: serverTimestamp(),
    read: false,
  };

  for (const user of [...volunteers.docs, ...requesters.docs]) {
    batch.set(doc(collection(db, "notifications")), { ...notification, userId: user.id });
  }

  await batch.commit();
}
