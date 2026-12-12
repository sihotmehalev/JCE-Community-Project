import { useEffect, useState } from "react";
import { fetchUpcomingEvents } from "./eventsApi";
import type { CommunityEvent } from "./types";

interface UpcomingEventsState {
  status: "loading" | "ready" | "error";
  events: CommunityEvent[];
}

export function useUpcomingEvents(): UpcomingEventsState {
  const [state, setState] = useState<UpcomingEventsState>({
    status: "loading",
    events: [],
  });

  useEffect(() => {
    let active = true;
    fetchUpcomingEvents().then(
      (events) => {
        if (active) setState({ status: "ready", events });
      },
      (error: unknown) => {
        console.error("Error loading upcoming events:", error);
        if (active) setState({ status: "error", events: [] });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
