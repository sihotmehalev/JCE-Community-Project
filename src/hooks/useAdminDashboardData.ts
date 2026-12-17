import { useCallback, useEffect, useMemo, useState } from "react";

import { readFormConfig } from "../utils/adminData";
import { subscribeToAdminSources } from "../api/adminSourcesApi";

import type {
  AdminDashboardData,
  AdminPerson,
  AdminRecord,
  AdminSources,
} from "../types/admin.types";

type LoadStatus = "loading" | "ready" | "error";
type PeopleById = Map<string, AdminPerson>;

const emptySources = (): AdminSources => {
  return {
    requesters: [],
    volunteers: [],
    requests: [],
    matches: [],
    requesterFormConfig: readFormConfig(),
    volunteerFormConfig: readFormConfig(),
  };
};

const indexById = (people: AdminPerson[]): PeopleById =>
  new Map(people.map((person) => [person.id, person]));

const withPeople = (
  records: AdminRecord[],
  requesters: PeopleById,
  volunteers: PeopleById,
): AdminRecord[] =>
  records.map((record) => ({
    ...record,
    requesterInfo: record.requesterId
      ? requesters.get(record.requesterId)
      : undefined,
    volunteerInfo: record.volunteerId
      ? volunteers.get(record.volunteerId)
      : undefined,
  }));

export function useAdminDashboardData() {
  const [sources, setSources] = useState(emptySources);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    setStatus("loading");
    return subscribeToAdminSources({
      onSource: (key, value) =>
        setSources((previous) => ({ ...previous, [key]: value })),
      onReady: () => setStatus("ready"),
      onError: (error) => {
        console.error("Error loading admin dashboard:", error);
        setStatus("error");
      },
    });
  }, [attempt]);

  const { requesters, volunteers, requests, matches } = sources;

  const requestersById = useMemo(() => indexById(requesters), [requesters]);
  const volunteersById = useMemo(() => indexById(volunteers), [volunteers]);
  const allUsers = useMemo(
    () => [...volunteers, ...requesters],
    [volunteers, requesters],
  );

  // Separate memos keep each joined list stable when unrelated sources update.
  const pendingRequests = useMemo(
    () => withPeople(requests, requestersById, volunteersById),
    [requests, requestersById, volunteersById],
  );
  const activeMatches = useMemo(
    () => withPeople(matches, requestersById, volunteersById),
    [matches, requestersById, volunteersById],
  );

  const data = useMemo<AdminDashboardData>(
    () => ({ ...sources, allUsers, pendingRequests, activeMatches }),
    [sources, allUsers, pendingRequests, activeMatches],
  );

  return { status, data, retry };
}