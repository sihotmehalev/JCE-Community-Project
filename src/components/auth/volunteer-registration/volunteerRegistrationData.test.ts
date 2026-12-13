import { describe, expect, test, vi } from "vitest";
import {
  buildVolunteerProfileData,
  getVolunteerRegistrationValidationMessage,
  parseVolunteerFormConfig,
  readVolunteerRegistrationForm,
} from "./volunteerRegistrationData";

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

describe("parseVolunteerFormConfig", () => {
  test("normalizes admin field options and skips malformed definitions", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(
      parseVolunteerFormConfig({
        customFields: [
          {
            name: "supportArea",
            label: "תחום תמיכה",
            type: "select",
            options: ["משפחה", { value: "work", label: "עבודה" }],
          },
          { name: "broken", type: "unknown" },
          null,
        ],
      }),
    ).toEqual({
      customFields: [
        {
          name: "supportArea",
          label: "תחום תמיכה",
          type: "select",
          required: false,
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
    expect(warn).toHaveBeenCalledWith(
      "[RegisterVolunteerPage] Invalid custom field object:",
      null,
    );
    warn.mockRestore();
  });
});

test("reads repeated values and custom entries from the volunteer form", () => {
  const config = parseVolunteerFormConfig({
    customFields: [
      {
        name: "supportAreas",
        label: "תחומים",
        type: "checkbox",
        isArray: true,
      },
      { name: "needsCallback", label: "שיחה חוזרת", type: "checkbox" },
      { name: "supportArea", label: "תחום", type: "text" },
    ],
  });
  const form = formFromEntries([
    ["email", "volunteer@example.com"],
    ["password", "pass1234"],
    ["gender", "אחר"],
    ["custom_gender", "מגדר מותאם"],
    ["availableDays", "שני"],
    ["availableDays", "חמישי"],
    ["availableHours", "ערב"],
    ["availableHours", "אחר"],
    ["custom_availableHours", "לילה"],
    ["supportAreas", "משפחה"],
    ["supportAreas", "עבודה"],
    ["supportArea", "הקשבה"],
    ["agree", "on"],
  ]);

  expect(readVolunteerRegistrationForm(form, config)).toMatchObject({
    email: "volunteer@example.com",
    gender: "אחר",
    availableDays: ["שני", "חמישי"],
    availableHours: ["ערב", "אחר"],
    customInputs: {
      custom_gender: "מגדר מותאם",
      custom_availableHours: "לילה",
    },
    customFields: {
      supportAreas: ["משפחה", "עבודה"],
      needsCallback: false,
      supportArea: "הקשבה",
    },
    agree: true,
  });
});

test("builds a profile with resolved choices and false optional checkboxes", () => {
  const config = parseVolunteerFormConfig({
    customFields: [
      {
        name: "needsCallback",
        label: "שיחה חוזרת",
        type: "checkbox",
        required: false,
      },
    ],
  });
  const values = readVolunteerRegistrationForm(
    formFromEntries([
      ["email", "volunteer@example.com"],
      ["password", "pass1234"],
      ["gender", "אחר"],
      ["custom_gender", "מגדר מותאם"],
      ["maritalStatus", "רווק/ה"],
      ["profession", "עובד/ת סוציאלי/ת"],
      ["experience", "אחר"],
      ["custom_experience", "ניסיון מותאם"],
      ["availableHours", "ערב"],
      ["availableHours", "אחר"],
      ["custom_availableHours", "לילה"],
      ["agree", "on"],
    ]),
    config,
  );

  const profile = buildVolunteerProfileData(values, config);

  expect(profile).toMatchObject({
    email: "volunteer@example.com",
    gender: "מגדר מותאם",
    maritalStatus: "רווק/ה",
    profession: "עובד/ת סוציאלי/ת",
    experience: "ניסיון מותאם",
    availableHours: ["ערב", "לילה"],
    agree: true,
    needsCallback: false,
    approved: "pending",
    personal: true,
    isAvailable: true,
    role: "volunteer",
  });
  expect(profile).not.toHaveProperty("password");
});

describe("getVolunteerRegistrationValidationMessage", () => {
  const values = {
    email: "volunteer@example.com",
    password: "pass1234",
    fullName: "Volunteer Name",
    phone: "0501234567",
    location: "",
    age: "",
    gender: "נקבה",
    maritalStatus: "רווק/ה",
    profession: "עובד/ת סוציאלי/ת",
    experience: "אין ניסיון קודם",
    availableDays: [],
    availableHours: [],
    strengths: "",
    motivation: "",
    agree: true,
    customInputs: {},
    customFields: {},
  };

  test("requires agreement, a valid phone, and a loaded form config", () => {
    expect(
      getVolunteerRegistrationValidationMessage(
        { ...values, agree: false },
        false,
      ),
    ).toEqual({ message: "יש לאשר את ההצהרה כדי להמשיך", type: "error" });
    expect(
      getVolunteerRegistrationValidationMessage(
        { ...values, phone: "123" },
        false,
      ),
    ).toEqual({
      message: "יש להזין מספר טלפון תקין בעל 10 ספרות.",
      type: "error",
    });
    expect(
      getVolunteerRegistrationValidationMessage(values, true),
    ).toEqual({
      message: "עדיין טוען הגדרות טופס, אנא המתן...",
      type: "info",
    });
  });
});
