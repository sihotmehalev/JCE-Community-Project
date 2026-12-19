import { useCallback, useEffect, useState } from "react";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { parseAnalyticsDate } from "../utils/analyticsUtils";

import type {
  AnalyticsDatasets,
  AnalyticsRecord,
} from "../types/analytics.types";
import type { DocumentData, QuerySnapshot } from "firebase/firestore";

type AnalyticsDataState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "success"; data: AnalyticsDatasets };

const getDatedRecords = (
  snapshot: QuerySnapshot<DocumentData>,
  dateField: string,
): AnalyticsRecord[] => {
  return snapshot.docs.flatMap((document) => {
    const data = document.data();
    const date = parseAnalyticsDate(data[dateField]);
    return date ? [{ date, interestedUsers: data.interestedUsers }] : [];
  });
};

const fetchAnalyticsData = async (): Promise<AnalyticsDatasets> => {
  const [
    matchesSnapshot,
    sessionsSnapshot,
    requestersSnapshot,
    volunteersSnapshot,
    eventsSnapshot,
  ] = await Promise.all([
    getDocs(collection(db, "Matches")),
    getDocs(collection(db, "Sessions")),
    getDocs(collection(db, "Users", "Info", "Requesters")),
    getDocs(collection(db, "Users", "Info", "Volunteers")),
    getDocs(collection(db, "Events")),
  ]);

  return {
    matches: getDatedRecords(matchesSnapshot, "startDate"),
    sessions: getDatedRecords(sessionsSnapshot, "createdAt"),
    requesters: getDatedRecords(requestersSnapshot, "createdAt"),
    volunteers: getDatedRecords(volunteersSnapshot, "createdAt"),
    events: getDatedRecords(eventsSnapshot, "scheduled_time"),
  };
};

export function useAnalyticsData() {
  const [state, setState] = useState<AnalyticsDataState>({ status: "loading" });

  const reload = useCallback(async () => {
    setState({ status: "loading" });
    try {
      setState({ status: "success", data: await fetchAnalyticsData() });
    } catch (error) {
      setState({ status: "error", error });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
