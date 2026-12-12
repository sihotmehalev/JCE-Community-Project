import { doc, getDoc, type DocumentReference } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { ROUTES_STORE } from "../consts/routes.const";

export type UserRole =
  | "admin-first"
  | "admin-second"
  | "volunteer"
  | "requester";

export interface UserRoleInfo {
  role: UserRole;
  ref: DocumentReference;
  data: { approved?: unknown };
}

// Order defines precedence when a user exists in more than one collection.
const ROLE_COLLECTIONS: ReadonlyArray<{
  role: UserRole;
  segments: readonly string[];
}> = [
  { role: "admin-first", segments: ["Admins", "Level", "FirstLevel"] },
  { role: "admin-second", segments: ["Admins", "Level", "SecondLevel"] },
  { role: "volunteer", segments: ["Volunteers"] },
  { role: "requester", segments: ["Requesters"] },
];

export const DASHBOARD_PATHS: Readonly<Record<UserRole, string>> = {
  "admin-first": ROUTES_STORE.ADMIN_DASHBOARD_ROUTE,
  "admin-second": ROUTES_STORE.ADMIN_DASHBOARD_ROUTE,
  volunteer: ROUTES_STORE.VOLUNTEER_DASHBOARD_ROUTE,
  requester: ROUTES_STORE.REQUESTER_DASHBOARD_ROUTE,
};

export async function findUserRole(uid: string): Promise<UserRoleInfo | null> {
  const lookups = await Promise.all(
    ROLE_COLLECTIONS.map(async ({ role, segments }) => {
      const ref = doc(db, "Users", "Info", ...segments, uid);
      return { role, ref, snapshot: await getDoc(ref) };
    }),
  );

  for (const { role, ref, snapshot } of lookups) {
    if (snapshot.exists()) return { role, ref, data: snapshot.data() };
  }
  return null;
}

export function isAwaitingApproval({
  role,
  data,
}: Pick<UserRoleInfo, "role" | "data">): boolean {
  // Volunteers store their approval as the string "true".
  return role === "volunteer" && data.approved !== "true";
}
