import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AdminChatButton from "../components/ui/AdminChatButton";

const mocks = vi.hoisted(() => ({
  onSnapshot: vi.fn(),
}));

vi.mock("../config/firebaseConfig", () => ({ db: {} }));
vi.mock("firebase/firestore", async importOriginal => {
  const firestore = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...firestore,
    collection: vi.fn(() => "messages"),
    onSnapshot: mocks.onSnapshot,
    query: vi.fn(() => "unread-query"),
    where: vi.fn(() => ({})),
  };
});

let emitSnapshot: ((snapshot: { size: number }) => void) | undefined;
const unsubscribe = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  emitSnapshot = undefined;
  mocks.onSnapshot.mockImplementation(
    (_query: unknown, onNext: (snapshot: { size: number }) => void) => {
      emitSnapshot = onNext;
      return unsubscribe;
    },
  );
});

describe("AdminChatButton", () => {
  test("uses a controlled unread count and disables interaction", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <AdminChatButton
        onClick={onClick}
        unreadCount={12}
        ariaLabel="Open Dana chat"
        isDisabled
      />,
    );

    const button = screen.getByRole("button", { name: "Open Dana chat" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "פתח צ'אט עם המשתמש");
    expect(screen.getByText("9+")).toBeInTheDocument();
    expect(mocks.onSnapshot).not.toHaveBeenCalled();

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("subscribes for an internal unread count and cleans up", () => {
    const { unmount } = render(
      <AdminChatButton
        conversationId="conversation-1"
        onClick={vi.fn()}
        currentUserId="admin"
        otherUserId="requester"
      />,
    );

    expect(mocks.onSnapshot).toHaveBeenCalledOnce();
    act(() => emitSnapshot?.({ size: 3 }));
    expect(screen.getByText("3")).toBeInTheDocument();

    unmount();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  test("does not subscribe when conversation identifiers are missing", () => {
    render(<AdminChatButton onClick={vi.fn()} />);

    expect(mocks.onSnapshot).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "פתח צ'אט עם המשתמש" }),
    ).toBeInTheDocument();
  });
});
