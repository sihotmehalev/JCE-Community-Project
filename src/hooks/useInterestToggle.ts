import { useState } from "react";

import { setEventInterest } from "../api/eventsApi";

interface InterestToggle {
  pending: boolean;
  failed: boolean;
  toggle: () => Promise<void>;
  dismissError: () => void;
}

// State lives per button, so saving one event's interest re-renders only that button.
export function useInterestToggle(
  eventId: string,
  userId: string | null,
  interested: boolean,
): InterestToggle {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const toggle = async () => {
    if (!userId) return;
    setPending(true);
    try {
      await setEventInterest(eventId, userId, !interested);
    } catch (error) {
      console.error("Error updating interest:", error);
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  return { pending, failed, toggle, dismissError: () => setFailed(false) };
}
