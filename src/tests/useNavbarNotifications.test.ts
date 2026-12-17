import { act, renderHook, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";
import { beforeEach, expect, test, vi } from "vitest";
import { useNavbarNotifications } from "../hooks/useNavbarNotifications";

const firestoreMocks = vi.hoisted(() => {
  const unsubscribe = vi.fn();
  const batch = {
    update: vi.fn(),
    delete: vi.fn(),
    commit: vi.fn().mockResolvedValue(undefined),
  };
  const listeners: Array<
    (snapshot: {
      docs: { id: string; data: () => Record<string, unknown> }[];
    }) => void
  > = [];

  return {
    unsubscribe,
    batch,
    listeners,
    onSnapshot: vi.fn(
      (...args: [
        unknown,
        (snapshot: {
          docs: { id: string; data: () => Record<string, unknown> }[];
        }) => void,
      ]) => {
        listeners.push(args[1]);
        return unsubscribe;
      },
    ),
    getDocs: vi.fn().mockResolvedValue({
      forEach: (callback: (document: { ref: string }) => void) =>
        callback({ ref: "notification-reference" }),
    }),
    collection: vi.fn(),
    doc: vi.fn(() => "notification-reference"),
    orderBy: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    writeBatch: vi.fn(() => batch),
  };
});

vi.mock("../config/firebaseConfig", () => ({
  auth: { currentUser: { uid: "user-1" } },
  db: {},
}));
vi.mock("firebase/firestore", () => ({
  collection: firestoreMocks.collection,
  doc: firestoreMocks.doc,
  getDocs: firestoreMocks.getDocs,
  onSnapshot: firestoreMocks.onSnapshot,
  orderBy: firestoreMocks.orderBy,
  query: firestoreMocks.query,
  where: firestoreMocks.where,
  writeBatch: firestoreMocks.writeBatch,
}));

beforeEach(() => {
  vi.clearAllMocks();
  firestoreMocks.listeners.length = 0;
  firestoreMocks.batch.commit.mockResolvedValue(undefined);
  firestoreMocks.getDocs.mockResolvedValue({
    forEach: (callback: (document: { ref: string }) => void) =>
      callback({ ref: "notification-reference" }),
  });
});

test("subscribes to notifications, marks unread items read, and clears them", async () => {
  const user = { uid: "user-1" } as User;
  const { result, unmount } = renderHook(() =>
    useNavbarNotifications(user, "requester"),
  );
  const onSnapshotNext = firestoreMocks.listeners[0];

  expect(onSnapshotNext).toBeDefined();
  act(() => {
    onSnapshotNext?.({
      docs: [
        {
          id: "unread",
          data: () => ({ message: "New message", read: false }),
        },
        {
          id: "read",
          data: () => ({ message: "Old message", read: true }),
        },
      ],
    });
  });

  expect(result.current.notifications).toHaveLength(2);
  expect(result.current.unreadCount).toBe(1);

  act(() => result.current.toggleOpen());
  expect(result.current.isOpen).toBe(true);
  await waitFor(() => {
    expect(firestoreMocks.batch.update).toHaveBeenCalledTimes(1);
  });
  expect(firestoreMocks.batch.update).toHaveBeenCalledWith(
    "notification-reference",
    { read: true },
  );

  await act(async () => result.current.clearAll());
  expect(firestoreMocks.batch.delete).toHaveBeenCalledWith(
    "notification-reference",
  );
  expect(result.current.isOpen).toBe(false);

  unmount();
  expect(firestoreMocks.unsubscribe).toHaveBeenCalledOnce();
});
