import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { getDoc, onSnapshot } from "firebase/firestore";
import { useAdminDashboardData } from "../hooks/useAdminDashboardData";

const { listeners, stop } = vi.hoisted(() => ({
  listeners: new Map<string, { next: (value: unknown) => void; error: (error: Error) => void }>(),
  stop: vi.fn(),
}));
vi.mock("../config/firebaseConfig", () => ({ db: {} }));
vi.mock("firebase/firestore", async importOriginal => ({
  ...await importOriginal<typeof import("firebase/firestore")>(),
  collection: (_db: unknown, ...path: string[]) => path.join("/"),
  doc: (_db: unknown, ...path: string[]) => path.join("/"),
  query: (ref: string) => ref,
  getDoc: vi.fn(),
  onSnapshot: vi.fn((ref: string, next: (value: unknown) => void, error: (error: Error) => void) => {
    listeners.set(ref, { next, error });
    return () => stop(ref);
  }),
}));

const paths = [
  "Users/Info/Volunteers", "Users/Info/Requesters", "Requests", "Matches",
  "admin_form_configs/requester_config", "admin_form_configs/volunteer_config",
];
function emit(path: string, value: unknown) {
  const listener = listeners.get(path);
  if (!listener) throw new Error(`No subscription for ${path}`);
  act(() => listener.next(value));
}
function emitPeople(path: string, name: string) {
  emit(path, { docs: [{ id: "p1", data: () => ({ fullName: name, email: "test@example.com" }) }] });
}
function emitAll() {
  emitPeople(paths[0], "Volunteer");
  emitPeople(paths[1], "Requester");
  emit(paths[2], { docs: [] });
  emit(paths[3], { docs: [{ id: "m1", data: () => ({ requesterId: "p1", volunteerId: "p1" }) }] });
  emit(paths[4], { data: () => ({}) });
  emit(paths[5], { data: () => ({}) });
}

beforeEach(() => {
  vi.clearAllMocks();
  listeners.clear();
});

test("waits for all six sources and joins current people without per-record reads", () => {
  const { result, unmount } = renderHook(useAdminDashboardData);
  emit(paths[3], { docs: [] });
  emit(paths[4], { data: () => ({}) });
  expect(result.current.status).toBe("loading");
  emitAll();
  expect(result.current.status).toBe("ready");
  expect(result.current.data.activeMatches[0].requesterInfo?.fullName).toBe("Requester");
  emitPeople(paths[1], "Renamed requester");
  expect(result.current.data.activeMatches[0].requesterInfo?.fullName).toBe("Renamed requester");
  expect(getDoc).not.toHaveBeenCalled();
  expect(onSnapshot).toHaveBeenCalledTimes(6);
  const people = result.current.data.allUsers;
  emit(paths[2], { docs: [] });
  expect(result.current.data.allUsers).toBe(people);
  unmount();
  expect(stop).toHaveBeenCalledTimes(6);
});

test("keeps joined lists stable when unrelated sources update", () => {
  const { result } = renderHook(useAdminDashboardData);
  emitAll();
  const { activeMatches } = result.current.data;
  emit(paths[2], { docs: [] });
  expect(result.current.data.activeMatches).toBe(activeMatches);
  const { pendingRequests } = result.current.data;
  emit(paths[3], { docs: [] });
  emit(paths[5], { data: () => ({ hideNoteField: true }) });
  expect(result.current.data.pendingRequests).toBe(pendingRequests);
  expect(result.current.data.activeMatches).not.toBe(activeMatches);
});

test("surfaces listener errors and retries without leaking subscriptions", () => {
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  const { result, unmount } = renderHook(useAdminDashboardData);
  act(() => listeners.get(paths[0])?.error(new Error("permission-denied")));
  emitAll();
  expect(result.current.status).toBe("error");
  expect(errorLog).toHaveBeenCalled();
  const stale = listeners.get(paths[1]);
  act(() => result.current.retry());
  expect(stop).toHaveBeenCalledTimes(6);
  expect(result.current.status).toBe("loading");
  act(() => stale?.next({ docs: [] }));
  emitAll();
  expect(result.current.status).toBe("ready");
  unmount();
  expect(stop).toHaveBeenCalledTimes(12);
  errorLog.mockRestore();
});

test("invalid custom field data is reported instead of leaving a spinner or crashing a tab", () => {
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  const { result } = renderHook(useAdminDashboardData);
  emit(paths[4], { data: () => ({ customFields: [null] }) });
  expect(result.current.status).toBe("error");
  expect(errorLog).toHaveBeenCalled();
  errorLog.mockRestore();
});

test("cleans up earlier listeners when setting up a later listener throws", () => {
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(onSnapshot)
    .mockImplementationOnce(() => () => stop("first"))
    .mockImplementationOnce(() => { throw new Error("Invalid query"); });
  const { result, unmount } = renderHook(useAdminDashboardData);
  expect(result.current.status).toBe("error");
  expect(stop).toHaveBeenCalledExactlyOnceWith("first");
  unmount();
  expect(stop).toHaveBeenCalledTimes(1);
  errorLog.mockRestore();
});
