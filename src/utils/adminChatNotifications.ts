import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

// Admins share one chat identity, so their chat notifications share one inbox:
// every admin's bell also lists the notifications addressed to this id.
export const ADMIN_INBOX_ID = "admins";

// Notification links open a chat through ?chatWith=<target>: a match id, a user's
// uid on the admin dashboard, or this value for the user's chat with the admins.
export const CHAT_PARAM = "chatWith";
export const ADMIN_CHAT_TARGET = "admin";

const USER_DASHBOARDS = {
  requester: "/requester-dashboard",
  volunteer: "/volunteer-dashboard",
} as const;

// A failed notification must never fail the chat message it announces.
async function notify(
  userId: string,
  message: string,
  link: string,
): Promise<void> {
  try {
    await addDoc(collection(db, "notifications"), {
      userId,
      message,
      link,
      createdAt: serverTimestamp(),
      read: false,
    });
  } catch (error) {
    console.error("Error creating admin chat notification:", error);
  }
}

export const notifyAdminsOfChatMessage = (
  senderId: string,
  senderName: string | undefined,
): Promise<void> => {
  return notify(
    ADMIN_INBOX_ID,
    `הודעה חדשה בצ'אט עם מנהל מ־${senderName || "משתמש"}`,
    `/admin-dashboard?${CHAT_PARAM}=${senderId}`,
  );
};

export const notifyUserOfAdminChatMessage = (
  userId: string,
  role: string | undefined,
): Promise<void> => {
  const link =
    role === "volunteer"
      ? USER_DASHBOARDS.volunteer
      : USER_DASHBOARDS.requester;
  return notify(
    userId,
    "הודעה חדשה מהמנהל",
    `${link}?${CHAT_PARAM}=${ADMIN_CHAT_TARGET}`,
  );
};
