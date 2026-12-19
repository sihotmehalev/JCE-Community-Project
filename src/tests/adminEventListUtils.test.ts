import { describe, expect, test } from "vitest";
import { Timestamp } from "firebase/firestore";
import {
  adminEventDateTimeInputValue,
  filterAndSortAdminEvents,
  formatAdminEventDate,
  validateAdminEventEditForm,
} from "../utils/adminEventListUtils";
import type { AdminEventEditForm, AdminEventRecord } from "../types/adminEvent.types";

const event = (
  id: string,
  name: string,
  date: string,
  status = "scheduled",
): AdminEventRecord => ({
  id,
  name,
  description: `${name} description`,
  location: "ירושלים",
  Contact_info: "0501234567",
  mail: "event@example.com",
  image: "",
  status,
  scheduled_time: new Date(date),
});

describe("admin event list helpers", () => {
  test("combines case-insensitive search and status filtering, and sorts by selected direction", () => {
    const events = [
      event("old", "Community", "2026-01-01T10:00:00Z"),
      event("new", "Community evening", "2026-02-01T10:00:00Z"),
      event("cancelled", "Community cancelled", "2026-03-01T10:00:00Z", "cancelled"),
    ];

    expect(filterAndSortAdminEvents(events, "scheduled", "EVENING", "scheduled_time", "desc"))
      .toEqual([events[1]]);
    expect(filterAndSortAdminEvents(events, "all", "", "scheduled_time", "desc"))
      .toEqual([events[2], events[1], events[0]]);
    expect(filterAndSortAdminEvents(events, "all", "", "scheduled_time", "asc"))
      .toEqual([events[0], events[1], events[2]]);
  });

  test("formats a missing event date without throwing", () => {
    expect(formatAdminEventDate(null)).toBe("תאריך לא תקין");
    expect(formatAdminEventDate(new Date(Number.NaN))).toBe("תאריך לא תקין");
  });

  test("shows the local wall-clock time in the edit form and clears invalid values", () => {
    const localTime = new Date(2026, 1, 1, 10, 30);
    expect(adminEventDateTimeInputValue(Timestamp.fromDate(localTime))).toBe("2026-02-01T10:30");
    expect(adminEventDateTimeInputValue("2026-02-01T10:30")).toBe("2026-02-01T10:30");
    expect(adminEventDateTimeInputValue("")).toBe("");
  });

  test("validates the event edit form fields and phone format", () => {
    const form: AdminEventEditForm = {
      name: " ",
      scheduled_time: "",
      location: "x",
      description: "no",
      image: "",
      Contact_info: "123456789",
      mail: "not-an-email",
      status: "scheduled",
    };

    expect(validateAdminEventEditForm(form)).toEqual({
      name: "שם האירוע הוא שדה חובה",
      mail: "כתובת מייל לא תקינה",
      Contact_info: "מספר טלפון לא תקין (צריך להתחיל ב-0)",
      location: "מיקום חייב להכיל לפחות 2 תווים",
      description: "תיאור חייב להכיל לפחות 5 תווים",
      scheduled_time: "זמן האירוע הוא שדה חובה",
    });
  });
});
