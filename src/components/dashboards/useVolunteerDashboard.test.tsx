import { act, renderHook, waitFor } from "@testing-library/react";
import { setDoc } from "firebase/firestore";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useVolunteerDashboard } from "./useVolunteerDashboard";

const mocks = vi.hoisted(() => ({
  authState: {
    status: "loading" as "loading" | "ready",
    user: null as { uid: string } | null,
  },
  arrayUnion: vi.fn(() => "array-union"),
  collection: vi.fn(() => "collection"),
  doc: vi.fn(() => "document"),
  onSnapshot: vi.fn((...args: unknown[]) => {
    void args;
    return vi.fn();
  }),
  query: vi.fn(() => "query"),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(async () => undefined),
  where: vi.fn(() => "where"),
}));

vi.mock("../../config/firebaseConfig", () => ({ db: "test-db" }));
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => mocks.authState,
}));
vi.mock("./volunteerDashboardApi", () => ({
  fetchRequester: vi.fn(async () => null),
}));
vi.mock("firebase/firestore", () => ({
  arrayUnion: mocks.arrayUnion,
  collection: mocks.collection,
  doc: mocks.doc,
  onSnapshot: mocks.onSnapshot,
  query: mocks.query,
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
      expect(mocks.onSnapshot).toHaveBeenCalledTimes(5);
    });

    await act(async () => {
      await result.current.toggleAvailability();
    });
    expect(setDoc).toHaveBeenCalledWith(
      "document",
      { isAvailable: true },
      { merge: true },
    );

    const unsubscribeFunctions = mocks.onSnapshot.mock.results.map(
      ({ value }) => value as ReturnType<typeof vi.fn>,
    );
    unmount();
    expect(unsubscribeFunctions.every((unsubscribe) => unsubscribe.mock.calls.length === 1))
      .toBe(true);
  });
});
