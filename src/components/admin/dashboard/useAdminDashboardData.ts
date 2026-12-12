import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, query, where, type Unsubscribe } from "firebase/firestore";
import { db } from "../../../config/firebaseConfig";
import { readAdminRecord, readFormConfig, readPerson } from "./adminData";
import type { AdminDashboardData, AdminRecord, AdminSources } from "./types";

function emptySources(): AdminSources {
  return {
    requesters: [], volunteers: [], requests: [], matches: [],
    requesterFormConfig: readFormConfig(), volunteerFormConfig: readFormConfig(),
  };
}

export function useAdminDashboardData() {
  const [sources, setSources] = useState(emptySources);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);

  useEffect(() => {
    setStatus("loading");
    const received = new Set<keyof AdminSources>();
    const subscriptions: Unsubscribe[] = [];
    let live = true;
    let failed = false;
    const fail = (error: unknown) => {
      if (!live || failed) return;
      failed = true;
      console.error("Error loading admin dashboard:", error);
      subscriptions.splice(0).forEach(unsubscribe => unsubscribe());
      setStatus("error");
    };
    const receive = <K extends keyof AdminSources>(key: K, read: () => AdminSources[K]) => {
      if (!live || failed) return;
      try {
        const value = read();
        setSources(previous => ({ ...previous, [key]: value }));
        received.add(key);
        if (received.size === 6) setStatus("ready");
      } catch (error) {
        fail(error);
      }
    };

    try {
      subscriptions.push(onSnapshot(collection(db, "Users", "Info", "Volunteers"), snapshot =>
        receive("volunteers", () => snapshot.docs.map(item => readPerson(item, "volunteer"))), fail));
      subscriptions.push(onSnapshot(collection(db, "Users", "Info", "Requesters"), snapshot =>
        receive("requesters", () => snapshot.docs.map(item => readPerson(item, "requester"))), fail));
      subscriptions.push(onSnapshot(query(collection(db, "Requests"), where("status", "==", "waiting_for_admin_approval")), snapshot =>
        receive("requests", () => snapshot.docs.map(readAdminRecord)), fail));
      subscriptions.push(onSnapshot(collection(db, "Matches"), snapshot =>
        receive("matches", () => snapshot.docs.map(readAdminRecord)), fail));
      subscriptions.push(onSnapshot(doc(db, "admin_form_configs", "requester_config"), snapshot =>
        receive("requesterFormConfig", () => readFormConfig(snapshot.data())), fail));
      subscriptions.push(onSnapshot(doc(db, "admin_form_configs", "volunteer_config"), snapshot =>
        receive("volunteerFormConfig", () => readFormConfig(snapshot.data())), fail));
    } catch (error) {
      fail(error);
    }
    return () => {
      live = false;
      subscriptions.forEach(unsubscribe => unsubscribe());
    };
  }, [attempt]);

  const people = useMemo(() => ({
    allUsers: [...sources.volunteers, ...sources.requesters],
    requesters: new Map(sources.requesters.map(person => [person.id, person])),
    volunteers: new Map(sources.volunteers.map(person => [person.id, person])),
  }), [sources.requesters, sources.volunteers]);
  const data = useMemo<AdminDashboardData>(() => {
    const withPeople = (record: AdminRecord): AdminRecord => ({
      ...record,
      requesterInfo: record.requesterId ? people.requesters.get(record.requesterId) : undefined,
      volunteerInfo: record.volunteerId ? people.volunteers.get(record.volunteerId) : undefined,
    });
    return {
      ...sources,
      allUsers: people.allUsers,
      pendingRequests: sources.requests.map(withPeople),
      activeMatches: sources.matches.map(withPeople),
    };
  }, [sources, people]);

  return { status, data, retry };
}
