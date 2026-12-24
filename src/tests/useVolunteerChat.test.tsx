import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createNotification } from "../api/volunteerDashboardApi";
import { useVolunteerChat } from "../hooks/useVolunteerChat";
import type { VolunteerDashboardMatch } from "../types/volunteerDashboard.types";

const mocks = vi.hoisted(() => ({
  addDoc: vi.fn(async () => ({ id: "sent-message" })),
  collection: vi.fn(() => "messages"),
  doc: vi.fn(() => "user-document"),
  getDoc: vi.fn(async () => ({
    data: () => ({ conversationsWithAdminId: "admin-conversation" }),
  })),
  getDocs: vi.fn(async (...args: unknown[]) => {
    void args;
    return {
      docs: [] as Array<{
        id: string;
        ref: string;
        data: () => Record<string, unknown>;
      }>,
    };
  }),
  onSnapshot: vi.fn((...args: unknown[]) => {
    void args;
    return vi.fn();
  }),
  orderBy: vi.fn(() => "ordered"),
  query: vi.fn(() => "query"),
  serverTimestamp: vi.fn(() => "server-time"),
  updateDoc: vi.fn(async () => undefined),
  writeBatch: vi.fn(() => ({
    update: vi.fn(),
    commit: vi.fn(async () => undefined),
  })),
}));

vi.mock("../config/firebaseConfig", () => ({ db: "test-db" }));
vi.mock("firebase/firestore", () => mocks);
vi.mock("../api/volunteerDashboardApi", () => ({
  createNotification: vi.fn(async () => undefined),
}));

const match: VolunteerDashboardMatch = {
  id: "match-1",
  requesterId: "requester-1",
  volunteerId: "volunteer-1",
  requester: { id: "requester-1", fullName: "Dana" },
};

function createOptions(setAlertMessage = vi.fn()) {
  return {
    user: { uid: "volunteer-1" },
    matches: [match],
    volProfile: { fullName: "Roni" },
    setAlertMessage,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getDocs.mockResolvedValue({ docs: [] });
  mocks.getDoc.mockResolvedValue({
    data: () => ({ conversationsWithAdminId: "admin-conversation" }),
  });
});

describe("useVolunteerChat", () => {
  test("opens a match chat, marks incoming messages seen, and sends with a notification", async () => {
    const incomingMessage = {
      id: "incoming-message",
      ref: "incoming-message",
      data: () => ({ senderId: "requester-1", seenByOther: false }),
    };
    mocks.getDocs.mockResolvedValueOnce({ docs: [incomingMessage] });
    const { result } = renderHook(() => useVolunteerChat(createOptions()), { wrapper: MemoryRouter });

    await act(async () => {
      await result.current.openChat(match.id);
    });

    const batch = mocks.writeBatch.mock.results[0].value;
    expect(batch.update).toHaveBeenCalledWith(
      "incoming-message",
      { seenByOther: true },
    );
    expect(result.current.activeMatchId).toBe(match.id);

    const snapshotCallback = mocks.onSnapshot.mock.calls[0][1] as (
      snapshot: { docs: Array<{ id: string; data: () => Record<string, unknown> }> }
    ) => void;
    act(() => {
      snapshotCallback({
        docs: [{
          id: "incoming-message",
          data: () => ({ senderId: "requester-1", text: "Hello" }),
        }],
      });
    });
    expect(result.current.messages).toEqual([{
      id: "incoming-message",
      senderId: "requester-1",
      text: "Hello",
    }]);

    act(() => result.current.setNewMsg("  Thanks  "));
    await act(async () => {
      await result.current.sendMessage();
    });
    expect(mocks.addDoc).toHaveBeenCalledWith("messages", {
      text: "Thanks",
      senderId: "volunteer-1",
      createdAt: "server-time",
      seenByOther: false,
    });
    expect(createNotification).toHaveBeenCalledWith(
      "requester-1",
      "הודעה חדשה מ־Roni",
      "/requester-dashboard?chatWith=match-1",
    );
    expect(result.current.newMsg).toBe("");
  });

  test("opens admin chat and sends a message using the volunteer conversation ID", async () => {
    const { result } = renderHook(() => useVolunteerChat(createOptions()), { wrapper: MemoryRouter });

    await act(async () => {
      await result.current.openAdminChat();
    });
    expect(result.current.showAdminChatPanel).toBe(true);

    act(() => result.current.setAdminNewMsg("  Question  "));
    await act(async () => {
      await result.current.sendAdminMessage();
    });
    expect(mocks.addDoc).toHaveBeenCalledWith("messages", {
      text: "Question",
      senderId: "volunteer-1",
      timestamp: "server-time",
      seenByOther: false,
    });
    expect(result.current.adminMessages).toEqual([{
      text: "Question",
      senderId: "volunteer-1",
      timestamp: "server-time",
      seenByOther: false,
    }]);
  });

  test("opens a matching chat from the dashboard query parameter", async () => {
    mocks.getDocs.mockResolvedValue({ docs: [] });
    renderHook(() => useVolunteerChat(createOptions()), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[`/volunteer-dashboard?chatWith=${match.id}`]}>
          {children}
        </MemoryRouter>
      ),
    });

    expect(mocks.getDocs).toHaveBeenCalledWith("messages");
  });
});
