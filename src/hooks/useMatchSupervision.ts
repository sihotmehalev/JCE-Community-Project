import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { formatAdminValue } from "../utils/matchingFormat";

import { cancelMatch } from "../api/matchSupervisionApi";

import { usePagination } from "./usePagination";

import type { AdminRecord } from "../types/admin.types";
import type { CustomAlertType } from "../types/customAlertType.types";

interface MatchSession extends Record<string, unknown> {
  id: string;
  scheduledTime?: Timestamp;
}

type MatchSortColumn = "requesterInfo.fullName" | "volunteerInfo.fullName";
type MatchSortOrder = "asc" | "desc";

function readSession(snapshot: QueryDocumentSnapshot): MatchSession {
  const data = snapshot.data();
  return {
    ...data,
    id: snapshot.id,
    scheduledTime:
      data.scheduledTime instanceof Timestamp ? data.scheduledTime : undefined,
  };
}

export function useMatchSupervision(matches: readonly AdminRecord[]) {
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<MatchSortColumn | null>(null);
  const [sortOrder, setSortOrder] = useState<MatchSortOrder>("asc");
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [showSessions, setShowSessions] = useState(false);
  const [sessions, setSessions] = useState<MatchSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [cancelAlert, setCancelAlert] = useState<{
    message: string;
    type: CustomAlertType;
  } | null>(null);
  const cancelInProgress = useRef(false);

  const filteredMatches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return matches
      .filter((match) => {
        const requestId =
          typeof match.requestId === "string" ? match.requestId : "";
        return (
          !term ||
          match.requesterInfo?.fullName.toLowerCase().includes(term) ||
          match.volunteerInfo?.fullName.toLowerCase().includes(term) ||
          requestId.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        if (!sortColumn) return 0;
        const aValue =
          sortColumn === "requesterInfo.fullName"
            ? (a.requesterInfo?.fullName ?? "")
            : (a.volunteerInfo?.fullName ?? "");
        const bValue =
          sortColumn === "requesterInfo.fullName"
            ? (b.requesterInfo?.fullName ?? "")
            : (b.volunteerInfo?.fullName ?? "");
        return sortOrder === "asc"
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      });
  }, [matches, search, sortColumn, sortOrder]);

  const {
    pageItems: pageMatches,
    page: matchPage,
    pageCount: matchPageCount,
    setPage: setMatchPage,
  } = usePagination(filteredMatches, 10);
  const {
    pageItems: pageSessions,
    page: sessionPage,
    pageCount: sessionPageCount,
    setPage: setSessionPage,
  } = usePagination(sessions, 10);
  const selectedMatch = matches.find((match) => match.id === selectedMatchId);

  useEffect(() => {
    setMatchPage(1);
  }, [search, sortColumn, sortOrder, setMatchPage]);

  useEffect(() => {
    setSessionPage(1);
  }, [selectedMatchId, setSessionPage]);

  useEffect(() => {
    if (!selectedMatchId || !showSessions) return;
    setSessions([]);
    setSessionError(null);
    setLoadingSessions(true);
    const sessionsQuery = query(
      collection(db, "Sessions"),
      where("matchId", "==", selectedMatchId),
      orderBy("scheduledTime"),
    );
    return onSnapshot(
      sessionsQuery,
      (snapshot) => {
        try {
          setSessions(snapshot.docs.map(readSession));
          setLoadingSessions(false);
        } catch (error) {
          console.error("Error reading match sessions:", error);
          setSessionError("שגיאה בטעינת הפגישות");
          setLoadingSessions(false);
        }
      },
      (error) => {
        console.error("Error fetching sessions:", error);
        setSessionError("שגיאה בטעינת הפגישות");
        setLoadingSessions(false);
      },
    );
  }, [selectedMatchId, showSessions]);

  const handleSort = useCallback(
    (column: MatchSortColumn) => {
      setSortOrder((currentOrder) =>
        sortColumn === column && currentOrder === "asc" ? "desc" : "asc",
      );
      setSortColumn(column);
    },
    [sortColumn],
  );

  const openSessions = useCallback((matchId: string) => {
    setSelectedMatchId(matchId);
    setShowSessions(true);
    setSelectedSummary(null);
  }, []);

  const closeSessions = useCallback(() => {
    setShowSessions(false);
    setSelectedMatchId(null);
    setSelectedSummary(null);
  }, []);

  const openCancelModal = useCallback((matchId: string) => {
    setSelectedMatchId(matchId);
    setShowSessions(false);
    setShowCancelModal(true);
  }, []);

  const closeCancelModal = useCallback(() => setShowCancelModal(false), []);

  const openSessionSummary = useCallback((summary: unknown) => {
    if (summary === undefined || summary === null || summary === "") return;
    setSelectedSummary(formatAdminValue(summary));
  }, []);

  const closeSessionSummary = useCallback(() => setSelectedSummary(null), []);
  const clearCancelAlert = useCallback(() => setCancelAlert(null), []);

  const confirmCancelMatch = useCallback(async () => {
    if (!selectedMatchId || cancelInProgress.current) return;
    cancelInProgress.current = true;
    setCanceling(true);
    try {
      await cancelMatch(selectedMatchId);
      setShowCancelModal(false);
      setSelectedMatchId(null);
      setCancelAlert({ message: "ההתאמה בוטלה בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error cancelling match:", error);
      setCancelAlert({ message: "שגיאה בביטול ההתאמה", type: "error" });
    } finally {
      cancelInProgress.current = false;
      setCanceling(false);
    }
  }, [selectedMatchId]);

  return {
    search,
    setSearch,
    sortColumn,
    sortOrder,
    handleSort,
    matches: filteredMatches,
    pageMatches,
    matchPage,
    matchPageCount,
    setMatchPage,
    selectedMatch,
    showSessions,
    sessions: pageSessions,
    sessionPage,
    sessionPageCount,
    setSessionPage,
    loadingSessions,
    sessionError,
    openSessions,
    closeSessions,
    openSessionSummary,
    selectedSummary,
    closeSessionSummary,
    showCancelModal,
    canceling,
    cancelAlert,
    openCancelModal,
    closeCancelModal,
    confirmCancelMatch,
    clearCancelAlert,
  };
}
