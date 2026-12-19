import {
  Briefcase,
  Calendar,
  Clock,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  User,
} from "lucide-react";

import type { UserRole } from "../utils/userRole";
import type { AdminFieldDefinition } from "../types/requesterRegistration.types";
import type {
  ProfileData,
  ProfileFieldDefinition,
  ProfileFieldOption,
  ProfileSectionConfig,
  ProfileSectionView,
} from "../types/profile.types";

export const ROLE_LABELS: Readonly<Record<UserRole, string>> = {
  volunteer: "מתנדב/ת",
  requester: "פונה",
  "admin-first": "מנהל/ת דרג א",
  "admin-second": "מנהל/ת דרג ב",
};

export const ROLE_BADGE_CLASS_NAMES: Readonly<Record<UserRole, string>> = {
  volunteer: "bg-green-100 text-green-800 border-green-200",
  requester: "bg-blue-100 text-blue-800 border-blue-200",
  "admin-first": "bg-purple-100 text-purple-800 border-purple-200",
  "admin-second": "bg-orange-100 text-orange-800 border-orange-200",
};

// System and consent fields that the profile never shows or saves.
const EXCLUDED_FIELDS: ReadonlySet<string> = new Set([
  "role",
  "createdAt",
  "approved",
  "activeMatchId",
  "activeMatchIds",
  "lastActivity",
  "personal",
  "isAvailable",
  "agree",
  "agree1",
  "agree2",
  "agree3",
  "agree4",
  "requestIds",
  "declinedVolunteers",
  "conversationsWithAdminId",
]);

type StandardField = Omit<
  ProfileFieldDefinition,
  "name" | "options" | "readOnly"
> & {
  options?: readonly string[];
  readOnly?: boolean;
};

const STANDARD_FIELDS: ReadonlyMap<string, StandardField> = new Map(
  Object.entries({
    fullName: { label: "שם מלא", icon: User, type: "text" },
    email: { label: "אימייל", icon: Mail, type: "email", readOnly: true },
    phone: { label: "טלפון", icon: Phone, type: "tel" },
    gender: {
      label: "מגדר",
      icon: User,
      type: "select",
      options: ["זכר", "נקבה", "אחר"],
    },
    age: { label: "גיל", icon: Calendar, type: "number" },
    location: { label: "מקום מגורים", icon: MapPin, type: "text" },
    maritalStatus: {
      label: "מצב משפחתי",
      icon: User,
      type: "select",
      options: ["רווק/ה", "נשוי/אה", "גרוש/ה", "אלמן/ה", "אחר"],
    },
    reason: { label: "סיבת הפנייה", icon: MessageCircle, type: "textarea" },
    needs: { label: "צורך בתמיכה", icon: MessageCircle, type: "textarea" },
    chatPref: {
      label: "העדפות לשיחה",
      icon: MessageCircle,
      type: "checkboxGroup",
      options: ["טלפון", "וידאו", "בהתכתבות", "פרונטלית", "אחר"],
    },
    frequency: {
      label: "תדירות מועדפת",
      icon: Clock,
      type: "checkboxGroup",
      options: ["פעם בשבוע", "פעם בשבועיים", "אחר"],
    },
    preferredTimes: {
      label: "זמנים נוחים",
      icon: Clock,
      type: "select",
      options: ["בוקר", "צהריים", "ערב", "גמיש", "אחר"],
    },
    volunteerPrefs: { label: "העדפות למתנדב", icon: User, type: "textarea" },
    note: { label: "הערה", icon: MessageCircle, type: "textarea" },
    onBehalfOf: { label: "פונה עבור", type: "text" },
    behalfName: { label: "שם האדם (עבורו הפנייה)", type: "text" },
    behalfDetails: { label: "פרטי הפנייה (עבור אחר)", type: "textarea" },
    profession: {
      label: "מקצוע",
      icon: Briefcase,
      type: "select",
      options: [
        "עובד/ת סוציאלי/ת",
        "פסיכולוג/ית",
        "פסיכותרפיסט/ית",
        "יועץ/ת חינוכי/ת",
        "מטפל/ת באומנות",
        "מטפל/ת CBT",
        "מטפל/ת משפחתי/ת",
        "מטפל/ת זוגי/ת",
        "מאמן/ת אישי/ת",
        "מחנך/ת",
        "רב/נית",
        "יועץ/ת רוחני/ת",
        "סטודנט/ית למקצועות הטיפול",
        "מתנדב/ת בעל/ת ניסיון בהקשבה והכלה",
        "אחר",
      ],
    },
    experience: {
      label: "ניסיון קודם",
      icon: Star,
      type: "select",
      options: [
        "אין ניסיון קודם",
        "התנדבות קודמת בתחום דומה",
        "עבודה מקצועית בתחום הטיפול",
        "ניסיון בהקשבה והכלה",
        "אחר",
      ],
    },
    availableDays: {
      label: "ימים פנויים",
      icon: Calendar,
      type: "checkboxGroup",
      options: ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"],
    },
    availableHours: {
      label: "שעות פנויות",
      icon: Clock,
      type: "checkboxGroup",
      options: [
        "בוקר (8:00-12:00)",
        "צהריים (12:00-16:00)",
        'אחה"צ (16:00-20:00)',
        "ערב (20:00-24:00)",
        "אחר",
      ],
    },
    strengths: { label: "חוזקות", icon: Star, type: "textarea" },
    motivation: {
      label: "מוטיבציה להתנדבות",
      icon: MessageCircle,
      type: "textarea",
    },
  } satisfies Record<string, StandardField>),
);

const PROFILE_SECTIONS: readonly ProfileSectionConfig[] = [
  {
    id: "personal",
    title: "פרטים אישיים",
    icon: User,
    iconBoxClassName: "bg-orange-100",
    iconClassName: "text-orange-600",
    fields: [
      "fullName",
      "email",
      "phone",
      "gender",
      "age",
      "location",
      "maritalStatus",
    ],
  },
  {
    id: "volunteer",
    title: "פרטי התנדבות",
    icon: Briefcase,
    iconBoxClassName: "bg-green-100",
    iconClassName: "text-green-600",
    roles: ["volunteer"],
    fields: [
      "profession",
      "experience",
      "availableDays",
      "availableHours",
      "strengths",
      "motivation",
    ],
  },
  {
    id: "requester",
    title: "העדפות ופרטי פנייה",
    icon: MessageCircle,
    iconBoxClassName: "bg-blue-100",
    iconClassName: "text-blue-600",
    roles: ["requester"],
    fields: [
      "chatPref",
      "frequency",
      "preferredTimes",
      "volunteerPrefs",
      "reason",
      "needs",
      "onBehalfOf",
      "behalfName",
      "behalfDetails",
      "note",
    ],
  },
];

// Admin custom fields and any other stored keys go here.
const EXTRA_SECTION: ProfileSectionConfig = {
  id: "extra",
  title: "מידע נוסף",
  icon: Info,
  iconBoxClassName: "bg-purple-100",
  iconClassName: "text-purple-600",
  className: "xl:col-span-2",
  fields: [],
};

const GROUPED_FIELDS: ReadonlySet<string> = new Set(
  PROFILE_SECTIONS.flatMap((section) => section.fields),
);

const toOptions = (values: readonly string[]): ProfileFieldOption[] =>
  values.map((value) => ({ value, label: value }));

// Unknown keys can only be edited safely when their stored type maps to an input.
const inferFieldType = (
  value: unknown,
): Pick<ProfileFieldDefinition, "type" | "readOnly"> => {
  if (typeof value === "boolean") return { type: "checkbox", readOnly: false };
  if (typeof value === "number") return { type: "number", readOnly: false };
  if (value === null || value === undefined || typeof value === "string") {
    return { type: "text", readOnly: false };
  }
  return { type: "text", readOnly: true };
};

export const getFieldDefinition = (
  name: string,
  value: unknown,
  customField?: AdminFieldDefinition,
): ProfileFieldDefinition => {
  const standard = STANDARD_FIELDS.get(name);
  if (standard) {
    return {
      ...standard,
      name,
      options: toOptions(standard.options ?? []),
      readOnly: standard.readOnly ?? false,
    };
  }

  if (customField) {
    return {
      name,
      label: customField.label,
      type:
        customField.type === "checkbox" && customField.isArray
          ? "checkboxGroup"
          : customField.type,
      icon: Info,
      options: customField.options,
      readOnly: false,
    };
  }

  return {
    name,
    label: name,
    icon: Info,
    options: [],
    ...inferFieldType(value),
  };
};

export const getProfileSections = (
  role: UserRole,
  profile: ProfileData,
  customFields: readonly AdminFieldDefinition[],
): ProfileSectionView[] => {
  const customFieldsByName = new Map(
    customFields.map((field) => [field.name, field]),
  );
  const define = (name: string): ProfileFieldDefinition =>
    getFieldDefinition(name, profile[name], customFieldsByName.get(name));

  const sections = PROFILE_SECTIONS.filter(
    (section) => !section.roles || section.roles.includes(role),
  ).map((section) => ({
    section,
    fields: section.fields
      .filter(
        (name) => Object.hasOwn(profile, name) && !EXCLUDED_FIELDS.has(name),
      )
      .map(define),
  }));

  const extraFields = Object.keys(profile)
    .filter((name) => !GROUPED_FIELDS.has(name) && !EXCLUDED_FIELDS.has(name))
    .map(define);
  if (extraFields.length > 0) {
    sections.push({ section: EXTRA_SECTION, fields: extraFields });
  }
  return sections;
};
