import {
  arrayUnion,
  doc,
  getDoc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { generateRandomId } from "../utils/firebaseHelpers";

import {
  createNotification,
  sendMatchConfirmationEmail,
  sendMatchDeclineEmail,
} from "../utils/adminNotifications";

import type { AdminPerson, AdminRecord } from "../types/admin.types";

export const approveVolunteer = async (id: string): Promise<void> => {
  await updateDoc(doc(db, "Users", "Info", "Volunteers", id), {
    approved: "true",
  });
  await setDoc(
    doc(db, "Users", "Info"),
    { Volunteers: increment(1) },
    { merge: true },
  );
};

export const declineVolunteer = async (id: string): Promise<void> => {
  await updateDoc(doc(db, "Users", "Info", "Volunteers", id), {
    approved: "declined",
  });
};

export const approveMatchRequest = async (
  request: AdminRecord,
  requester: AdminPerson,
  volunteer: AdminPerson,
): Promise<void> => {
  if (!request.requesterId || !request.volunteerId) {
    throw new Error("The approval request is missing a participant id");
  }

  const batch = writeBatch(db);
  const matchId = generateRandomId();
  batch.set(doc(db, "Matches", matchId), {
    volunteerId: request.volunteerId,
    requesterId: request.requesterId,
    requestId: request.id,
    status: "active",
    startDate: new Date(),
    endDate: null,
    totalSessions: 0,
    notes: "",
  });
  batch.update(doc(db, "Requests", request.id), {
    status: "matched",
    matchId,
    matchedAt: new Date(),
  });
  batch.update(doc(db, "Users", "Info", "Volunteers", request.volunteerId), {
    activeMatchIds: arrayUnion(matchId),
  });
  batch.update(doc(db, "Users", "Info", "Requesters", request.requesterId), {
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

export const declineMatchRequest = async (
  requestId: string,
  requester: AdminPerson | undefined,
  volunteer: AdminPerson | undefined,
): Promise<void> => {
  const requestRef = doc(db, "Requests", requestId);
  const snapshot = await getDoc(requestRef);
  const request = snapshot.data();
  const volunteerId = request?.volunteerId;
  const requesterId = request?.requesterId;
  if (typeof volunteerId !== "string" || typeof requesterId !== "string") {
    throw new Error("The approval request is missing a participant id");
  }

  await updateDoc(requestRef, {
    status: "waiting_for_first_approval",
    declinedVolunteers: arrayUnion(volunteerId),
    declinedAt: new Date(),
    volunteerId: null,
    matchId: null,
    matchedAt: null,
  });
  if (requester && volunteer) {
    sendMatchDeclineEmail(
      requester.fullName,
      volunteer.fullName,
      requester.email,
    );
    sendMatchDeclineEmail(
      volunteer.fullName,
      requester.fullName,
      volunteer.email,
    );
  }
};
