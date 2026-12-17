import { describe, expect, test } from "vitest";
import { Timestamp } from "firebase/firestore";
import {
  aggregateAnalyticsData,
  formatAnalyticsDate,
  parseAnalyticsDate,
} from "../utils/analyticsUtils";
import type { AnalyticsDatasets } from "../types/analytics.types";

const emptyDatasets = (): AnalyticsDatasets => ({
  matches: [],
  sessions: [],
  requesters: [],
  volunteers: [],
  events: [],
});

function daysFrom(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

describe("analytics utilities", () => {
  test("aggregates daily records into seven-day windows and shifts the window", () => {
    const now = new Date(2026, 3, 14, 12);
    const data = emptyDatasets();
    data.matches = [
      { date: now },
      { date: daysFrom(now, -2) },
      { date: daysFrom(now, -7) },
    ];

    const currentWeek = aggregateAnalyticsData(data, "matches", "days", 0, now);
    const previousWeek = aggregateAnalyticsData(data, "matches", "days", -1, now);

    expect(currentWeek).toHaveLength(7);
    expect(currentWeek.find(point => point.label === formatAnalyticsDate(now, "days"))?.count).toBe(1);
    expect(currentWeek.find(point => point.label === formatAnalyticsDate(daysFrom(now, -2), "days"))?.count).toBe(1);
    expect(previousWeek.find(point => point.label === formatAnalyticsDate(daysFrom(now, -7), "days"))?.count).toBe(1);
  });

  test("combines requester and volunteer records in the users series", () => {
    const now = new Date(2026, 3, 14, 12);
    const data = emptyDatasets();
    data.requesters = [{ date: now }];
    data.volunteers = [{ date: now }];

    const chart = aggregateAnalyticsData(data, "users", "days", 0, now);

    expect(chart.find(point => point.label === formatAnalyticsDate(now, "days"))?.count).toBe(2);
  });

  test("counts interested users, not events, for each event date", () => {
    const now = new Date(2026, 3, 14, 12);
    const data = emptyDatasets();
    data.events = [
      { date: now, interestedUsers: ["one", "two"] },
      { date: now, interestedUsers: ["three"] },
      { date: daysFrom(now, -1), interestedUsers: [] },
    ];

    const chart = aggregateAnalyticsData(data, "interested", "days", 0, now);

    expect(chart.find(point => point.label === formatAnalyticsDate(now, "days"))?.count).toBe(3);
    expect(chart.find(point => point.label === formatAnalyticsDate(daysFrom(now, -1), "days"))?.count).toBe(0);
  });

  test("parses supported Firestore date values and rejects invalid dates", () => {
    const date = new Date("2026-04-14T10:00:00.000Z");
    const timestamp = Timestamp.fromDate(date);

    expect(parseAnalyticsDate(timestamp)).toEqual(date);
    expect(parseAnalyticsDate(date.toISOString())).toEqual(date);
    expect(parseAnalyticsDate("not a date")).toBeNull();
    expect(parseAnalyticsDate({})).toBeNull();
  });
});
