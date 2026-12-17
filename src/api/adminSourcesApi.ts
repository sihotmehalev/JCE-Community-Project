import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type Query,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import { readAdminRecord, readFormConfig, readPerson } from "../utils/adminData";

import type {
  AdminFormConfig,
  AdminPerson,
  AdminRecord,
  AdminSources,
  PersonRole,
} from "../types/admin.types";

type SourceKey = keyof AdminSources;

// Listeners hand over a reader instead of a value so parsing errors are
// handled in one place, alongside Firestore listener errors.
type SourceListener<T> = (
  onData: (read: () => T) => void,
  onError: (error: unknown) => void,
) => Unsubscribe;

export interface AdminSourceHandlers {
  onSource: <K extends SourceKey>(key: K, value: AdminSources[K]) => void;
  onReady: () => void;
  onError: (error: unknown) => void;
}

const listenToPeople =
  (
    collectionName: "Volunteers" | "Requesters",
    role: PersonRole,
  ): SourceListener<AdminPerson[]> =>
  (onData, onError) =>
    onSnapshot(
      collection(db, "Users", "Info", collectionName),
      (snapshot) =>
        onData(() => snapshot.docs.map((item) => readPerson(item, role))),
      onError,
    );

const listenToRecords =
  (getQuery: () => Query): SourceListener<AdminRecord[]> =>
  (onData, onError) =>
    onSnapshot(
      getQuery(),
      (snapshot) => onData(() => snapshot.docs.map(readAdminRecord)),
      onError,
    );

const listenToFormConfig =
  (role: PersonRole): SourceListener<AdminFormConfig> =>
  (onData, onError) =>
    onSnapshot(
      doc(db, "admin_form_configs", `${role}_config`),
      (snapshot) => onData(() => readFormConfig(snapshot.data())),
      onError,
    );

const SOURCE_LISTENERS: {
  [K in SourceKey]: SourceListener<AdminSources[K]>;
} = {
  volunteers: listenToPeople("Volunteers", "volunteer"),
  requesters: listenToPeople("Requesters", "requester"),
  requests: listenToRecords(() =>
    query(
      collection(db, "Requests"),
      where("status", "==", "waiting_for_admin_approval"),
    ),
  ),
  matches: listenToRecords(() => collection(db, "Matches")),
  requesterFormConfig: listenToFormConfig("requester"),
  volunteerFormConfig: listenToFormConfig("volunteer"),
};

const SOURCE_KEYS = Object.keys(SOURCE_LISTENERS) as SourceKey[];

/**
 * Subscribes to every admin dashboard source. `onReady` fires once, after each
 * source has delivered its first value. The first failure stops all listeners
 * and reports through `onError`; nothing is delivered after that or after the
 * returned unsubscribe is called.
 */
export function subscribeToAdminSources({
  onSource,
  onReady,
  onError,
}: AdminSourceHandlers): Unsubscribe {
  const received = new Set<SourceKey>();
  const subscriptions: Unsubscribe[] = [];
  let active = true;

  const stop = () => {
    active = false;
    subscriptions.splice(0).forEach((unsubscribe) => unsubscribe());
  };

  const fail = (error: unknown) => {
    if (!active) return;
    stop();
    onError(error);
  };

  const receive = <K extends SourceKey>(
    key: K,
    read: () => AdminSources[K],
  ) => {
    if (!active) return;
    let value: AdminSources[K];
    try {
      value = read();
    } catch (error) {
      fail(error);
      return;
    }
    onSource(key, value);
    if (received.has(key)) return;
    received.add(key);
    if (received.size === SOURCE_KEYS.length) onReady();
  };

  const listen = <K extends SourceKey>(key: K) =>
    SOURCE_LISTENERS[key]((read) => receive(key, read), fail);

  try {
    SOURCE_KEYS.forEach((key) => subscriptions.push(listen(key)));
  } catch (error) {
    fail(error);
  }
  return stop;
}
