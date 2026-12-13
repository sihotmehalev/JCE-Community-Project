import type { AdminFieldDefinition } from "../requester-registration/types";

export type VolunteerRegistrationAlertType = "error" | "info";

export interface VolunteerRegistrationAlert {
  message: string;
  type: VolunteerRegistrationAlertType;
}

export interface VolunteerFormConfig {
  customFields: AdminFieldDefinition[];
}

export interface VolunteerRegistrationValues {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  location: string;
  age: string;
  gender: string;
  maritalStatus: string;
  profession: string;
  experience: string;
  availableDays: string[];
  availableHours: string[];
  strengths: string;
  motivation: string;
  agree: boolean;
  customInputs: Record<string, string>;
  customFields: Record<string, string | boolean | string[]>;
}
