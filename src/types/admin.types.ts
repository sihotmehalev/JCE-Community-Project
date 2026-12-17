import type { Timestamp } from "firebase/firestore";

export type AdminTab =
  | "matching"
  | "approvals"
  | "matches"
  | "users"
  | "volunteers"
  | "EventCreation"
  | "EventList"
  | "formCustomization"
  | "analytics";

export type PersonRole = "requester" | "volunteer";

export interface AdminPerson extends Record<string, unknown> {
  id: string;
  role: PersonRole;
  fullName: string;
  email: string;
  age?: string | number;
  gender: string;
  profession: string;
  maritalStatus: string;
  personal: boolean;
  approved: string;
  activeMatchId?: string;
  activeMatchIds: string[];
  conversationsWithAdminId?: string;
  createdAt?: Timestamp;
  lastActivity?: Timestamp;
  derivedDisplayStatus: string;
}

export interface AdminRecord extends Record<string, unknown> {
  id: string;
  requesterId?: string;
  volunteerId?: string;
  requesterInfo?: AdminPerson;
  volunteerInfo?: AdminPerson;
}

export interface AdminCustomField extends Record<string, unknown> {
  name: string;
  label: string;
  type: string;
  required: boolean;
  shareWithPartner: boolean;
}

export interface AdminFormConfig extends Record<string, unknown> {
  hideNoteField: boolean;
  customFields: AdminCustomField[];
}

export interface AdminSources {
  requesters: AdminPerson[];
  volunteers: AdminPerson[];
  requests: AdminRecord[];
  matches: AdminRecord[];
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
}

export interface AdminDashboardData extends AdminSources {
  allUsers: AdminPerson[];
  pendingRequests: AdminRecord[];
  activeMatches: AdminRecord[];
}
