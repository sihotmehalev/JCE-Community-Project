import type { Timestamp } from "firebase/firestore";

export interface AdminEventFormValues {
  name: string;
  description: string;
  location: string;
  Contact_info: string;
  mail: string;
  scheduled_time: string;
  image: string;
}

export type AdminEventField = keyof AdminEventFormValues;
export type AdminEventValidationErrors = Partial<Record<AdminEventField | "status", string>>;

export interface AdminEventAlert {
  message: string;
  type: "success" | "error";
}

export interface AdminEventEditForm {
  name: string;
  scheduled_time: string | Date | Timestamp;
  location: string;
  description: string;
  image: string;
  Contact_info: string;
  mail: string;
  status: string;
}

export interface AdminEventRecord extends Record<string, unknown> {
  id: string;
  name: string;
  description: string;
  location: string;
  Contact_info: string;
  mail: string;
  image: string;
  status: string;
  scheduled_time: Date | null;
}

export type AdminEventEditField = keyof AdminEventEditForm;

export interface AdminEventEditFieldConfig {
  name: AdminEventEditField;
  id: string;
  label: string;
  type: "text" | "tel" | "email" | "datetime-local" | "textarea" | "select";
  dir: "rtl" | "ltr";
  required: boolean;
  placeholder?: string;
  options?: readonly { value: string; label: string }[];
  helpLink?: { href: string; label: string };
}

export type AdminEventFilter = "all" | "scheduled" | "cancelled" | "Passed";
export type AdminEventSortColumn =
  | "name"
  | "scheduled_time"
  | "location"
  | "Contact_info"
  | "mail"
  | "status";
export type SortDirection = "asc" | "desc";
