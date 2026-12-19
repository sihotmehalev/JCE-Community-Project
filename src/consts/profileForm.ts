import type {
  ProfileData,
  ProfileFieldDefinition,
  ProfileFieldValue,
  ProfileMessage,
} from "../types/profile.types";

const PHONE_PATTERN = /^\d{3}-?\d{4}-?\d{3}$/;
const EMPTY_VALUE_TEXT = "לא צוין";

export const LOAD_ERROR_MESSAGE: ProfileMessage = {
  text: "שגיאה בטעינת נתוני משתמש.",
  type: "error",
};
export const SAVED_MESSAGE: ProfileMessage = {
  text: "הפרטים עודכנו בהצלחה",
  type: "success",
  hideAfterMs: 3000,
};
export const INVALID_PHONE_MESSAGE: ProfileMessage = {
  text: "מספר הטלפון חייב להכיל 10 ספרות בדיוק.",
  type: "error",
  hideAfterMs: 4000,
};

interface TimestampLike {
  toDate: () => Date;
}

const isTimestampLike = (value: unknown): value is TimestampLike =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Partial<TimestampLike>).toDate === "function";

export const formatProfileValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : EMPTY_VALUE_TEXT;
  }
  if (typeof value === "boolean") return value ? "כן" : "לא";
  if (value instanceof Date) return value.toLocaleDateString("he-IL");
  if (isTimestampLike(value)) {
    try {
      return value.toDate().toLocaleDateString("he-IL");
    } catch (error) {
      console.error("Error converting timestamp to date:", value, error);
      return String(value);
    }
  }
  if (value === null || value === undefined || value === "") {
    return EMPTY_VALUE_TEXT;
  }
  return String(value);
};

export const toInputText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
};

export const toDateInputValue = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString().split("T")[0];
  if (isTimestampLike(value)) {
    return value.toDate().toISOString().split("T")[0];
  }
  return "";
};

export const toStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  return typeof value === "string" && value ? [value] : [];
};

// Adds stored values that are not in the option list, such as free text
// saved from an "Other" choice, so editing never drops them.
export const withStoredOptions = (
  options: ProfileFieldDefinition["options"],
  storedValues: readonly string[],
): ProfileFieldDefinition["options"] => {
  const known = new Set(options.map((option) => option.value));
  const extra = [...new Set(storedValues)]
    .filter((value) => value && !known.has(value))
    .map((value) => ({ value, label: value }));
  return extra.length > 0 ? [...options, ...extra] : options;
};

export const readFormValue = (
  field: ProfileFieldDefinition,
  form: FormData,
): ProfileFieldValue => {
  if (field.type === "checkbox") return form.has(field.name);
  if (field.type === "checkboxGroup") {
    return form
      .getAll(field.name)
      .filter((value): value is string => typeof value === "string");
  }
  const value = form.get(field.name);
  return typeof value === "string" ? value : "";
};

export const toComparableValue = (
  field: ProfileFieldDefinition,
  value: unknown,
): ProfileFieldValue => {
  if (field.type === "checkbox") return Boolean(value);
  if (field.type === "checkboxGroup") return toStringList(value);
  if (field.type === "date") return toDateInputValue(value);
  return toInputText(value);
};

export const isSameValue = (
  a: ProfileFieldValue,
  b: ProfileFieldValue,
): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    const bValues = new Set(b);
    return a.length === b.length && a.every((value) => bValues.has(value));
  }
  return a === b;
};

/** Returns only the editable fields whose submitted value differs from the stored one. */
export const getProfileChanges = (
  fields: readonly ProfileFieldDefinition[],
  profile: ProfileData,
  form: FormData,
): Record<string, ProfileFieldValue> => {
  const changes: Record<string, ProfileFieldValue> = {};
  for (const field of fields) {
    if (field.readOnly) continue;
    const next = readFormValue(field, form);
    if (!isSameValue(next, toComparableValue(field, profile[field.name]))) {
      changes[field.name] = next;
    }
  }
  return changes;
};

export const hasInvalidPhone = (form: FormData): boolean => {
  const phone = form.get("phone");
  return (
    typeof phone === "string" && phone !== "" && !PHONE_PATTERN.test(phone)
  );
};
