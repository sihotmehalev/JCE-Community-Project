import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../../config/firebaseConfig";
import type { AdminEventFormValues } from "./types";

export async function createAdminEvent(form: AdminEventFormValues): Promise<void> {
  const eventRef = doc(collection(db, "Events"));
  const eventData = {
    ...form,
    status: "scheduled",
    Event_added_time: Timestamp.now(),
    scheduled_time: Timestamp.fromDate(new Date(form.scheduled_time)),
  };
  await setDoc(eventRef, eventData);

  const batch = writeBatch(db);
  const [volunteers, requesters] = await Promise.all([
    getDocs(query(collection(db, "Users", "Info", "Volunteers"))),
    getDocs(query(collection(db, "Users", "Info", "Requesters"))),
  ]);
  const message = `אירוע חדש: ${eventData.name}`;
  const link = `/events?eventId=${eventRef.id}`;

  for (const user of [...volunteers.docs, ...requesters.docs]) {
    batch.set(doc(collection(db, "notifications")), {
      userId: user.id,
      message,
      link,
      createdAt: serverTimestamp(),
      read: false,
    });
  }

  await batch.commit();
}
