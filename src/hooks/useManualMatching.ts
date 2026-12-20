// AI disabled: use this import instead of the next one when restoring AI.
// import { useCallback, useMemo, useRef, useState } from "react";
import { useCallback, useRef, useState } from "react";

import { createManualMatch } from "../api/adminMatchingApi";

import { isMatchingCandidate } from "../utils/matchingFormat";

import type { AdminPerson } from "../types/admin.types";

export function useManualMatching(requesters: readonly AdminPerson[], volunteers: readonly AdminPerson[]) {
  const [requesterId, setRequesterId] = useState<string | null>(null);
  const [volunteerId, setVolunteerId] = useState<string | null>(null);
  // AI disabled: uncomment to restore AI suggestions state.
  // const [showAI, setShowAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [alert, setAlert] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const requester = requesters.find(person => person.id === requesterId && isMatchingCandidate(person));
  const volunteer = volunteers.find(person => person.id === volunteerId && isMatchingCandidate(person));
  // AI disabled:
  // const aiRequest = useMemo(() => requester ? { ...requester, requesterInfo: requester } : null, [requester]);

  const selectRequester = useCallback((id: string) => setRequesterId(previous => previous === id ? null : id), []);
  const selectVolunteer = useCallback((id: string) => setVolunteerId(previous => previous === id ? null : id), []);
  // AI disabled:
  // const selectAIVolunteer = useCallback((id: string) => {
  //   setVolunteerId(id);
  //   setShowAI(false);
  // }, []);

  async function createMatch() {
    if (pending.current) return;
    if (!requester || !volunteer) {
      setAlert({ message: "יש לבחור פונה ומתנדב זמינים להתאמה.", type: "error" });
      return;
    }
    pending.current = true;
    setSaving(true);
    try {
      await createManualMatch(requester, volunteer);
      setRequesterId(null);
      setVolunteerId(null);
      setAlert({ message: "התאמה נוצרה בהצלחה!", type: "success" });
    } catch (error) {
      console.error("Error creating match:", error);
      setAlert({ message: "שגיאה ביצירת התאמה", type: "error" });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return {
    requester, volunteer, selectRequester, selectVolunteer, createMatch,
    saving, alert, dismissAlert: () => setAlert(null),
    // AI disabled:
    // showAI, openAI: () => setShowAI(true), closeAI: () => setShowAI(false), aiRequest, selectAIVolunteer,
  };
}
