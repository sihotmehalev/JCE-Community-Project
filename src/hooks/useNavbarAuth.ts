import { useEffect, useState } from "react";

import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";

import type { UserRole } from "../utils/userRole";

interface NavbarAuth {
  user: User | null;
  role: UserRole | null;
  logout: () => Promise<void>;
}

export function useNavbarAuth(): NavbarAuth {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setRole(null);
        return;
      }

      setUser(firebaseUser);
      const uid = firebaseUser.uid;
      let userRole: UserRole | null = null;

      try {
        if (auth.currentUser?.uid !== uid) {
          console.warn(
            "[Navbar] User signed out during role check. Aborting role fetch.",
          );
          setUser(null);
          setRole(null);
          return;
        }

        let userRef = doc(
          db,
          "Users",
          "Info",
          "Admins",
          "Level",
          "FirstLevel",
          uid,
        );
        let snapshot = await getDoc(userRef);
        if (snapshot.exists()) userRole = "admin-first";

        if (!userRole && auth.currentUser?.uid === uid) {
          userRef = doc(
            db,
            "Users",
            "Info",
            "Admins",
            "Level",
            "SecondLevel",
            uid,
          );
          snapshot = await getDoc(userRef);
          if (snapshot.exists()) userRole = "admin-second";
        }

        if (!userRole && auth.currentUser?.uid === uid) {
          userRef = doc(db, "Users", "Info", "Volunteers", uid);
          snapshot = await getDoc(userRef);
          if (snapshot.exists()) userRole = "volunteer";
        }

        if (!userRole && auth.currentUser?.uid === uid) {
          userRef = doc(db, "Users", "Info", "Requesters", uid);
          snapshot = await getDoc(userRef);
          if (snapshot.exists()) userRole = "requester";
        }

        if (auth.currentUser?.uid === uid) {
          if (userRole) {
            setRole(userRole);
          } else {
            console.warn(
              `[Navbar] User ${uid} authenticated but no role found in Firestore.`,
            );
            setRole(null);
          }
        } else {
          setUser(null);
          setRole(null);
        }
      } catch (error) {
        // Registration signs the new user out while this lookup is still running,
        // and the lookup then fails without credentials. That is not an error.
        if (auth.currentUser?.uid === uid) {
          console.error("[Navbar] Error fetching user role:", error);
        }
        setUser(null);
        setRole(null);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const logout = async (): Promise<void> => {
    try {
      await signOut(auth);
      setUser(null);
      setRole(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return { user, role, logout };
}
