import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { generateRandomId } from "../utils/firebaseHelpers";
import {
  createNotification,
  sendMatchConfirmationEmail,
} from "../utils/adminNotifications";

import type { AdminPerson } from "../types/admin.types";

export const createManualMatch = async (
  requester: AdminPerson,
  volunteer: AdminPerson,
): Promise<void> => {
  const batch = writeBatch(db);
  const matchId = generateRandomId();
  const existing = await getDocs(
    query(
      collection(db, "Requests"),
      where("requesterId", "==", requester.id),
      where("status", "in", [
        "waiting_for_first_approval",
        "declined",
        "waiting_for_reassignment",
      ]),
    ),
  );

  const requestId = existing.docs[0]?.id ?? generateRandomId();

  const now = new Date();
  if (existing.empty) {
    batch.set(doc(db, "Requests", requestId), {
      requesterId: requester.id,
      volunteerId: volunteer.id,
      status: "matched",
      createdAt: now,
      messageRequest: "Manual match by admin",
      personal: false,
      matchId,
    });
  } else {
    batch.update(doc(db, "Requests", requestId), {
      volunteerId: volunteer.id,
      status: "matched",
      matchedAt: now,
      matchId,
    });
  }

  batch.set(doc(db, "Matches", matchId), {
    volunteerId: volunteer.id,
    requesterId: requester.id,
    requestId,
    status: "active",
    startDate: now,
    endDate: null,
    totalSessions: 0,
    notes: "Manual match by admin",
  });
  batch.update(doc(db, "Users", "Info", "Volunteers", volunteer.id), {
    activeMatchIds: arrayUnion(matchId),
  });
  batch.update(doc(db, "Users", "Info", "Requesters", requester.id), {
    activeMatchId: matchId,
  });
  await batch.commit();
  
  await Promise.all([
    createNotification(
      requester.id,
      `נוצרה עבורך התאמה חדשה עם ${volunteer.fullName || "מתנדב/ת"}!`,
      "/requester-dashboard",
    ),
    createNotification(
      volunteer.id,
      `נוצרה עבורך התאמה חדשה עם ${requester.fullName || "פונה"}!`,
      "/volunteer-dashboard",
    ),
  ]);
  sendMatchConfirmationEmail(
    requester.fullName,
    volunteer.fullName,
    requester.email,
  );
  sendMatchConfirmationEmail(
    volunteer.fullName,
    requester.fullName,
    volunteer.email,
  );
};
