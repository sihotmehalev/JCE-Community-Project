import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type Query,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { parseSharedProfileConfig } from "../utils/volunteerDashboardUtils";

import type { SharedProfileConfig } from "../types/requesterDashboard.types";
import type {
  VolunteerDashboardRequest,
  VolunteerDashboardRequester,
} from "../types/volunteerDashboard.types";

export const fetchRequester = async (
  uid: string | undefined,
): Promise<VolunteerDashboardRequester | null> => {
  if (!uid) {
    console.warn("fetchRequester called with invalid UID. Returning null.");
    return null;
  }

  const requesterRef = doc(db, "Users", "Info", "Requesters", uid);
  try {
    const snapshot = await getDoc(requesterRef);
    if (!snapshot.exists()) return null;

    return { id: uid, ...snapshot.data() };
  } catch (error) {
    console.error("[DEBUG] fetchRequester error:", error);
    return null;
  }
};

// Follows a Requests query and the profile of each request's requester, so the list
// also updates when a requester changes their profile, not only when a request changes.
export const watchRequestsWithRequesters = (
  requestsQuery: Query,
  include: (request: DocumentData, requester: VolunteerDashboardRequester) => boolean,
  onChange: (requests: VolunteerDashboardRequest[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe => {
  // undefined: still loading. null: missing or unreadable.
  const profiles = new Map<string, VolunteerDashboardRequester | null | undefined>();
  const stopProfile = new Map<string, Unsubscribe>();
  let requests: { id: string; data: DocumentData }[] = [];

  const emit = () => {
    if (requests.some(({ data }) => profiles.get(data.requesterId) === undefined)) return;
    onChange(requests.flatMap(({ id, data }) => {
      const requester = profiles.get(data.requesterId);
      return requester && include(data, requester) ? [{ id, ...data, requester }] : [];
    }));
  };

  const stopRequests = onSnapshot(
    requestsQuery,
    (snapshot) => {
      requests = snapshot.docs
        .map((requestDoc) => ({ id: requestDoc.id, data: requestDoc.data() }))
        .filter(({ data }) => typeof data.requesterId === "string" && data.requesterId);
      const wanted = new Set<string>(requests.map(({ data }) => data.requesterId));
      for (const [uid, stop] of stopProfile) {
        if (wanted.has(uid)) continue;
        stop();
        stopProfile.delete(uid);
        profiles.delete(uid);
      }
      for (const uid of wanted) {
        if (stopProfile.has(uid)) continue;
        stopProfile.set(uid, onSnapshot(
          doc(db, "Users", "Info", "Requesters", uid),
          (profile) => {
            profiles.set(uid, profile.exists() ? { id: uid, ...profile.data() } : null);
            emit();
          },
          (error) => {
            console.error("Error listening to requester profile:", error);
            profiles.set(uid, null);
            emit();
          },
        ));
      }
      emit();
    },
    onError,
  );

  return () => {
    stopRequests();
    stopProfile.forEach((stop) => stop());
    stopProfile.clear();
  };
};

export const createNotification = async (
  userId: string | undefined,
  message: string,
  link: string,
): Promise<void> => {
  if (!userId) return;

  try {
    await addDoc(collection(db, "notifications"), {
      userId,
      message,
      link,
      createdAt: serverTimestamp(),
      read: false,
    });
  } catch (error) {
    console.error("Error creating notification:", error);
  }
};

export const fetchRequesterAdminConfig =
  async (): Promise<SharedProfileConfig> => {
    const configRef = doc(db, "admin_form_configs", "requester_config");
    const snapshot = await getDoc(configRef);
    return snapshot.exists()
      ? parseSharedProfileConfig(snapshot.data())
      : { customFields: [] };
  };

export const completeVolunteerSession = async (
  sessionId: string,
  summary: string,
): Promise<void> => {
  await updateDoc(doc(db, "Sessions", sessionId), {
    status: "completed",
    sessionSummary: summary,
    completedAt: serverTimestamp(),
  });
};
