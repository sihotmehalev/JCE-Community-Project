import { describe, expect, test } from "vitest";
import {
  buildVolunteerGoogleCalendarLink,
  formatVolunteerList,
  formatVolunteerSessionTime,
  getVolunteerSessionLocationIcon,
  getVolunteerSessionStatusClass,
  groupVolunteerSessions,
  parseSharedProfileConfig,
} from "../utils/volunteerDashboardUtils";
import type { VolunteerDashboardSession } from "../types/volunteerDashboard.types";

const session = (
  id: string,
  scheduledTime: Date,
  status?: string,
): VolunteerDashboardSession => ({
  id,
  scheduledTime,
  status,
});

describe("volunteer dashboard utilities", () => {
  test("formats preference lists and shared requester configuration safely", () => {
    expect(formatVolunteerList(["בוקר", "אחר", "ערב"])).toBe("בוקר, ערב");
    expect(formatVolunteerList(undefined)).toBe("—");
    expect(formatVolunteerList(0)).toBe("—");
    expect(parseSharedProfileConfig({
      customFields: [
        { name: "hobby", label: "תחביב", shareWithPartner: true },
        { name: "note", label: "הערה", shareWithPartner: false },
        { name: 7, label: "invalid" },
      ],
    })).toEqual({
      customFields: [
        { name: "hobby", label: "תחביב", shareWithPartner: true },
        { name: "note", label: "הערה", shareWithPartner: false },
      ],
    });
    expect(parseSharedProfileConfig(null)).toEqual({ customFields: [] });
  });

  test("groups sessions by completion and schedule time", () => {
    const now = new Date("2025-01-01T12:00:00.000Z");
    const upcoming = session("upcoming", new Date("2025-01-02T12:00:00.000Z"));
    const past = session("past", new Date("2025-01-01T11:00:00.000Z"));
    const completed = session(
      "completed",
      new Date("2025-01-01T10:00:00.000Z"),
      "completed",
    );

    expect(groupVolunteerSessions([upcoming, past, completed], now)).toEqual({
      upcomingSessions: [upcoming],
      pastSessions: [past],
      completedSessions: [completed],
    });
    expect(getVolunteerSessionStatusClass(past, now))
      .toBe("bg-orange-100 border-orange-200");
    expect(getVolunteerSessionStatusClass(completed, now))
      .toBe("bg-green-50 border-green-100");
  });

  test("formats session details and calendar event links", () => {
    const scheduled = session("one", new Date("2025-01-01T12:00:00.000Z"));
    const calendarSession: VolunteerDashboardSession = {
      ...scheduled,
      durationMinutes: 30,
      location: "video",
      notes: "תמיכה",
    };

    expect(formatVolunteerSessionTime(null)).toBe("—");
    expect(formatVolunteerSessionTime(scheduled.scheduledTime)).toContain("2025");
    expect(getVolunteerSessionLocationIcon("video")).toBe("🎥");

    const link = buildVolunteerGoogleCalendarLink(calendarSession, "דנה");
    expect(link).toContain("dates=20250101T120000Z/20250101T123000Z");
    expect(link).toContain("text=%D7%9E%D7%A4%D7%92%D7%A9");
    expect(link).toContain("location=%D7%A9%D7%99%D7%97%D7%AA%20%D7%95%D7%99%D7%93%D7%90%D7%95");
  });
});
