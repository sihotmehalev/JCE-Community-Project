import { act, renderHook } from "@testing-library/react";
import type { User } from "firebase/auth";
import { beforeEach, expect, test, vi } from "vitest";
import { auth } from "../../../config/firebaseConfig";
import { getDoc } from "firebase/firestore";
import { useNavbarAuth } from "./useNavbarAuth";

type AuthStateListener = (user: User | null) => Promise<void>;

const authMocks = vi.hoisted(() => ({
  listener: null as AuthStateListener | null,
  unsubscribe: vi.fn(),
  onAuthStateChanged: vi.fn(),
  signOut: vi.fn(),
  getDoc: vi.fn(),
  doc: vi.fn(),
}));

vi.mock("../../../config/firebaseConfig", () => ({
  auth: { currentUser: { uid: "user-1" } },
  db: {},
}));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn(
    (_auth: unknown, listener: AuthStateListener) => {
      authMocks.listener = listener;
      return authMocks.unsubscribe;
    },
  ),
  signOut: authMocks.signOut,
}));
vi.mock("firebase/firestore", () => ({
  doc: authMocks.doc,
  getDoc: authMocks.getDoc,
}));

beforeEach(() => {
  vi.clearAllMocks();
  authMocks.listener = null;
});

test("resolves the user's role and clears it after logout", async () => {
  authMocks.getDoc
    .mockResolvedValueOnce({
      exists: () => false,
    } as Awaited<ReturnType<typeof getDoc>>)
    .mockResolvedValueOnce({
      exists: () => true,
    } as Awaited<ReturnType<typeof getDoc>>);
  authMocks.signOut.mockResolvedValue(undefined);

  const { result, unmount } = renderHook(() => useNavbarAuth());
  const user = { uid: "user-1" } as User;

  expect(authMocks.listener).toBeDefined();
  await act(async () => {
    await authMocks.listener?.(user);
  });

  expect(result.current.user?.uid).toBe("user-1");
  expect(result.current.role).toBe("admin-second");
  expect(authMocks.getDoc).toHaveBeenCalledTimes(2);

  await act(async () => result.current.logout());

  expect(result.current.user).toBeNull();
  expect(result.current.role).toBeNull();
  expect(authMocks.signOut).toHaveBeenCalledWith(auth);

  unmount();
  expect(authMocks.unsubscribe).toHaveBeenCalledOnce();
});
