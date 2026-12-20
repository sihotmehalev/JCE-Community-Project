export type RequesterAlertType = "info" | "error" | "success";

export interface RequesterAlert {
  message: string;
  type: RequesterAlertType;
  onClose?: () => void;
}

export type AdminFieldType =
  | "text"
  | "textarea"
  | "select"
  | "checkbox"
  | "number"
  | "date";

export interface AdminFieldOption {
  value: string;
  label: string;
}

export interface AdminFieldDefinition {
  name: string;
  label: string;
  type: AdminFieldType;
  required: boolean;
  isArray: boolean;
  placeholder?: string;
  rows: number;
  options: AdminFieldOption[];
  defaultValue?: unknown;
}

export interface RequesterFormConfig {
  hideNoteField: boolean;
  customFields: AdminFieldDefinition[];
}

export interface RequesterRegistrationValues {
  email: string;
  password: string;
  fullName: string;
  onBehalfOf: string;
  behalfDetails: string;
  behalfName: string;
  gender: string;
  age: string;
  maritalStatus: string;
  location: string;
  phone: string;
  reason: string;
  needs: string;
  chatPref: string[];
  frequency: string[];
  preferredTimes: string;
  volunteerPrefs: string;
  agree1: boolean;
  agree2: boolean;
  agree3: boolean;
  // AI disabled:
  // agree4: boolean;
  note: string;
  customInputs: Record<string, string>;
  customFields: Record<string, string | boolean | string[]>;
}
