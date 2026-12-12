import { createContext } from "react";
import type { User } from "firebase/auth";
import type { UserRole } from "../../utils/userRole";

export interface AuthState {
  // "loading" until the signed-in user's role lookup finishes.
  status: "loading" | "ready";
  user: User | null;
  role: UserRole | null;
}

export interface AuthContextValue extends AuthState {
  refreshRole: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
