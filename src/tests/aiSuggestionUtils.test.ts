import { describe, expect, test } from "vitest";
import { parseAIResponse } from "../utils/aiSuggestionUtils";
import type { AdminPerson } from "../types/admin.types";

const volunteer = (id: string, fullName: string): AdminPerson => ({
  id,
  role: "volunteer",
  fullName,
  email: `${id}@example.com`,
  gender: "נקבה",
  profession: "מורה",
  maritalStatus: "רווק/ה",
  personal: false,
  approved: "true",
  activeMatchIds: [],
  derivedDisplayStatus: "פעיל",
});

describe("parseAIResponse", () => {
  test("maps numbered recommendations to volunteers and orders them by rank", () => {
    const volunteers = [volunteer("v1", "דנה"), volunteer("v2", "רוני")];
    const response = [
      "בחירה שנייה: מתנדב #2",
      "נימוק: מתנדב #1 מתאים לתמיכה.",
      "ההתאמה הטובה ביותר: מתנדב #1",
      "נימוק: ניסיון רלוונטי.",
    ].join("\n");

    expect(parseAIResponse(response, volunteers)).toEqual([
      {
        volunteer: volunteers[0],
        reasoning: "ניסיון רלוונטי.",
        aiVolunteerNumber: 1,
      },
      {
        volunteer: volunteers[1],
        reasoning: "דנה מתאים לתמיכה.",
        aiVolunteerNumber: 2,
      },
    ]);
  });

  test("deduplicates volunteers, skips invalid indexes, and limits results to three", () => {
    const volunteers = [
      volunteer("v1", "דנה"),
      volunteer("v2", "רוני"),
      volunteer("v3", "נועה"),
      volunteer("v4", "יעל"),
    ];
    const response = [
      "בחירה שלישית: מתנדב #2",
      "נימוק: שני.",
      "ההתאמה הטובה ביותר: מתנדב #2",
      "נימוק: ראשון.",
      "בחירה שנייה: מתנדב #3",
      "נימוק: שלישי.",
      "בחירה שלישית: מתנדב #4",
      "נימוק: רביעי.",
      "ההתאמה הטובה ביותר: מתנדב #99",
      "נימוק: לא קיים.",
    ].join("\n");

    const parsed = parseAIResponse(response, volunteers);

    expect(parsed.map(suggestion => suggestion.volunteer.id)).toEqual(["v2", "v3", "v4"]);
    expect(parsed[0].reasoning).toBe("ראשון.");
  });
});
