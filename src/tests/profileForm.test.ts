import { Timestamp } from "firebase/firestore";
import { describe, expect, test } from "vitest";
import {
  formatProfileValue,
  getProfileChanges,
  hasInvalidPhone,
  withStoredOptions,
} from "../consts/profileForm";
import { getFieldDefinition } from "../consts/profileFields";

function formData(entries: Array<[string, string]>): FormData {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
}

describe("formatProfileValue", () => {
  test.each([
    [["טלפון", "וידאו"], "טלפון, וידאו"],
    [[], "לא צוין"],
    [true, "כן"],
    [false, "לא"],
    [null, "לא צוין"],
    ["", "לא צוין"],
    [42, "42"],
  ])("formats %j as %j", (value, expected) => {
    expect(formatProfileValue(value)).toBe(expected);
  });

  test("formats Firestore timestamps as Hebrew dates", () => {
    const value = Timestamp.fromDate(new Date(2024, 0, 31));
    expect(formatProfileValue(value)).toBe(
      new Date(2024, 0, 31).toLocaleDateString("he-IL"),
    );
  });
});

describe("getProfileChanges", () => {
  const fields = [
    getFieldDefinition("email", "a@example.com"),
    getFieldDefinition("fullName", "Rina"),
    getFieldDefinition("gender", "non-binary"),
    getFieldDefinition("chatPref", ["טלפון", "וידאו"]),
    getFieldDefinition("newsletter", true),
    getFieldDefinition("joinedAt", null, {
      name: "joinedAt",
      label: "תאריך הצטרפות",
      type: "date",
      required: false,
      isArray: false,
      rows: 3,
      options: [],
    }),
  ];
  const profile = {
    email: "a@example.com",
    fullName: "Rina",
    gender: "non-binary",
    chatPref: ["טלפון", "וידאו"],
    newsletter: true,
    joinedAt: Timestamp.fromDate(new Date("2024-01-31T00:00:00Z")),
  };
  const unchanged: Array<[string, string]> = [
    ["fullName", "Rina"],
    ["gender", "non-binary"],
    ["chatPref", "וידאו"],
    ["chatPref", "טלפון"],
    ["newsletter", "on"],
    ["joinedAt", "2024-01-31"],
  ];

  test("returns nothing when the submitted values match the stored ones", () => {
    expect(getProfileChanges(fields, profile, formData(unchanged))).toEqual({});
  });

  test("returns only the changed editable fields", () => {
    const changes = getProfileChanges(
      fields,
      profile,
      formData([
        ["email", "changed@example.com"],
        ["fullName", "Rina Cohen"],
        ["gender", "non-binary"],
        ["chatPref", "טלפון"],
        ["joinedAt", "2024-02-01"],
      ]),
    );

    expect(changes).toEqual({
      fullName: "Rina Cohen",
      chatPref: ["טלפון"],
      newsletter: false,
      joinedAt: "2024-02-01",
    });
  });
});

describe("hasInvalidPhone", () => {
  test.each([
    ["", false],
    ["0501234567", false],
    ["050-1234-567", false],
    ["050123", true],
    ["05012345678", true],
  ])("treats %j as invalid: %s", (phone, invalid) => {
    expect(hasInvalidPhone(formData([["phone", phone]]))).toBe(invalid);
  });
});

test("withStoredOptions keeps unknown stored values once", () => {
  const options = [{ value: "זכר", label: "זכר" }];

  expect(withStoredOptions(options, ["זכר", "non-binary", "non-binary", ""])).toEqual([
    { value: "זכר", label: "זכר" },
    { value: "non-binary", label: "non-binary" },
  ]);
});
