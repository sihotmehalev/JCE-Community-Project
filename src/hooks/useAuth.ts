import { use } from "react";

import { AuthContext } from "../context/auth/AuthContext";

import type { AuthContextValue } from "../types/authState.types";

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>.");
  return context;
}
