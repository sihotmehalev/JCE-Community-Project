import type { Timestamp } from "firebase/firestore";

export type DisplayValue = string | number | boolean | readonly string[] | null | undefined;

export interface SharedProfileField {
  name: string;
  label: string;
  shareWithPartner?: boolean;
}

export interface SharedProfileConfig {
  customFields: SharedProfileField[];
}

export interface RequesterProfile extends Record<string, unknown> {
  id?: string;
  fullName?: string;
  personal?: boolean;
  conversationsWithAdminId?: string;
}

export interface DashboardVolunteer extends Record<string, unknown> {
  id: string;
  fullName?: string;
  profession?: string;
  experience?: string;
  age?: string | number;
  gender?: string;
  phone?: string;
  personal?: boolean;
  approved?: string;
  isAvailable?: boolean;
  availableHours?: string | string[];
  availableDays?: string | string[];
  frequency?: string | string[];
  activeMatchIds?: string[];
  compatibilityScore?: number;
}

export interface RequestVolunteerRequest extends Record<string, unknown> {
  id: string;
  requesterId?: string;
  volunteerId?: string | null;
  initiatedBy?: string | null;
  status?: string;
  declinedVolunteers?: string[];
  volunteer?: DashboardVolunteer | null;
}

export interface DashboardMatch extends Record<string, unknown> {
  id: string;
  requesterId?: string;
  volunteerId?: string;
  volunteer: DashboardVolunteer;
}

export interface DashboardSession extends Record<string, unknown> {
  id: string;
  scheduledTime: Date;
  status?: string;
  durationMinutes?: number;
  location?: string;
  notes?: string;
  sessionSummary?: string;
}

export interface DashboardMessage extends Record<string, unknown> {
  id?: string;
  text?: string;
  senderId: string;
  createdAt?: Timestamp;
  timestamp?: unknown;
  seenByOther?: boolean;
}

export type DashboardAlert = {
  message: string;
  type: "success" | "error";
};
