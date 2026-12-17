import { describe, expect, test } from "vitest";
import { createTailoredPrompt, getLifeAdviceErrorMessage } from "../utils/lifeAdviceUtils";

describe("life advice utilities", () => {
  test("includes labeled advice fields while excluding private identifiers", () => {
    const prompt = createTailoredPrompt(
      "איך להתמודד עם לחץ?",
      {
        fullName: "Dana Private",
        email: "private@example.com",
        age: 42,
        gender: "נקבה",
        reason: "תמיכה",
        workplace: "בית ספר",
        preferences: ["morning"],
      },
      {
        customFields: [{
          name: "workplace",
          label: "מקום עבודה",
          type: "text",
          required: false,
          shareWithPartner: false,
        }],
      },
    );

    expect(prompt).toContain('מבקש/ת עצה בנושא: "איך להתמודד עם לחץ?"');
    expect(prompt).toContain("- גיל: 42");
    expect(prompt).toContain("- מקום עבודה: בית ספר");
    expect(prompt).not.toContain("Dana Private");
    expect(prompt).not.toContain("private@example.com");
    expect(prompt).not.toContain("morning");
  });

  test("escapes backticks in profile values and provides a fallback for non-Error failures", () => {
    const prompt = createTailoredPrompt("שאלה", { age: "`40`" });

    expect(prompt).toContain("- גיל: \\`40\\`");
    expect(getLifeAdviceErrorMessage(new Error("network unavailable"))).toBe("network unavailable");
    expect(getLifeAdviceErrorMessage({ message: "raw" })).toBe(
      "שגיאה לא ידועה בקבלת עצה מה-AI. נסה שוב מאוחר יותר.",
    );
  });
});
