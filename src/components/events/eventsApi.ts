import { collection, getDocs, orderBy, query, where } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import type { CommunityEvent } from "./types";

export async function fetchUpcomingEvents(now = new Date()): Promise<CommunityEvent[]> {
  const upcoming = query(
    collection(db, "Events"),
    where("scheduled_time", ">=", now),
    orderBy("scheduled_time", "asc"),
  );
  const snapshot = await getDocs(upcoming);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as CommunityEvent);
}
