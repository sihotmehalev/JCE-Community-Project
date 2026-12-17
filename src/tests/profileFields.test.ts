import { describe, expect, test } from "vitest";
import { getProfileSections } from "../consts/profileFields";
import type { AdminFieldDefinition } from "../types/requesterRegistration.types";

function customField(
  overrides: Pick<AdminFieldDefinition, "name" | "label" | "type"> &
    Partial<AdminFieldDefinition>,
): AdminFieldDefinition {
  return { required: false, isArray: false, rows: 3, options: [], ...overrides };
}

const CUSTOM_FIELDS = [
  customField({ name: "supportArea", label: "תחום תמיכה נוסף", type: "text" }),
  customField({
    name: "topics",
    label: "נושאים",
    type: "checkbox",
    isArray: true,
    options: [{ value: "a", label: "A" }],
  }),
];

const summarize = (sections: ReturnType<typeof getProfileSections>) =>
  sections.map(({ section, fields }) => [
    section.title,
    fields.map((field) => field.name),
  ]);

describe("getProfileSections", () => {
  test("shows the requester sections in order and hides system and other-role fields", () => {
    const sections = getProfileSections(
      "requester",
      {
        note: "n",
        email: "r@example.com",
        fullName: "Rina",
        chatPref: ["טלפון"],
        profession: "מחנך/ת",
        agree4: true,
        declinedVolunteers: ["v1"],
        lastActivity: {},
        supportArea: "שינה",
      },
      CUSTOM_FIELDS,
    );

    expect(summarize(sections)).toEqual([
      ["פרטים אישיים", ["fullName", "email"]],
      ["העדפות ופרטי פנייה", ["chatPref", "note"]],
      ["מידע נוסף", ["supportArea"]],
    ]);
    expect(sections[2].fields[0]).toMatchObject({
      label: "תחום תמיכה נוסף",
      type: "text",
    });
  });

  test("shows the volunteer section only to volunteers and skips an empty extra section", () => {
    expect(
      summarize(getProfileSections("volunteer", { availableDays: ["שני"] }, [])),
    ).toEqual([
      ["פרטים אישיים", []],
      ["פרטי התנדבות", ["availableDays"]],
    ]);
    expect(summarize(getProfileSections("admin-first", { fullName: "A" }, []))).toEqual([
      ["פרטים אישיים", ["fullName"]],
    ]);
  });

  test("maps custom and unknown fields to safe input types", () => {
    const [, extra] = getProfileSections(
      "admin-second",
      {
        topics: ["a"],
        newsletter: true,
        score: 3,
        tags: ["x"],
        address: { city: "Haifa" },
        toString: "kept as data",
      },
      CUSTOM_FIELDS,
    );

    expect(
      extra.fields.map(({ name, type, readOnly }) => [name, type, readOnly]),
    ).toEqual([
      ["topics", "checkboxGroup", false],
      ["newsletter", "checkbox", false],
      ["score", "number", false],
      ["tags", "text", true],
      ["address", "text", true],
      ["toString", "text", false],
    ]);
  });
});
