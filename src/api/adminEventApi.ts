import { collection, doc, setDoc, Timestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { notifyEventUsers } from "../utils/adminEventNotifications";

import type { AdminEventFormValues } from "../types/adminEvent.types";

export const createAdminEvent = async (
  form: AdminEventFormValues,
): Promise<void> => {
  const eventRef = doc(collection(db, "Events"));
  const eventData = {
    ...form,
    status: "scheduled",
    Event_added_time: Timestamp.now(),
    scheduled_time: Timestamp.fromDate(new Date(form.scheduled_time)),
  };
  await setDoc(eventRef, eventData);
  await notifyEventUsers(`אירוע חדש: ${eventData.name}`, eventRef.id);
};
