import type {
  AdminFieldType,
  AdminFieldDefinition,
  RequesterFormConfig,
  RequesterRegistrationValues,
} from "../types/requesterRegistration.types";

export const INPUT_CLASS_NAME =
  "w-full px-4 py-3 border-2 border-orange-200 rounded-lg focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 outline-none text-sm transition-all duration-200 bg-white/70 backdrop-blur-sm hover:border-orange-300";

const SUPPORTED_FIELD_TYPES = new Set([
  "text",
  "textarea",
  "select",
  "checkbox",
  "number",
  "date",
]);

const isAdminFieldType = (value: string): value is AdminFieldType => {
  return SUPPORTED_FIELD_TYPES.has(value);
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const toFieldOption = (
  value: unknown,
): { value: string; label: string } | null => {
  if (typeof value === "string" || typeof value === "number") {
    const option = String(value);
    return { value: option, label: option };
  }
  if (!isRecord(value)) return null;

  const optionValue = value.value ?? value.label;
  const optionLabel = value.label ?? value.value;
  if (
    (typeof optionValue !== "string" && typeof optionValue !== "number") ||
    (typeof optionLabel !== "string" && typeof optionLabel !== "number")
  ) {
    return null;
  }
  return { value: String(optionValue), label: String(optionLabel) };
};

const parseAdminField = (
  value: unknown,
  logContext: string,
): AdminFieldDefinition | null => {
  if (
    !isRecord(value) ||
    typeof value.name !== "string" ||
    !value.name ||
    typeof value.label !== "string" ||
    !value.label ||
    typeof value.type !== "string"
  ) {
    console.warn(`[${logContext}] Invalid custom field object:`, value);
    return null;
  }

  if (!isAdminFieldType(value.type)) {
    console.warn(
      `[${logContext}] Unsupported field type "${value.type}" for field "${value.name}". Skipping.`,
    );
    return null;
  }

  const options = Array.isArray(value.options)
    ? value.options.flatMap((option) => {
        const parsed = toFieldOption(option);
        if (!parsed) {
          console.warn(
            `[${logContext}] Invalid option for custom field "${value.name}". Skipping option.`,
          );
          return [];
        }
        return [parsed];
      })
    : [];

  return {
    name: value.name,
    label: value.label,
    type: value.type,
    required: value.required === true,
    isArray: value.isArray === true,
    placeholder:
      typeof value.placeholder === "string" ? value.placeholder : undefined,
    rows:
      typeof value.rows === "number" &&
      Number.isInteger(value.rows) &&
      value.rows > 0
        ? value.rows
        : 3,
    options,
    defaultValue: value.defaultValue,
  };
};

export const parseAdminCustomFields = (
  value: unknown,
  logContext = "RegisterRequesterPage",
): AdminFieldDefinition[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((field) => {
    const parsed = parseAdminField(field, logContext);
    return parsed ? [parsed] : [];
  });
};

export const parseRequesterFormConfig = (
  value: unknown,
): RequesterFormConfig => {
  const config = isRecord(value) ? value : {};

  return {
    hideNoteField: config.hideNoteField === true,
    customFields: parseAdminCustomFields(config.customFields),
  };
};

export const readRequesterRegistrationForm = (
  form: HTMLFormElement,
  config: RequesterFormConfig,
): RequesterRegistrationValues => {
  const data = new FormData(form);
  const readText = (name: string): string => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  const readList = (name: string): string[] =>
    data
      .getAll(name)
      .filter((value): value is string => typeof value === "string");

  const customFields: RequesterRegistrationValues["customFields"] = {};
  const customInputs: RequesterRegistrationValues["customInputs"] = {};

  for (const [name, value] of data.entries()) {
    if (name.startsWith("custom_") && typeof value === "string") {
      customInputs[name] = value;
    }
  }

  for (const field of config.customFields) {
    if (field.type === "checkbox" && field.isArray) {
      customFields[field.name] = readList(field.name);
    } else if (field.type === "checkbox") {
      customFields[field.name] = data.has(field.name);
    } else {
      customFields[field.name] = readText(field.name);
    }
  }

  return {
    email: readText("email"),
    password: readText("password"),
    fullName: readText("fullName"),
    onBehalfOf: readText("onBehalfOf"),
    behalfDetails: readText("behalfDetails"),
    behalfName: readText("behalfName"),
    gender: readText("gender"),
    age: readText("age"),
    maritalStatus: readText("maritalStatus"),
    location: readText("location"),
    phone: readText("phone"),
    reason: readText("reason"),
    needs: readText("needs"),
    chatPref: readList("chatPref"),
    frequency: readList("frequency"),
    preferredTimes: readText("preferredTimes"),
    volunteerPrefs: readText("volunteerPrefs"),
    agree1: data.has("agree1"),
    agree2: data.has("agree2"),
    agree3: data.has("agree3"),
    // AI disabled:
    // agree4: data.has("agree4"),
    note: readText("note"),
    customInputs,
    customFields,
  };
};

export const getRegistrationValidationMessage = (
  values: RequesterRegistrationValues,
  configLoading: boolean,
): { message: string; type: "error" | "info" } | null => {
  if (!values.agree1 || !values.agree2 || !values.agree3) {
  // AI disabled: use this condition instead of the line above to require the AI consent again.
  // if (!values.agree1 || !values.agree2 || !values.agree3 || !values.agree4) {
    return { message: "יש לאשר את כל התנאים כדי להמשיך", type: "error" };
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

export const buildRequesterProfileData = (
  values: RequesterRegistrationValues,
  config: RequesterFormConfig,
): Record<string, unknown> => {
  const customFieldData = { ...values.customFields };
  for (const field of config.customFields) {
    if (
      field.type === "checkbox" &&
      !field.isArray &&
      !field.required &&
      customFieldData[field.name] === undefined
    ) {
      customFieldData[field.name] = false;
    }
  }

  const profile: Record<string, unknown> = {
    email: values.email,
    fullName: values.fullName,
    onBehalfOf: values.onBehalfOf,
    behalfDetails: values.behalfDetails,
    behalfName: values.behalfName,
    gender:
      values.gender === "אחר"
        ? readCustomValue(values, "gender")
        : values.gender,
    age: values.age,
    maritalStatus:
      values.maritalStatus === "אחר"
        ? readCustomValue(values, "maritalStatus")
        : values.maritalStatus,
    location: values.location,
    phone: values.phone,
    reason: values.reason,
    needs: values.needs,
    chatPref: resolveOtherChoice(values.chatPref, "chatPref", values),
    frequency: resolveOtherChoice(values.frequency, "frequency", values),
    preferredTimes:
      values.preferredTimes === "אחר"
        ? readCustomValue(values, "preferredTimes")
        : values.preferredTimes,
    volunteerPrefs: values.volunteerPrefs,
    agree1: values.agree1,
    agree2: values.agree2,
    agree3: values.agree3,
    // AI disabled:
    // agree4: values.agree4,
    ...customFieldData,
    personal: true,
    activeMatchId: null,
    approved: true,
    role: "requester",
  };

  if (!config.hideNoteField) profile.note = values.note;
  return profile;
};

const readCustomValue = (
  values: RequesterRegistrationValues,
  name: string,
): string => {
  return values.customInputs[`custom_${name}`] ?? "";
};

const resolveOtherChoice = (
  choices: string[],
  name: "chatPref" | "frequency",
  values: RequesterRegistrationValues,
): string[] => {
  if (!choices.includes("אחר")) return choices;
  return [
    ...choices.filter((choice) => choice !== "אחר"),
    readCustomValue(values, name),
  ];
};
