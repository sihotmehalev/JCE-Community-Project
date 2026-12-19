import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { parseSharedProfileConfig } from "../utils/volunteerDashboardUtils";

import type { SharedProfileConfig } from "../types/requesterDashboard.types";
import type { VolunteerDashboardRequester } from "../types/volunteerDashboard.types";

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
