import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { cancelMatch } from "../api/matchSupervisionApi";
import type { AdminRecord } from "../types/admin.types";
import { useMatchSupervision } from "../hooks/useMatchSupervision";

const mocks = vi.hoisted(() => ({
  onSnapshot: vi.fn(),
  cancelMatch: vi.fn(),
}));

vi.mock("../config/firebaseConfig", () => ({ db: {} }));
vi.mock("firebase/firestore", async importOriginal => {
  const firestore = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...firestore,
    collection: vi.fn(() => ({})),
    onSnapshot: mocks.onSnapshot,
    orderBy: vi.fn(() => ({})),
    query: vi.fn(() => ({})),
    where: vi.fn(() => ({})),
  };
});
vi.mock("../api/matchSupervisionApi", () => ({ cancelMatch: mocks.cancelMatch }));

const REQUESTER = {
  id: "requester-1",
  role: "requester" as const,
  fullName: "Dana",
  email: "dana@example.com",
  age: 50,
  gender: "",
  profession: "",
  maritalStatus: "",
  personal: true,
  approved: "",
  activeMatchIds: [],
  derivedDisplayStatus: "פעיל",
};

const MATCHES: AdminRecord[] = [
  {
    id: "match-1",
    requestId: "request-1",
    requesterInfo: REQUESTER,
    volunteerInfo: {
      id: "volunteer-1",
      role: "volunteer",
      fullName: "Roni",
      email: "roni@example.com",
      age: 50,
      gender: "",
      profession: "",
      maritalStatus: "",
      personal: false,
      approved: "true",
      activeMatchIds: [],
      derivedDisplayStatus: "פעיל",
    },
  },
  {
    id: "match-2",
    requestId: "request-2",
    requesterInfo: {
      ...REQUESTER,
      id: "requester-2",
      fullName: "Avi",
    },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.onSnapshot.mockReturnValue(vi.fn());
  mocks.cancelMatch.mockResolvedValue(undefined);
});

describe("useMatchSupervision", () => {
  test("filters by participant or request id and sorts by selected participant", () => {
    const { result } = renderHook(() => useMatchSupervision(MATCHES));

    act(() => result.current.handleSort("requesterInfo.fullName"));
    expect(result.current.pageMatches.map(match => match.id)).toEqual(["match-2", "match-1"]);

    act(() => result.current.setSearch("request-1"));
    expect(result.current.matches.map(match => match.id)).toEqual(["match-1"]);
  });

  test("cancels the selected match and exposes success or failure feedback", async () => {
    const { result } = renderHook(() => useMatchSupervision(MATCHES));
    act(() => result.current.openCancelModal("match-1"));
    await act(async () => result.current.confirmCancelMatch());

    expect(cancelMatch).toHaveBeenCalledWith("match-1");
    expect(result.current.showCancelModal).toBe(false);
    expect(result.current.cancelAlert?.message).toBe("ההתאמה בוטלה בהצלחה");

    mocks.cancelMatch.mockRejectedValueOnce(new Error("permission-denied"));
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    act(() => result.current.openCancelModal("match-2"));
    await act(async () => result.current.confirmCancelMatch());
    await waitFor(() => expect(result.current.cancelAlert?.message).toBe("שגיאה בביטול ההתאמה"));
    expect(result.current.showCancelModal).toBe(true);
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });
});
