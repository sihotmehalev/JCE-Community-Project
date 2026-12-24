//Lib
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
//Config
import { auth } from "../../config/firebaseConfig";
//Utils
import { findUserRole } from "../../utils/userRole";
//Context
import { AuthContext } from "./AuthContext";
//Types
import type { ReactNode } from "react";
import type { User } from "firebase/auth";
import type { UserRole } from "../../types/userRole.types";
import type { AuthState } from "../../types/authState.types";

interface AuthProviderProps {
  children: ReactNode;
}

const INITIAL_STATE: AuthState = { status: "loading", user: null, role: null };

export default function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  const latestLookup = useRef(0);

  const loadRole = useCallback(async (user: User | null) => {
    const lookup = ++latestLookup.current;
    if (!user) {
      setState({ status: "ready", user: null, role: null });
      return;
    }

    setState({ status: "loading", user, role: null });
    let role: UserRole | null = null;
    try {
      role = (await findUserRole(user.uid))?.role ?? null;
    } catch (error) {
      // A lookup that the user signed out of fails without credentials; only
      // a failure for the user who is still signed in is worth reporting.
      if (auth.currentUser?.uid === user.uid) {
        console.error("[AuthProvider] Failed to load the user role:", error);
      }
    }
    // Ignore the result if the user signed in or out while it was loading.
    if (lookup === latestLookup.current) {
      setState({ status: "ready", user, role });
    }
  }, []);

  useEffect(
    () => onAuthStateChanged(auth, (user) => void loadRole(user)),
    [loadRole],
  );

  const refreshRole = useCallback(() => loadRole(auth.currentUser), [loadRole]);

  const value = useMemo(
    () => ({ ...state, refreshRole }),
    [state, refreshRole],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
