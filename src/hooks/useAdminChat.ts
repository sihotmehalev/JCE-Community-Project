import { useCallback, useRef, useState } from "react";

import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

import { db } from "../config/firebaseConfig";

import { notifyUserOfAdminChatMessage } from "../utils/adminChatNotifications";
import { generateRandomId } from "../utils/firebaseHelpers";

import type { AdminPerson } from "../types/admin.types";

interface ChatMessage extends Record<string, unknown> {
  id: string;
  senderId: string;
  text: string;
}

export function useAdminChat(onError: (message: string) => void) {
  const [selectedUser, setSelectedUser] = useState<AdminPerson | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const sendInProgress = useRef(false);

  const openChat = useCallback(async (user: AdminPerson) => {
    setSelectedUser(user);
    setMessages([]);
    try {
      if (user.conversationsWithAdminId) {
        const messageCollection = collection(
          db,
          "conversations",
          user.conversationsWithAdminId,
          "messages",
        );
        const snapshot = await getDocs(messageCollection);
        const batch = writeBatch(db);
        let hasUnreadMessages = false;
        snapshot.docs.forEach(message => {
          const data = message.data();
          if (data.senderId !== "1" && !data.seenByOther) {
            batch.update(message.ref, { seenByOther: true });
            hasUnreadMessages = true;
          }
        });
        if (hasUnreadMessages) await batch.commit();

        const orderedMessages = await getDocs(query(
          messageCollection,
          orderBy("timestamp"),
        ));
        setMessages(orderedMessages.docs.map(message => {
          const data = message.data();
          return {
            ...data,
            id: message.id,
            senderId: typeof data.senderId === "string" ? data.senderId : "",
            text: typeof data.text === "string" ? data.text : "",
          };
        }));
      }
      setIsOpen(true);
    } catch (error) {
      console.error("Error opening admin chat:", error);
      onError("שגיאה בפתיחת הצ'אט");
    }
  }, [onError]);

  const closeChat = useCallback(() => {
    setSelectedUser(null);
    setIsOpen(false);
    setNewMessage("");
    setMessages([]);
  }, []);

  const sendMessage = useCallback(async () => {
    const text = newMessage.trim();
    if (!text || !selectedUser || sendInProgress.current) return;
    sendInProgress.current = true;
    try {
      let conversationId = selectedUser.conversationsWithAdminId;
      if (!conversationId) {
        conversationId = generateRandomId();
        const userRoleCollection = selectedUser.role === "volunteer" ? "Volunteers" : "Requesters";
        await updateDoc(
          doc(db, "Users", "Info", userRoleCollection, selectedUser.id),
          { conversationsWithAdminId: conversationId },
        );
        setSelectedUser(previous => previous
          ? { ...previous, conversationsWithAdminId: conversationId }
          : previous);
      }
      const message = {
        text,
        senderId: "1",
        timestamp: serverTimestamp(),
        seenByOther: false,
      };
      const messageRef = await addDoc(
        collection(db, "conversations", conversationId, "messages"),
        message,
      );
      setMessages(previous => [...previous, { ...message, id: messageRef.id }]);
      setNewMessage("");
      await notifyUserOfAdminChatMessage(selectedUser.id, selectedUser.role);
    } catch (error) {
      console.error("Error sending admin chat message:", error);
      onError("שגיאה בשליחת ההודעה");
    } finally {
      sendInProgress.current = false;
    }
  }, [newMessage, onError, selectedUser]);

  return {
    selectedUser,
    isOpen,
    messages,
    newMessage,
    setNewMessage,
    openChat,
    closeChat,
    sendMessage,
  };
}
