import { useCallback, useRef, useState } from "react";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { createNotification } from "../api/volunteerDashboardApi";

import { ADMIN_CHAT_TARGET, notifyAdminsOfChatMessage } from "../utils/adminChatNotifications";
import { useRequestedChat } from "./useRequestedChat";
import { reportListenerError } from "../utils/firebaseErrors";
import { generateRandomId } from "../utils/firebaseHelpers";

import type {
  VolunteerDashboardAlert,
  VolunteerDashboardMatch,
  VolunteerDashboardProfile,
} from "../types/volunteerDashboard.types";

interface VolunteerChatMessage extends Record<string, unknown> {
  id?: string;
  senderId: string;
  text?: string;
}

interface UseVolunteerChatOptions {
  user: { uid: string } | null;
  matches: VolunteerDashboardMatch[];
  volProfile: VolunteerDashboardProfile;
  setAlertMessage: (alert: VolunteerDashboardAlert | null) => void;
}

export function useVolunteerChat({
  user,
  matches,
  volProfile,
  setAlertMessage,
}: UseVolunteerChatOptions) {
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState<VolunteerChatMessage[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const unsubChat = useRef<(() => void) | null>(null);
  const [showAdminChatPanel, setShowAdminChatPanel] = useState(false);
  const [adminMessages, setAdminMessages] = useState<VolunteerChatMessage[]>(
    [],
  );
  const [adminNewMsg, setAdminNewMsg] = useState("");

  const closeAdminChat = useCallback(() => {
    setShowAdminChatPanel(false);
    setAdminMessages([]);
    setAdminNewMsg("");
  }, []);

  const closeChat = useCallback(() => {
    setActiveMatchId(null);
    unsubChat.current?.();
    unsubChat.current = null;
    setMessages([]);
  }, []);

  const openChat = useCallback(
    async (matchId: string) => {
      if (!user) return;
      closeAdminChat();
      setActiveMatchId(matchId);

      const messagesRef = collection(db, "conversations", matchId, "messages");
      const messagesSnapshot = await getDocs(messagesRef);
      const batch = writeBatch(db);
      messagesSnapshot.docs.forEach((messageDoc) => {
        const messageData = messageDoc.data();
        if (messageData.senderId !== user.uid && !messageData.seenByOther) {
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();

      unsubChat.current?.();
      unsubChat.current = onSnapshot(
        query(messagesRef, orderBy("createdAt", "asc")),
        (snapshot) =>
          setMessages(
            snapshot.docs.map((messageDoc) => {
              const data = messageDoc.data();
              return {
                ...data,
                id: messageDoc.id,
                senderId:
                  typeof data.senderId === "string" ? data.senderId : "",
              };
            }),
          ),
        (error) => reportListenerError("Error listening to match chat:", error),
      );
    },
    [closeAdminChat, user],
  );

  const sendMessage = useCallback(async () => {
    if (!newMsg.trim() || !activeMatchId || !user) return;
    const currentMatch = matches.find((match) => match.id === activeMatchId);
    if (!currentMatch) {
      console.error("Could not find active match data to send notification.");
      return;
    }
    try {
      await addDoc(collection(db, "conversations", activeMatchId, "messages"), {
        text: newMsg.trim(),
        senderId: user.uid,
        createdAt: serverTimestamp(),
        seenByOther: false,
      });
      await createNotification(
        currentMatch.requesterId,
        `הודעה חדשה מ־${volProfile.fullName || "מתנדב"}`,
        `/requester-dashboard?chatWith=${activeMatchId}`,
      );
      setNewMsg("");
    } catch (error) {
      console.error("Error sending message or notification:", error);
      setAlertMessage({ message: "שגיאה בשליחת ההודעה", type: "error" });
    }
  }, [
    activeMatchId,
    matches,
    newMsg,
    setAlertMessage,
    user,
    volProfile.fullName,
  ]);

  const openAdminChat = useCallback(async () => {
    if (!user) return;
    if (unsubChat.current) closeChat();

    setAdminMessages([]);
    let conversationId = "";
    try {
      const userDoc = await getDoc(
        doc(db, "Users", "Info", "Volunteers", user.uid),
      );
      const userData = userDoc.data();
      if (!userData) throw new Error("Volunteer profile not found");
      conversationId = userData.conversationsWithAdminId;
      if (!conversationId) {
        conversationId = generateRandomId();
        await updateDoc(doc(db, "Users", "Info", "Volunteers", user.uid), {
          conversationsWithAdminId: conversationId,
        });
      }

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages",
      );
      const messagesSnapshot = await getDocs(messagesRef);
      const batch = writeBatch(db);
      messagesSnapshot.docs.forEach((messageDoc) => {
        const messageData = messageDoc.data();
        if (messageData.senderId === "1" && !messageData.seenByOther) {
          batch.update(messageDoc.ref, { seenByOther: true });
        }
      });
      await batch.commit();

      const snapshot = await getDocs(query(messagesRef, orderBy("timestamp")));
      setAdminMessages(
        snapshot.docs.map((messageDoc) => {
          const data = messageDoc.data();
          return {
            ...data,
            id: messageDoc.id,
            senderId: typeof data.senderId === "string" ? data.senderId : "",
          };
        }),
      );
    } catch (error) {
      console.error("Error opening admin chat:", error);
      setAlertMessage({
        message: "אירעה שגיאה בפתיחת הצ'אט. אנא נסה שוב",
        type: "error",
      });
    }
    setShowAdminChatPanel(true);
    setAdminNewMsg("");
  }, [closeChat, setAlertMessage, user]);

  // Notification links ask for the admin chat or for a match chat by its id.
  const openRequestedChat = useCallback(
    (target: string) => {
      if (target === ADMIN_CHAT_TARGET) {
        void openAdminChat();
        return true;
      }
      if (!matches.some((match) => match.id === target)) return false;
      void openChat(target);
      return true;
    },
    [matches, openAdminChat, openChat],
  );
  useRequestedChat(user !== null, openRequestedChat);

  const sendAdminMessage = useCallback(async () => {
    if (!adminNewMsg.trim() || !user) return;
    const userDoc = await getDoc(
      doc(db, "Users", "Info", "Volunteers", user.uid),
    );
    const userData = userDoc.data();
    if (!userData) throw new Error("Volunteer profile not found");
    const conversationId = userData.conversationsWithAdminId;
    if (!conversationId) {
      setAlertMessage({
        message: "אירעה שגיאה בשליחת ההודעה. אנא נסה שוב",
        type: "error",
      });
      return;
    }

    const message = {
      text: adminNewMsg.trim(),
      senderId: user.uid,
      timestamp: serverTimestamp(),
      seenByOther: false,
    };
    await addDoc(
      collection(db, "conversations", conversationId, "messages"),
      message,
    );
    setAdminMessages((previous) => [...previous, message]);
    setAdminNewMsg("");
    await notifyAdminsOfChatMessage(user.uid, volProfile.fullName);
  }, [adminNewMsg, setAlertMessage, user, volProfile.fullName]);

  return {
    activeMatchId,
    messages,
    newMsg,
    setNewMsg,
    showAdminChatPanel,
    adminMessages,
    adminNewMsg,
    setAdminNewMsg,
    closeAdminChat,
    closeChat,
    openChat,
    sendMessage,
    openAdminChat,
    sendAdminMessage,
  };
}
