import { format, isValid } from "date-fns";

import { he } from "date-fns/locale/he";

import type { CommunityEvent, EventTime } from "../types/events.types";

export const DEFAULT_EVENT_IMAGE = "/images/Event_default_image.jpg";
export const NO_EVENTS_MESSAGE = "אין אירועים להצגה";

export const EVENT_FALLBACKS = {
  name: "אירוע כללי",
  description: "אין תיאור זמין",
  location: "המיקום ייקבע בהמשך",
  mail: 'לא צוין דוא"ל ליצירת קשר',
  date: "המועד ייקבע בהמשך",
  invalidDate: "תאריך לא תקין",
} as const;

export interface EventStatusStyle {
  label: string;
  className: string;
  icon?: { symbol: string; className: string };
}
export interface EventDetail {
  icon: string;
  text: string;
}

const OTHER_STATUS_CLASSES = "bg-orange-100 text-orange-800";

// Labels match the admin event list.
const STATUS_STYLES = new Map<string, EventStatusStyle>([
  [
    "scheduled",
    {
      label: "מתוכנן",
      className: "bg-green-100 text-green-800 border border-green-500",
      icon: { symbol: "✓", className: "text-green-600" },
    },
  ],
  [
    "cancelled",
    {
      label: "מבוטל",
      className: "bg-red-100 text-red-800 border border-red-500",
      icon: { symbol: "✕", className: "text-red-600" },
    },
  ],
  ["Passed", { label: "אירוע שהסתיים", className: OTHER_STATUS_CLASSES }],
]);

export function getEventStatusStyle(status: string): EventStatusStyle {
  return (
    STATUS_STYLES.get(status) ?? {
      label: status,
      className: OTHER_STATUS_CLASSES,
    }
  );
}

function toDate(value: NonNullable<EventTime>): Date {
  if (value instanceof Date) return value;
  if (typeof value === "object") return value.toDate();
  return new Date(value);
}

// Null when the event has no time yet or the stored value is not a real date.
export function getEventDate(value: EventTime): Date | null {
  if (!value) return null;
  const date = toDate(value);
  return isValid(date) ? date : null;
}

export function formatEventDate(value: EventTime): string {
  if (!value) return EVENT_FALLBACKS.date;
  const date = toDate(value);
  return isValid(date)
    ? format(date, "PPPp", { locale: he })
    : EVENT_FALLBACKS.invalidDate;
}

export function getEventDetails(event: CommunityEvent): EventDetail[] {
  const details: EventDetail[] = [
    { icon: "📅", text: formatEventDate(event.scheduled_time) },
    { icon: "📍", text: event.location || EVENT_FALLBACKS.location },
    { icon: "📧", text: event.mail || EVENT_FALLBACKS.mail },
  ];
  const phone = event.Contact_info || event.phoneNumber || event.phone;
  if (phone) details.push({ icon: "📞", text: phone });
  return details;
}
