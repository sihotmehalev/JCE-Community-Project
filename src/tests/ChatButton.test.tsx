import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import ChatButton from "../components/ui/ChatButton";

const mocks = vi.hoisted(() => ({
  onSnapshot: vi.fn(),
  waitForPendingWrites: vi.fn(),
}));

vi.mock("../config/firebaseConfig", () => ({ db: {} }));
vi.mock("firebase/firestore", async importOriginal => {
  const firestore = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...firestore,
    collection: vi.fn(() => "messages"),
    onSnapshot: mocks.onSnapshot,
    query: vi.fn(() => "unread-query"),
    waitForPendingWrites: mocks.waitForPendingWrites,
    where: vi.fn(() => ({})),
  };
});

let emitSnapshot: ((snapshot: { size: number }) => void) | undefined;
const unsubscribe = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  emitSnapshot = undefined;
  mocks.waitForPendingWrites.mockResolvedValue(undefined);
  mocks.onSnapshot.mockImplementation(
    (_query: unknown, onNext: (snapshot: { size: number }) => void) => {
      emitSnapshot = onNext;
      return unsubscribe;
    },
  );
});

describe("ChatButton", () => {
  test("subscribes to unread messages and caps the displayed count at 99+", async () => {
    const { unmount } = render(
      <ChatButton
        conversationId="conversation-1"
        onClick={vi.fn()}
        currentUserId="current-user"
        otherUserId="other-user"
      >
        Open chat
      </ChatButton>,
    );

    await waitFor(() => expect(mocks.onSnapshot).toHaveBeenCalledOnce());
    act(() => emitSnapshot?.({ size: 100 }));
    expect(screen.getByText("99+")).toBeInTheDocument();

    unmount();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  test("waits for the user's pending writes and skips the listener after unmount", async () => {
    let commit: () => void = () => {};
    mocks.waitForPendingWrites.mockReturnValue(new Promise<void>(resolve => { commit = resolve; }));
    const { unmount } = render(
      <ChatButton conversationId="new-admin-chat" onClick={vi.fn()} currentUserId="current-user" otherUserId="1">
        Open chat
      </ChatButton>,
    );

    expect(mocks.onSnapshot).not.toHaveBeenCalled();
    unmount();
    await act(async () => commit());
    expect(mocks.onSnapshot).not.toHaveBeenCalled();
  });

  test("does not subscribe when conversation identifiers are missing", () => {
    render(
      <ChatButton onClick={vi.fn()} currentUserId="current-user">
        Open chat
      </ChatButton>,
    );

    expect(mocks.onSnapshot).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeInTheDocument();
  });
});
