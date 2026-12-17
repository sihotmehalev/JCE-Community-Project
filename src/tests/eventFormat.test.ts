import { describe, expect, test } from "vitest";
import {
  EVENT_FALLBACKS,
  formatEventDate,
  getEventDetails,
  getEventStatusStyle,
} from "../utils/eventFormat";

// Local-time components keep the expected output independent of the machine's time zone.
const EVENING = new Date(2099, 0, 10, 18, 0);

describe("formatEventDate", () => {
  test("formats Firestore timestamps, dates, strings and numbers in Hebrew", () => {
    const expected = "10 בינואר 2099 בשעה 18:00";
    expect(formatEventDate({ toDate: () => EVENING })).toBe(expected);
    expect(formatEventDate(EVENING)).toBe(expected);
    expect(formatEventDate(EVENING.toISOString())).toBe(expected);
    expect(formatEventDate(EVENING.getTime())).toBe(expected);
  });

  test("falls back when the date is missing or invalid", () => {
    expect(formatEventDate(null)).toBe(EVENT_FALLBACKS.date);
    expect(formatEventDate(undefined)).toBe(EVENT_FALLBACKS.date);
    expect(formatEventDate("not a date")).toBe(EVENT_FALLBACKS.invalidDate);
  });
});

describe("getEventStatusStyle", () => {
  test("uses the admin list's Hebrew labels", () => {
    expect(getEventStatusStyle("scheduled")).toMatchObject({
      label: "מתוכנן",
      icon: { symbol: "✓" },
    });
    expect(getEventStatusStyle("cancelled")).toMatchObject({
      label: "מבוטל",
      icon: { symbol: "✕" },
    });
    expect(getEventStatusStyle("Passed")).toEqual({
      label: "אירוע שהסתיים",
      className: "bg-orange-100 text-orange-800",
    });
  });

  test("shows an unknown status as-is", () => {
    expect(getEventStatusStyle("postponed")).toEqual({
      label: "postponed",
      className: "bg-orange-100 text-orange-800",
    });
  });
});

describe("getEventDetails", () => {
  test("uses Hebrew fallbacks and leaves out the phone row when there is no phone", () => {
    expect(getEventDetails({ id: "e1" })).toEqual([
      { icon: "📅", text: EVENT_FALLBACKS.date },
      { icon: "📍", text: EVENT_FALLBACKS.location },
      { icon: "📧", text: EVENT_FALLBACKS.mail },
    ]);
  });

  test("prefers Contact_info, then phoneNumber, then phone", () => {
    const phoneOf = (event: object) =>
      getEventDetails({ id: "e1", ...event })[3]?.text;
    expect(phoneOf({ Contact_info: "1", phoneNumber: "2", phone: "3" })).toBe(
      "1",
    );
    expect(phoneOf({ phoneNumber: "2", phone: "3" })).toBe("2");
    expect(phoneOf({ phone: "3" })).toBe("3");
  });
});
