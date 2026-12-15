import { getEventDate } from "./eventFormat";
import type { CommunityEvent } from "../types/events.types";

export interface EventLists {
  upcoming: CommunityEvent[];
  past: CommunityEvent[];
}

// Upcoming events come soonest first, past events most recent first.
// Events without a valid time are not listed.
export function splitEventsByTime(events: readonly CommunityEvent[], now: Date): EventLists {
  const dated = events.flatMap((event) => {
    const date = getEventDate(event.scheduled_time);
    return date ? [{ event, time: date.getTime() }] : [];
  });
  const nowTime = now.getTime();

  return {
    upcoming: dated
      .filter(({ time }) => time >= nowTime)
      .sort((a, b) => a.time - b.time)
      .map(({ event }) => event),
    past: dated
      .filter(({ time }) => time < nowTime)
      .sort((a, b) => b.time - a.time)
      .map(({ event }) => event),
  };
}

export function acceptsInterest(event: CommunityEvent, isPast: boolean): boolean {
  return !isPast && event.status !== "cancelled";
}

export function hasEvent(lists: EventLists, eventId: string): boolean {
  return [lists.upcoming, lists.past].some((list) => list.some(({ id }) => id === eventId));
}
