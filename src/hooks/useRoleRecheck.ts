import { useEffect, useState } from "react";

import { useAuth } from "./useAuth";

interface Recheck {
  uid: string;
  done: boolean;
}

/**
 * The role is looked up on sign-in, which can happen before a new account's
 * profile is saved. Looks a missing role up once more per user and returns
 * whether that recheck is still running.
 */
export function useRoleRecheck(): boolean {
  const { status, user, role, refreshRole } = useAuth();
  const [recheck, setRecheck] = useState<Recheck | null>(null);

  const uid = user?.uid ?? null;
  const started = recheck !== null && recheck.uid === uid;
  const shouldStart =
    status === "ready" && uid !== null && role === null && !started;

  useEffect(() => {
    if (!shouldStart || uid === null) return;
    setRecheck({ uid, done: false });
    void refreshRole().finally(() => setRecheck({ uid, done: true }));
  }, [shouldStart, uid, refreshRole]);

  return role === null && (shouldStart || (started && !recheck.done));
}
