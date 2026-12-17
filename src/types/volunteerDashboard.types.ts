import type { Timestamp } from "firebase/firestore";

export type VolunteerRequestAction =
  | "accept"
  | "decline"
  | "take"
  | "withdraw";

export type VolunteerRequestVariant = "direct" | "pool" | "admin_approval";

export type VolunteerDashboardTab =
  | "directRequests"
  | "openRequests"
  | "adminApproval"
  | "activeMatches";

export type VolunteerSessionLocation = "video" | "phone" | "in_person";

export interface VolunteerDashboardAlert {
  message: string;
  type: "success" | "error";
}

export interface VolunteerDashboardProfile extends Record<string, unknown> {
  id?: string;
  fullName?: string;
  personal?: boolean;
  isAvailable?: boolean;
  conversationsWithAdminId?: string;
}

export interface VolunteerDashboardRequester
  extends Record<string, unknown> {
  id: string;
  fullName?: string;
  gender?: string;
  age?: string | number;
  phone?: string;
  personal?: boolean;
  reason?: string;
  frequency?: string | string[];
  preferredTimes?: string | string[];
  chatPref?: string | string[];
}

export interface VolunteerDashboardRequest extends Record<string, unknown> {
  id: string;
  requesterId?: string;
  volunteerId?: string | null;
  initiatedBy?: string | null;
  status?: string;
  declinedVolunteers?: string[];
  requester: VolunteerDashboardRequester;
}

export interface VolunteerDashboardMatch extends Record<string, unknown> {
  id: string;
  requesterId: string;
  volunteerId: string;
  requester: VolunteerDashboardRequester;
}

export interface VolunteerDashboardSession extends Record<string, unknown> {
  id: string;
  scheduledTime: Date;
  status?: string;
  durationMinutes?: number;
  location?: VolunteerSessionLocation | string;
  notes?: string;
  sessionSummary?: string;
}

export interface VolunteerDashboardScheduleInput {
  match: VolunteerDashboardMatch;
  scheduledTime: string;
  duration: number;
  location: VolunteerSessionLocation;
  notes: string;
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export type ScheduleVolunteerSession = (
  input: VolunteerDashboardScheduleInput,
) => Promise<boolean>;

export interface VolunteerDashboardMessage {
  id?: string;
  text?: string;
  senderId: string;
  createdAt?: Timestamp;
  timestamp?: Timestamp;
  seenByOther?: boolean;
}

export interface VolunteerSessionGroups {
  upcomingSessions: VolunteerDashboardSession[];
  pastSessions: VolunteerDashboardSession[];
  completedSessions: VolunteerDashboardSession[];
}
