import { act, renderHook, waitFor } from "@testing-library/react";
import { increment, setDoc, updateDoc } from "firebase/firestore";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createNotification } from "../api/volunteerDashboardApi";
import { useVolunteerDashboard } from "../hooks/useVolunteerDashboard";

const mocks = vi.hoisted(() => ({
  authState: {
    status: "loading" as "loading" | "ready",
    user: null as { uid: string } | null,
  },
  addDoc: vi.fn(async () => undefined),
  arrayUnion: vi.fn(() => "array-union"),
  collection: vi.fn(() => "collection"),
  doc: vi.fn(() => "document"),
  increment: vi.fn(() => "increment"),
  onSnapshot: vi.fn((...args: unknown[]) => {
    void args;
    return vi.fn();
  }),
  query: vi.fn(() => "query"),
  watchRequests: vi.fn((...args: unknown[]) => {
    void args;
    return vi.fn();
  }),
  serverTimestamp: vi.fn(() => "server-time"),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(async () => undefined),
  where: vi.fn(() => "where"),
}));

vi.mock("../config/firebaseConfig", () => ({ db: "test-db" }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => mocks.authState,
}));
vi.mock("../api/volunteerDashboardApi", () => ({
  createNotification: vi.fn(async () => undefined),
  fetchRequester: vi.fn(async () => null),
  watchRequestsWithRequesters: mocks.watchRequests,
}));
vi.mock("firebase/firestore", () => ({
  addDoc: mocks.addDoc,
  arrayUnion: mocks.arrayUnion,
  collection: mocks.collection,
  doc: mocks.doc,
  increment: mocks.increment,
  onSnapshot: mocks.onSnapshot,
  query: mocks.query,
  serverTimestamp: mocks.serverTimestamp,
  setDoc: mocks.setDoc,
  updateDoc: mocks.updateDoc,
  where: mocks.where,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authState.status = "loading";
  mocks.authState.user = null;
});

describe("useVolunteerDashboard", () => {
  test("waits for the shared auth context before subscribing", () => {
    const { result } = renderHook(() => useVolunteerDashboard());

    expect(result.current.authChecked).toBe(false);
    expect(result.current.loading).toBe(true);
    expect(mocks.onSnapshot).not.toHaveBeenCalled();
  });

  test("loads profile state, subscribes to personal request sources, and cleans up", async () => {
    mocks.authState.status = "ready";
    mocks.authState.user = { uid: "volunteer-1" };
    const { result, unmount } = renderHook(() => useVolunteerDashboard());

    expect(result.current.authChecked).toBe(true);
    expect(mocks.onSnapshot).toHaveBeenCalledTimes(1);
    expect(mocks.doc).toHaveBeenCalledWith(
      "test-db",
      "Users",
      "Info",
      "Volunteers",
      "volunteer-1",
    );

    const profileSnapshotCallback = mocks.onSnapshot.mock.calls[0][1] as (
      snapshot: { data: () => Record<string, unknown> }
    ) => void;
    act(() => {
      profileSnapshotCallback({
        data: () => ({
          fullName: "Volunteer",
          personal: true,
          isAvailable: false,
        }),
      });
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.personal).toBe(true);
      expect(result.current.isAvailable).toBe(false);
      // Profile, matches and requests awaiting admin approval.
      expect(mocks.onSnapshot).toHaveBeenCalledTimes(3);
      // Direct requests and the open pool.
      expect(mocks.watchRequests).toHaveBeenCalledTimes(2);
    });

    const [includeDirect, showDirect] = mocks.watchRequests.mock.calls[0].slice(1) as [
      (request: Record<string, unknown>, requester: Record<string, unknown>) => boolean,
      (requests: unknown[]) => void,
    ];
    const includePool = mocks.watchRequests.mock.calls[1][1] as typeof includeDirect;
    expect(includeDirect({}, { personal: true })).toBe(true);
    expect(includeDirect({}, { personal: false })).toBe(false);
    expect(includePool({}, { personal: false })).toBe(true);
    expect(includePool({}, { personal: true })).toBe(false);
    expect(includePool({ declinedVolunteers: ["volunteer-1"] }, { personal: false })).toBe(false);
    const request = { id: "request-1", requester: { id: "requester-1" } };
    act(() => showDirect([request]));
    expect(result.current.direct).toEqual([request]);

    await act(async () => {
      await result.current.toggleAvailability();
    });
    expect(setDoc).toHaveBeenCalledWith(
      "document",
      { isAvailable: true },
      { merge: true },
    );

    const unsubscribeFunctions = [
      ...mocks.onSnapshot.mock.results,
      ...mocks.watchRequests.mock.results,
    ].map(({ value }) => value as ReturnType<typeof vi.fn>);
    unmount();
    expect(unsubscribeFunctions.every((unsubscribe) => unsubscribe.mock.calls.length === 1))
      .toBe(true);
  });

  test("schedules a session, notifies the requester, and increments the match total", async () => {
    mocks.authState.status = "ready";
    mocks.authState.user = { uid: "volunteer-1" };
    const { result } = renderHook(() => useVolunteerDashboard());
    const profileSnapshotCallback = mocks.onSnapshot.mock.calls[0][1] as (
      snapshot: { data: () => Record<string, unknown> }
    ) => void;
    act(() => {
      profileSnapshotCallback({ data: () => ({ fullName: "Roni" }) });
    });

    const onSuccess = vi.fn();
    const match = {
      id: "match-1",
      requesterId: "requester-1",
      volunteerId: "volunteer-1",
      requester: { id: "requester-1" },
    };
    let succeeded = false;
    await act(async () => {
      succeeded = await result.current.handleScheduleSession({
        match,
        scheduledTime: "2030-01-02T10:30",
        duration: 45,
        location: "video",
        notes: "Follow-up",
        onSuccess,
      });
    });

    expect(succeeded).toBe(true);
    expect(mocks.addDoc).toHaveBeenCalledWith("collection", expect.objectContaining({
      matchId: "match-1",
      requesterId: "requester-1",
      volunteerId: "volunteer-1",
      status: "scheduled",
      durationMinutes: 45,
    }));
    expect(createNotification).toHaveBeenCalledWith(
      "requester-1",
      expect.stringContaining("Roni קבע/ה פגישה חדשה בתאריך"),
      "/requester-dashboard",
    );
    expect(increment).toHaveBeenCalledWith(1);
    expect(updateDoc).toHaveBeenCalledWith("document", { totalSessions: "increment" });
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(result.current.alertMessage).toEqual({
      message: "המפגש נקבע בהצלחה!",
      type: "success",
    });
  });
});
