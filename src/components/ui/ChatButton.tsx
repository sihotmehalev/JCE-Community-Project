import { useEffect, useState } from "react";

import { collection, onSnapshot, query, waitForPendingWrites, where } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { reportListenerError } from "../../utils/firebaseErrors";

import Button from "./Button";

import type { ButtonVariant } from "../../types/ButtonVariant.type";
import type { Unsubscribe } from "firebase/firestore";
import type { MouseEventHandler, ReactNode } from "react";
interface ChatButtonProps {
  conversationId?: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
  children: ReactNode;
  currentUserId?: string;
  otherUserId?: string;
  variant?: ButtonVariant;
  className?: string;
}

export default function ChatButton({
  conversationId,
  onClick,
  children,
  currentUserId,
  otherUserId,
  variant,
  className = "",
}: ChatButtonProps) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!conversationId || !currentUserId || !otherUserId) {
      setUnreadCount(0);
      return;
    }

    const messagesRef = collection(
      db,
      "conversations",
      conversationId,
      "messages",
    );
    const unreadMessagesQuery = query(
      messagesRef,
      where("senderId", "==", otherUserId),
      where("seenByOther", "==", false),
    );

    // A new admin chat id reaches the UI before the profile write commits, and the rules read the committed profile.
    let unsubscribe: Unsubscribe | undefined;
    let cancelled = false;
    waitForPendingWrites(db).then(
      () => {
        if (cancelled) return;
        unsubscribe = onSnapshot(
          unreadMessagesQuery,
          (snapshot) => setUnreadCount(snapshot.size),
          (error) => {
            reportListenerError(
              `Error fetching unread count for convo ${conversationId}:`,
              error,
            );
            setUnreadCount(0);
          },
        );
      },
      (error) => console.error("Error waiting for pending chat writes:", error),
    );
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [conversationId, currentUserId, otherUserId]);

  return (
    <Button
      onClick={onClick}
      variant={variant}
      className={`relative ${className}`}
    >
      {children}
      {unreadCount > 0 && (
        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center min-w-[20px]">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Button>
  );
}
