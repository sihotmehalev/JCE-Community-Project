import { useEffect, useState } from "react";
import { subscribeToEvents } from "../eventsApi";
import { splitEventsByTime, type EventLists } from "../../../utils/eventLists";

export type EventsFeed =
  | { status: "loading" }
  | { status: "error" }
  | ({ status: "ready" } & EventLists);

// Live: interest changes from any user update the lists without a reload.
export function useEventsFeed(): EventsFeed {
  const [feed, setFeed] = useState<EventsFeed>({ status: "loading" });

  useEffect(
    () =>
      subscribeToEvents(
        (events) => setFeed({ status: "ready", ...splitEventsByTime(events, new Date()) }),
        (error) => {
          console.error("Error fetching events in real-time:", error);
          setFeed({ status: "error" });
        },
      ),
    [],
  );

  return feed;
}
