import {
  arrayRemove,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import type { AdminPerson } from "../types/admin.types";
import type { WriteBatch } from "firebase/firestore";

const UNMATCHED_REQUEST = {
  status: "waiting_for_first_approval",
  volunteerId: null,
  matchedAt: null,
  matchId: null,
};

const requesterRef = (id: string) => doc(db, "Users", "Info", "Requesters", id);
const volunteerRef = (id: string) => doc(db, "Users", "Info", "Volunteers", id);
const matchRef = (id: string) => doc(db, "Matches", id);
const conversationRef = (id: string) => doc(db, "conversations", id);

const getRequestsOf = (requesterId: string) =>
  getDocs(
    query(collection(db, "Requests"), where("requesterId", "==", requesterId)),
  );

const readString = (value: unknown): string | null =>
  typeof value === "string" ? value : null;

const readStrings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

export const deleteAdminUser = async (user: AdminPerson): Promise<void> => {
  const batch = writeBatch(db);
  if (user.role === "requester") await addRequesterDeletion(batch, user.id);
  else await addVolunteerDeletion(batch, user.id);
  await batch.commit();
};

const addRequesterDeletion = async (
  batch: WriteBatch,
  requesterId: string,
): Promise<void> => {
  const requester = await getDoc(requesterRef(requesterId));
  if (!requester.exists()) return;

  const matchId = readString(requester.data().activeMatchId);
  if (matchId) await addRequesterMatchDeletion(batch, matchId);

  const requests = await getRequestsOf(requesterId);
  requests.forEach((request) => batch.delete(request.ref));
  batch.delete(requester.ref);
};

const addRequesterMatchDeletion = async (
  batch: WriteBatch,
  matchId: string,
): Promise<void> => {
  const match = await getDoc(matchRef(matchId));
  if (!match.exists()) return;
  batch.delete(match.ref);

  const volunteerId = readString(match.data().volunteerId);
  if (!volunteerId) return;
  batch.delete(conversationRef(matchId));
  batch.update(volunteerRef(volunteerId), {
    activeMatchIds: arrayRemove(matchId),
  });
};

const addVolunteerDeletion = async (
  batch: WriteBatch,
  volunteerId: string,
): Promise<void> => {
  const volunteer = await getDoc(volunteerRef(volunteerId));
  if (!volunteer.exists()) return;

  const matchIds = readStrings(volunteer.data().activeMatchIds);
  await Promise.all(
    matchIds.map((matchId) => addVolunteerMatchDeletion(batch, matchId)),
  );
  batch.delete(volunteer.ref);
};

const addVolunteerMatchDeletion = async (
  batch: WriteBatch,
  matchId: string,
): Promise<void> => {
  const match = await getDoc(matchRef(matchId));
  if (!match.exists()) return;

  const requesterId = readString(match.data().requesterId);
  if (!requesterId)
    throw new Error(`Match ${matchId} is missing its requester id`);

  batch.delete(conversationRef(matchId));
  batch.delete(match.ref);
  batch.update(requesterRef(requesterId), { activeMatchId: null });

  const requests = await getRequestsOf(requesterId);
  requests.forEach((request) => batch.update(request.ref, UNMATCHED_REQUEST));
};
