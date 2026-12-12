import type { LucideIcon } from "lucide-react";
import type { UserRole } from "../../utils/userRole";

export type ProfileData = Record<string, unknown>;

export type ProfileFieldType =
  | "text"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "checkbox"
  | "checkboxGroup";

export interface ProfileFieldOption {
  value: string;
  label: string;
}

export interface ProfileFieldDefinition {
  name: string;
  label: string;
  type: ProfileFieldType;
  icon?: LucideIcon;
  options: readonly ProfileFieldOption[];
  readOnly: boolean;
}

export interface ProfileSectionConfig {
  id: string;
  title: string;
  icon: LucideIcon;
  iconBoxClassName: string;
  iconClassName: string;
  className?: string;
  fields: readonly string[];
  roles?: readonly UserRole[];
}

export interface ProfileSectionView {
  section: ProfileSectionConfig;
  fields: ProfileFieldDefinition[];
}

export interface ProfileMessage {
  text: string;
  type: "success" | "error";
  hideAfterMs?: number;
}

export type ProfileFieldValue = string | boolean | string[];
