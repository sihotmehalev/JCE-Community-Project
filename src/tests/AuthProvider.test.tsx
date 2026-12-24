import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { onAuthStateChanged, type User } from "firebase/auth";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { auth } from "../config/firebaseConfig";
import { useAuth } from "../hooks/useAuth";
import AuthProvider from "../context/auth/AuthProvider";
import type { UserRoleInfo } from "../types/userRole.types";
import { findUserRole } from "../utils/userRole";

vi.mock("../config/firebaseConfig", () => ({
  auth: { currentUser: null },
}));
vi.mock("firebase/auth", () => ({ onAuthStateChanged: vi.fn() }));
vi.mock(import("../utils/userRole"), async (importOriginal) => ({
  ...(await importOriginal()),
  findUserRole: vi.fn(),
}));

const USER = { uid: "user-1" } as User;
const unsubscribe = vi.fn();
let emitAuthState: (user: User | null) => void;

function roleInfo(role: UserRoleInfo["role"]): UserRoleInfo {
  return { role, ref: {} as UserRoleInfo["ref"], data: {} };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function AuthStatus() {
  const { status, user, role, refreshRole } = useAuth();
  return (
    <>
      <p>{`${status}:${user?.uid ?? "none"}:${role ?? "none"}`}</p>
      <button onClick={() => void refreshRole()}>refresh</button>
    </>
  );
}

function renderProvider() {
  return render(
    <AuthProvider>
      <AuthStatus />
    </AuthProvider>,
  );
}

async function signIn(user: User | null) {
  await act(async () => {
    emitAuthState(user);
  });
}

beforeEach(() => {
  vi.mocked(onAuthStateChanged).mockImplementation((_auth, next) => {
    emitAuthState = next as typeof emitAuthState;
    return unsubscribe;
  });
});

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
  Object.assign(auth, { currentUser: null });
});

test("loads until Firebase reports a signed-out user", async () => {
  renderProvider();
  expect(screen.getByText("loading:none:none")).toBeInTheDocument();

  await signIn(null);

  expect(screen.getByText("ready:none:none")).toBeInTheDocument();
  expect(findUserRole).not.toHaveBeenCalled();
});

test("looks up the role once when a user signs in", async () => {
  const lookup = deferred<UserRoleInfo | null>();
  vi.mocked(findUserRole).mockReturnValue(lookup.promise);
  renderProvider();

  await signIn(USER);
  expect(screen.getByText("loading:user-1:none")).toBeInTheDocument();

  await act(async () => lookup.resolve(roleInfo("requester")));

  expect(screen.getByText("ready:user-1:requester")).toBeInTheDocument();
  expect(findUserRole).toHaveBeenCalledExactlyOnceWith(USER.uid);
});

test("ignores a role lookup that finishes after the user signs out", async () => {
  const lookup = deferred<UserRoleInfo | null>();
  vi.mocked(findUserRole).mockReturnValue(lookup.promise);
  renderProvider();

  await signIn(USER);
  await signIn(null);
  await act(async () => lookup.resolve(roleInfo("requester")));

  expect(screen.getByText("ready:none:none")).toBeInTheDocument();
});

test("treats a failed role lookup as no role", async () => {
  const error = new Error("offline");
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(findUserRole).mockRejectedValue(error);
  Object.assign(auth, { currentUser: USER });
  renderProvider();

  await signIn(USER);

  expect(screen.getByText("ready:user-1:none")).toBeInTheDocument();
  expect(consoleError).toHaveBeenCalledWith(
    "[AuthProvider] Failed to load the user role:",
    error,
  );
});

test("does not report a role lookup that fails because the user signed out", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(findUserRole).mockRejectedValue(new Error("permission-denied"));
  Object.assign(auth, { currentUser: null });
  renderProvider();

  await signIn(USER);

  expect(screen.getByText("ready:user-1:none")).toBeInTheDocument();
  expect(consoleError).not.toHaveBeenCalled();
});

test("refreshRole looks the current user's role up again", async () => {
  vi.mocked(findUserRole)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(roleInfo("requester"));
  Object.assign(auth, { currentUser: USER });
  renderProvider();
  await signIn(USER);
  expect(screen.getByText("ready:user-1:none")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "refresh" }));

  expect(screen.getByText("ready:user-1:requester")).toBeInTheDocument();
  expect(findUserRole).toHaveBeenCalledTimes(2);
});

test("unsubscribes from Firebase when unmounted", () => {
  const { unmount } = renderProvider();

  unmount();

  expect(onAuthStateChanged).toHaveBeenCalledOnce();
  expect(unsubscribe).toHaveBeenCalledOnce();
});
