import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "../config/firebaseConfig";

import type { CommunityEvent } from "../types/events.types";
import type {
  FirestoreError,
  QueryDocumentSnapshot,
  Unsubscribe,
} from "firebase/firestore";

const toEvent = (snapshot: QueryDocumentSnapshot): CommunityEvent => {
  return { id: snapshot.id, ...snapshot.data() } as CommunityEvent;
};

export const fetchUpcomingEvents = async (
  now = new Date(),
): Promise<CommunityEvent[]> => {
  const upcoming = query(
    collection(db, "Events"),
    where("scheduled_time", ">=", now),
    orderBy("scheduled_time", "asc"),
  );
  const snapshot = await getDocs(upcoming);
  return snapshot.docs.map(toEvent);
};

// Only changed events get a new object, so memoized cards of the others skip re-rendering.
export const subscribeToEvents = (
  onChange: (events: CommunityEvent[]) => void,
  onError: (error: FirestoreError) => void,
): Unsubscribe => {
  const known = new Map<string, CommunityEvent>();

  return onSnapshot(
    collection(db, "Events"),
    (snapshot) => {
      for (const change of snapshot.docChanges()) {
        if (change.type === "removed") known.delete(change.doc.id);
        else known.set(change.doc.id, toEvent(change.doc));
      }
      onChange([...known.values()]);
    },
    onError,
  );
};

export const setEventInterest = async (
  eventId: string,
  userId: string,
  interested: boolean,
): Promise<void> => {
  await updateDoc(doc(db, "Events", eventId), {
    interestedUsers: interested ? arrayUnion(userId) : arrayRemove(userId),
  });
};
