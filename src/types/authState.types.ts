import type { User } from "firebase/auth";
import { UserRole } from "./userRole.types";

export interface AuthState {
  // "loading" until the signed-in user's role lookup finishes.
  status: "loading" | "ready";
  user: User | null;
  role: UserRole | null;
}

export interface AuthContextValue extends AuthState {
  refreshRole: () => Promise<void>;
}
