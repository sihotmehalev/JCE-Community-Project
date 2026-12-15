import { expect, test } from "vitest";

import { CommunityEvent } from "../types/events.types";
import { splitEventsByTime } from "../utils/eventLists";


test("lists upcoming events soonest first and past events latest first, leaving out undated ones", () => {
  const now = new Date("2030-01-01T12:00:00Z");
  const events: CommunityEvent[] = [
    { id: "later", scheduled_time: new Date("2030-03-01T00:00:00Z") },
    { id: "old", scheduled_time: { toDate: () => new Date("2020-01-01T00:00:00Z") } },
    { id: "now", scheduled_time: now },
    { id: "recent", scheduled_time: new Date("2029-12-01T00:00:00Z") },
    { id: "undated" },
    { id: "invalid", scheduled_time: "not a date" },
  ];

  const { upcoming, past } = splitEventsByTime(events, now);

  expect(upcoming.map(({ id }) => id)).toEqual(["now", "later"]);
  expect(past.map(({ id }) => id)).toEqual(["recent", "old"]);
  expect(upcoming[0]).toBe(events[2]);
});
