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


