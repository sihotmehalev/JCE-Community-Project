import { describe, expect, test, vi } from "vitest";
import {
  buildRequesterProfileData,
  getRegistrationValidationMessage,
  parseRequesterFormConfig,
  readRequesterRegistrationForm,
} from "../utils/requesterFormData";
import type { RequesterRegistrationValues } from "../components/auth/requester-registration/types";

function formFromEntries(entries: Array<[string, string]>): HTMLFormElement {
  const form = document.createElement("form");
  for (const [name, value] of entries) {
    const input = document.createElement("input");
    input.name = name;
    input.value = value;
    form.append(input);
  }
  return form;
}

function validValues(
  overrides: Partial<RequesterRegistrationValues> = {},
): RequesterRegistrationValues {
  return {
    email: "person@example.com",
    password: "pass1234",
    fullName: "Person Name",
    onBehalfOf: "עצמי",
    behalfDetails: "",
    behalfName: "",
    gender: "נקבה",
    age: "",
    maritalStatus: "רווק/ה",
    location: "",
    phone: "0501234567",
    reason: "",
    needs: "",
    chatPref: [],
    frequency: [],
    preferredTimes: "בוקר",
    volunteerPrefs: "",
    agree1: true,
    agree2: true,
    agree3: true,
    agree4: true,
    note: "טקסט",
    customInputs: {},
    customFields: {},
    ...overrides,
  };
}

describe("parseRequesterFormConfig", () => {
  test("normalizes field options and ignores malformed or unsupported definitions", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(
      parseRequesterFormConfig({
        hideNoteField: true,
        customFields: [
          {
            name: "supportArea",
            label: "תחום תמיכה",
            type: "select",
            required: true,
            options: ["משפחה", { value: "work", label: "עבודה" }],
          },
          { name: "broken", type: "unknown" },
          null,
        ],
      }),
    ).toEqual({
      hideNoteField: true,
      customFields: [
        {
          name: "supportArea",
          label: "תחום תמיכה",
          type: "select",
          required: true,
          isArray: false,
          rows: 3,
          options: [
            { value: "משפחה", label: "משפחה" },
            { value: "work", label: "עבודה" },
          ],
          defaultValue: undefined,
          placeholder: undefined,
        },
      ],
    });
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

test("reads repeated checkbox fields, custom values and agreements from an uncontrolled form", () => {
  const config = parseRequesterFormConfig({
    customFields: [
      { name: "supportArea", label: "תחום", type: "checkbox", isArray: true },
      { name: "needsCallback", label: "שיחה חוזרת", type: "checkbox" },
    ],
  });
  const form = formFromEntries([
    ["email", "person@example.com"],
    ["password", "pass1234"],
    ["phone", "0501234567"],
    ["chatPref", "טלפון"],
    ["chatPref", "אחר"],
    ["custom_chatPref", "ביקור"],
    ["frequency", "פעם בשבוע"],
    ["preferredTimes", "אחר"],
    ["custom_preferredTimes", "לילה"],
    ["supportArea", "משפחה"],
    ["supportArea", "עבודה"],
    ["agree1", "on"],
    ["agree3", "on"],
  ]);

  expect(readRequesterRegistrationForm(form, config)).toMatchObject({
    email: "person@example.com",
    chatPref: ["טלפון", "אחר"],
    customInputs: {
      custom_chatPref: "ביקור",
      custom_preferredTimes: "לילה",
    },
    customFields: {
      supportArea: ["משפחה", "עבודה"],
      needsCallback: false,
    },
    agree1: true,
    agree2: false,
    agree3: true,
    agree4: false,
  });
});

test.each([
  {
    label: "requires every agreement",
    values: validValues({ agree4: false }),
    configLoading: false,
    message: "יש לאשר את כל התנאים כדי להמשיך",
  },
  {
    label: "requires a valid ten-digit phone",
    values: validValues({ phone: "123" }),
    configLoading: false,
    message: "יש להזין מספר טלפון תקין בעל 10 ספרות.",
  },
  {
    label: "blocks while form configuration is loading",
    values: validValues(),
    configLoading: true,
    message: "עדיין טוען הגדרות טופס, אנא המתן...",
  },
])("$label", ({ values, configLoading, message }) => {
  expect(getRegistrationValidationMessage(values, configLoading)?.message).toBe(
    message,
  );
});

test("allows a formatted ten-digit phone number", () => {
  expect(
    getRegistrationValidationMessage(
      validValues({ phone: "050-1234-567" }),
      false,
    ),
  ).toBeNull();
});

test("builds the requester profile without credentials and maps custom values", () => {
  const config = parseRequesterFormConfig({
    hideNoteField: true,
    customFields: [
      {
        name: "consents",
        label: "הסכמות",
        type: "checkbox",
        isArray: true,
      },
      {
        name: "callback",
        label: "לחזור אליי",
        type: "checkbox",
        required: false,
      },
    ],
  });
  const profile = buildRequesterProfileData(
    validValues({
      gender: "אחר",
      preferredTimes: "אחר",
      chatPref: ["טלפון", "אחר"],
      frequency: ["אחר"],
      customInputs: {
        custom_gender: "לא בינארי",
        custom_preferredTimes: "לילה",
        custom_chatPref: "ביקור",
        custom_frequency: "כל יום",
      },
      customFields: { consents: ["privacy"], callback: true },
    }),
    config,
  );

  expect(profile).toMatchObject({
    gender: "לא בינארי",
    preferredTimes: "לילה",
    chatPref: ["טלפון", "ביקור"],
    frequency: ["כל יום"],
    consents: ["privacy"],
    callback: true,
    personal: true,
    activeMatchId: null,
    approved: true,
    role: "requester",
  });
  expect(profile).not.toHaveProperty("password");
  expect(profile).not.toHaveProperty("note");
});
