import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { notifyEventUsers } from "../utils/adminEventNotifications";

import type { Unsubscribe } from "firebase/firestore";
import type {
  AdminEventEditForm,
  AdminEventRecord,
} from "../types/adminEvent.types";

const asText = (value: unknown): string =>
  typeof value === "string" ? value : "";

const asDate = (value: unknown): Date | null => {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const readAdminEvent = (
  id: string,
  data: Record<string, unknown>,
): AdminEventRecord => {
  return {
    ...data,
    id,
    name: asText(data.name),
    description: asText(data.description),
    location: asText(data.location),
    Contact_info: asText(data.Contact_info),
    mail: asText(data.mail),
    image: asText(data.image),
    status: asText(data.status),
    scheduled_time: asDate(data.scheduled_time),
  };
};

export const subscribeToAdminEvents = (
  onEvents: (events: AdminEventRecord[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const eventsQuery = query(
    collection(db, "Events"),
    orderBy("scheduled_time", "desc"),
  );
  return onSnapshot(
    eventsQuery,
    (snapshot) =>
      onEvents(
        snapshot.docs.map((event) => readAdminEvent(event.id, event.data())),
      ),
    onError,
  );
};

export const cleanupPastAdminEvents = async (
  now = new Date(),
): Promise<number> => {
  const pastEventsQuery = query(
    collection(db, "Events"),
    where("scheduled_time", "<", Timestamp.fromDate(now)),
    orderBy("scheduled_time", "desc"),
  );
  const snapshot = await getDocs(pastEventsQuery);
  const retainedEvents = snapshot.docs.slice(0, 6);
  const eventsToDelete = snapshot.docs.slice(6);
  const batch = writeBatch(db);
  let hasWrites = false;

  for (const event of retainedEvents) {
    if (event.data().status === "Passed") continue;
    batch.update(event.ref, { status: "Passed" });
    hasWrites = true;
  }
  for (const event of eventsToDelete) {
    batch.delete(event.ref);
    hasWrites = true;
  }

  if (hasWrites) await batch.commit();
  return eventsToDelete.length;
};

export const deleteAdminEvent = async (eventId: string): Promise<void> => {
  const eventRef = doc(db, "Events", eventId);
  const eventSnapshot = await getDoc(eventRef);
  const eventName = eventSnapshot.exists()
    ? asText(eventSnapshot.data().name) || "אירוע"
    : "אירוע";
  await deleteDoc(eventRef);
  await notifyEventUsers(`האירוע '${eventName}' בוטל.`, eventId);
};

export const updateAdminEvent = async (
  eventId: string,
  form: AdminEventEditForm,
): Promise<void> => {
  const scheduledTime =
    form.scheduled_time instanceof Timestamp
      ? form.scheduled_time
      : Timestamp.fromDate(
          form.scheduled_time instanceof Date
            ? form.scheduled_time
            : new Date(form.scheduled_time),
        );
  await updateDoc(doc(db, "Events", eventId), {
    ...form,
    id: eventId,
    scheduled_time: scheduledTime,
  });

  const message =
    form.status === "cancelled"
      ? `האירוע '${form.name}' בוטל.`
      : `האירוע '${form.name}' עודכן. בדקו את הפרטים החדשים.`;
  await notifyEventUsers(message, eventId);
};
