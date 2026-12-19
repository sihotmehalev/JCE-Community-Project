import type {
  AnalyticsDataType,
  AnalyticsTimeType,
} from "../types/analytics.types";

export const TIME_OPTIONS: ReadonlyArray<{
  label: string;
  value: AnalyticsTimeType;
}> = [
  { label: "ימים (שבוע אחרון)", value: "days" },
  { label: "שבועות (חודש אחרון)", value: "weeks" },
  { label: "חודשים (שנה אחרונה)", value: "months" },
  { label: "שנים (כל השנים)", value: "years" },
];

export const DATA_OPTIONS: ReadonlyArray<{
  label: string;
  value: AnalyticsDataType;
}> = [
  { label: "התאמות", value: "matches" },
  { label: "שיחות", value: "sessions" },
  { label: "פונים", value: "requesters" },
  { label: "מתנדבים", value: "volunteers" },
  { label: "פונים ומתנדבים", value: "users" },
  { label: "אירועים", value: "events" },
  { label: "מתעניינים באירועים", value: "interested" },
];
