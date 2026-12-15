import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router";

import { hasEvent } from "../../../utils/eventLists";

import type { EventLists } from "../../../utils/eventLists";

export const EVENT_ID_PARAM = "eventId";
export const HIGHLIGHT_DURATION_MS = 3000;

interface EventHighlight {
  highlightedId: string | null;
  missingEvent: boolean;
  dismissMissingEvent: () => void;
}

// Notification links open /events?eventId=... . The URL is the only state: removing the
// parameter ends the highlight, so a refresh after that does not highlight again.
export function useEventHighlight(lists: EventLists | null): EventHighlight {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get(EVENT_ID_PARAM);
  const found = eventId !== null && lists !== null && hasEvent(lists, eventId);

  const clearEventId = useCallback(() => {
    setSearchParams(
      (params) => {
        params.delete(EVENT_ID_PARAM);
        return params;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const highlightedId = found ? eventId : null;

  useEffect(() => {
    if (!highlightedId) return;
    const timer = setTimeout(clearEventId, HIGHLIGHT_DURATION_MS);
    return () => clearTimeout(timer);
  }, [highlightedId, clearEventId]);

  return {
    highlightedId,
    missingEvent: eventId !== null && lists !== null && !found,
    dismissMissingEvent: clearEventId,
  };
}
