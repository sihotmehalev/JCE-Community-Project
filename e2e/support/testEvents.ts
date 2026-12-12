export interface TestEvent {
  id: string;
  name: string;
  description: string;
  location: string;
  mail: string;
  Contact_info: string;
  status: "scheduled" | "cancelled" | "Passed";
  scheduledAt: string;
  // The interest test toggles only the first event, so the other counts stay fixed.
  interestedUsers: readonly string[];
}

// Fixed far-future dates keep the slider order and the formatted dates stable.
export const UPCOMING_EVENTS = [
  {
    id: "e2e-event-1",
    name: "ערב שירה בציבור",
    description: "ערב קהילתי של שירה משותפת",
    location: "ירושלים",
    mail: "events@example.com",
    Contact_info: "0501111111",
    status: "scheduled",
    scheduledAt: "2099-01-10T18:00:00+02:00",
    interestedUsers: [],
  },
  {
    id: "e2e-event-2",
    name: "סדנת הקשבה",
    description:
      "סדנה מעשית לשיחה מקשיבה. נתרגל הקשבה פעילה בקבוצות קטנות, נשתף חוויות מהיומיום ונלמד כלים לשיחה תומכת ומכבדת עם חברי הקהילה.",
    location: "תל אביב",
    mail: "events@example.com",
    Contact_info: "0502222222",
    status: "scheduled",
    scheduledAt: "2099-02-10T18:00:00+02:00",
    interestedUsers: ["seed-user-1", "seed-user-2"],
  },
  {
    id: "e2e-event-3",
    name: "הרצאה על חוסן",
    description: "הרצאה פתוחה לקהילה",
    location: "חיפה",
    mail: "events@example.com",
    Contact_info: "",
    status: "cancelled",
    scheduledAt: "2099-03-10T18:00:00+02:00",
    interestedUsers: ["seed-user-1"],
  },
] as const satisfies readonly TestEvent[];

export const PAST_EVENT = {
  id: "e2e-event-past",
  name: "מפגש שהסתיים",
  description: "אירוע עבר שלא אמור להופיע בסליידר",
  location: "באר שבע",
  mail: "events@example.com",
  Contact_info: "0504444444",
  status: "Passed",
  scheduledAt: "2020-01-10T18:00:00+02:00",
  interestedUsers: ["seed-user-1"],
} as const satisfies TestEvent;

export const ALL_TEST_EVENTS: readonly TestEvent[] = [...UPCOMING_EVENTS, PAST_EVENT];
