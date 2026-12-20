import { deleteDoc, doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export const cancelMatch = async (matchId: string): Promise<void> => {
  const matchSnapshot = await getDoc(doc(db, "Matches", matchId));
  if (!matchSnapshot.exists()) throw new Error("Match not found");

  const match = matchSnapshot.data();
  const volunteerId = match.volunteerId;
  const requesterId = match.requesterId;
  const requestId = match.requestId;
  if (
    typeof volunteerId !== "string" ||
    typeof requesterId !== "string" ||
    typeof requestId !== "string"
  ) {
    throw new Error("Match is missing a participant or request id");
  }

  const volunteerSnapshot = await getDoc(
    doc(db, "Users", "Info", "Volunteers", volunteerId),
  );
  const activeMatchIds = volunteerSnapshot.data()?.activeMatchIds;
  const updatedMatches = Array.isArray(activeMatchIds)
    ? activeMatchIds.filter((id) => id !== matchId)
    : [];

  await Promise.all([
    deleteDoc(doc(db, "Matches", matchId)),
    // A stale matchId would expose the old conversation id to pool volunteers.
    updateDoc(doc(db, "Requests", requestId), {
      status: "waiting_for_first_approval",
      volunteerId: null,
      matchId: null,
    }),
    updateDoc(doc(db, "Users", "Info", "Requesters", requesterId), {
      activeMatchId: null,
    }),
    updateDoc(doc(db, "Users", "Info", "Volunteers", volunteerId), {
      activeMatchIds: updatedMatches,
    }),
  ]);
};
