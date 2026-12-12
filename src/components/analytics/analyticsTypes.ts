export type AnalyticsTimeType = "days" | "weeks" | "months" | "years";

export type AnalyticsDataType =
  | "matches"
  | "sessions"
  | "requesters"
  | "volunteers"
  | "users"
  | "events"
  | "interested";

export interface AnalyticsRecord {
  date: Date;
  interestedUsers?: unknown;
}

export interface AnalyticsDatasets {
  matches: AnalyticsRecord[];
  sessions: AnalyticsRecord[];
  requesters: AnalyticsRecord[];
  volunteers: AnalyticsRecord[];
  events: AnalyticsRecord[];
}

export interface AnalyticsChartPoint {
  label: string;
  count: number;
}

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
