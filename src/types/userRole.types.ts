import { DocumentReference } from "firebase/firestore";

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