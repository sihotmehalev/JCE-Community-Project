import { parseAdminCustomFields } from "./requesterFormData";
import type {
  VolunteerFormConfig,
  VolunteerRegistrationValues,
} from "../types/volunteerRegistration.types";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseVolunteerFormConfig = (
  value: unknown,
): VolunteerFormConfig => {
  const config = isRecord(value) ? value : {};
  return {
    customFields: parseAdminCustomFields(
      config.customFields,
      "RegisterVolunteerPage",
    ),
  };
};

const readText = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};

const readList = (data: FormData, name: string): string[] =>
  data
    .getAll(name)
    .filter((value): value is string => typeof value === "string");

export const readVolunteerRegistrationForm = (
  form: HTMLFormElement,
  config: VolunteerFormConfig,
): VolunteerRegistrationValues => {
  const data = new FormData(form);
  const customInputs: Record<string, string> = {};

  for (const [name, value] of data.entries()) {
    if (name.startsWith("custom_") && typeof value === "string") {
      customInputs[name] = value;
    }
  }

  const customFields: VolunteerRegistrationValues["customFields"] = {};
  for (const field of config.customFields) {
    if (field.type === "checkbox" && field.isArray) {
      customFields[field.name] = readList(data, field.name);
    } else if (field.type === "checkbox") {
      customFields[field.name] = data.has(field.name);
    } else {
      customFields[field.name] = readText(data, field.name);
    }
  }

  return {
    email: readText(data, "email"),
    password: readText(data, "password"),
    fullName: readText(data, "fullName"),
    phone: readText(data, "phone"),
    location: readText(data, "location"),
    age: readText(data, "age"),
    gender: readText(data, "gender"),
    maritalStatus: readText(data, "maritalStatus"),
    profession: readText(data, "profession"),
    experience: readText(data, "experience"),
    availableDays: readList(data, "availableDays"),
    availableHours: readList(data, "availableHours"),
    strengths: readText(data, "strengths"),
    motivation: readText(data, "motivation"),
    agree: data.has("agree"),
    customInputs,
    customFields,
  };
};

export const getVolunteerRegistrationValidationMessage = (
  values: VolunteerRegistrationValues,
  configLoading: boolean,
): { message: string; type: "error" | "info" } | null => {
  if (!values.agree) {
    return { message: "יש לאשר את ההצהרה כדי להמשיך", type: "error" };
  }

  if (!/^\d{3}(?:-)?(?:\d{4})(?:-)?(?:\d{3})$/.test(values.phone)) {
    return {
      message: "יש להזין מספר טלפון תקין בעל 10 ספרות.",
      type: "error",
    };
  }

  if (configLoading) {
    return {
      message: "עדיין טוען הגדרות טופס, אנא המתן...",
      type: "info",
    };
  }

  return null;
};

const resolveOtherChoice = (
  value: string,
  fieldName: string,
  customInputs: Record<string, string>,
): string =>
  value === "אחר" ? customInputs[`custom_${fieldName}`] ?? "" : value;

export const buildVolunteerProfileData = (
  values: VolunteerRegistrationValues,
  config: VolunteerFormConfig,
): Record<string, unknown> => {
  const customFields = { ...values.customFields };
  for (const field of config.customFields) {
    if (
      field.type === "checkbox" &&
      !field.isArray &&
      !field.required &&
      customFields[field.name] === undefined
    ) {
      customFields[field.name] = false;
    }
  }

  const availableHours = values.availableHours.includes("אחר")
    ? [
        ...values.availableHours.filter((hour) => hour !== "אחר"),
        values.customInputs.custom_availableHours ?? "",
      ]
    : values.availableHours;

  return {
    email: values.email,
    fullName: values.fullName,
    phone: values.phone,
    location: values.location,
    age: values.age,
    gender: resolveOtherChoice(values.gender, "gender", values.customInputs),
    maritalStatus: resolveOtherChoice(
      values.maritalStatus,
      "maritalStatus",
      values.customInputs,
    ),
    profession: resolveOtherChoice(
      values.profession,
      "profession",
      values.customInputs,
    ),
    experience: resolveOtherChoice(
      values.experience,
      "experience",
      values.customInputs,
    ),
    availableDays: values.availableDays,
    availableHours,
    strengths: values.strengths,
    motivation: values.motivation,
    agree: values.agree,
    ...customFields,
    approved: "pending",
    personal: true,
    isAvailable: true,
    activeMatchIds: [],
    requestIds: [],
    role: "volunteer",
  };
};
