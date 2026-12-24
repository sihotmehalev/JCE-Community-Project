import { useCallback, useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { auth, db } from "../config/firebaseConfig";
import { ADMIN_INBOX_ID } from "../utils/adminChatNotifications";

import type { UserRole } from "../utils/userRole";
import type { NavbarNotification } from "../types/navbarNotification.types";

// Admins also see the shared inbox that users' admin-chat messages notify.
function ownedBy(uid: string, role: UserRole | null) {
  return role === "admin-first" || role === "admin-second"
    ? where("userId", "in", [uid, ADMIN_INBOX_ID])
    : where("userId", "==", uid);
}

interface NavbarNotifications {
  notifications: NavbarNotification[];
  unreadCount: number;
  isOpen: boolean;
  toggleOpen: () => void;
  close: () => void;
  clearAll: () => Promise<void>;
}

export function useNavbarNotifications(
  user: User | null,
  role: UserRole | null,
): NavbarNotifications {
  const [notifications, setNotifications] = useState<NavbarNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!user || !role) {
      setNotifications([]);
      return;
    }

    const notificationsQuery = query(
      collection(db, "notifications"),
      ownedBy(user.uid, role),
      orderBy("createdAt", "desc"),
    );
    const unsubscribe = onSnapshot(
      notificationsQuery,
      (snapshot) => {
        setNotifications(
          snapshot.docs.map((notification) => ({
            id: notification.id,
            ...notification.data(),
          })),
        );
      },
      (error) => {
        console.error("[Navbar] Error listening to notifications:", error);
        if (
          error instanceof FirebaseError &&
          (error.code === "permission-denied" ||
            error.code === "unauthenticated")
        ) {
          console.warn(
            "[Navbar] Permission denied for notifications, user might be signing out or auth state is inconsistent.",
          );
        }
      },
    );

    return () => unsubscribe();
  }, [user, role]);

  const markAllRead = async (): Promise<void> => {
    if (!auth.currentUser || notifications.every(({ read }) => read)) return;

    const batch = writeBatch(db);
    notifications
      .filter(({ read }) => !read)
      .forEach(({ id }) => {
        batch.update(doc(db, "notifications", id), { read: true });
      });

    try {
      if (auth.currentUser) {
        await batch.commit();
      } else {
        console.warn(
          "[Navbar] User signed out before markAllRead could commit.",
        );
      }
    } catch (error) {
      console.error("[Navbar] Error marking all notifications as read:", error);
    }
  };

  const toggleOpen = (): void => {
    if (!isOpen) void markAllRead();
    setIsOpen(!isOpen);
  };

  const clearAll = async (): Promise<void> => {
    if (!auth.currentUser || notifications.length === 0) return;

    const batch = writeBatch(db);
    const currentUserId = auth.currentUser.uid;
    const userNotificationsQuery = query(
      collection(db, "notifications"),
      ownedBy(currentUserId, role),
    );

    try {
      const snapshot = await getDocs(userNotificationsQuery);
      snapshot.forEach((notification) => {
        batch.delete(notification.ref);
      });
      if (auth.currentUser) {
        await batch.commit();
        setIsOpen(false);
      } else {
        console.warn(
          "[Navbar] User signed out before clearAllNotifications could commit.",
        );
      }
    } catch (error) {
      console.error("Error clearing all notifications:", error);
    }
  };

  return {
    notifications,
    unreadCount: notifications.filter(({ read }) => !read).length,
    isOpen,
    toggleOpen,
    close,
    clearAll,
  };
}
