import { act, renderHook } from "@testing-library/react";
import { FirebaseError } from "firebase/app";
import {
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  type User,
  type UserCredential,
} from "firebase/auth";
import { updateDoc, type DocumentReference } from "firebase/firestore";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
  type MockInstance,
} from "vitest";
import { auth } from "../config/firebaseConfig";
import { LOGIN_ALERTS } from "../consts/login.const";
import { useLogin } from "../hooks/useLogin";
import { UserRoleInfo } from "../types/userRole.types";
import { findUserRole } from "../utils/userRole";


const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router", () => ({ useNavigate: () => navigate }));
vi.mock("../../../config/firebaseConfig", () => ({ auth: { name: "auth" } }));
vi.mock("firebase/auth", () => ({
  deleteUser: vi.fn(),
  GoogleAuthProvider: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  serverTimestamp: () => "SERVER_TIMESTAMP",
  updateDoc: vi.fn(),
}));
vi.mock(import("../utils/userRole"), async (importOriginal) => ({
  ...(await importOriginal()),
  findUserRole: vi.fn(),
}));

const EMAIL = "user@example.com";
const PASSWORD = "secret";
const USER = { uid: "user-1" } as User;
const PROFILE_REF = { path: "profile" } as unknown as DocumentReference;

function profile(
  role: UserRoleInfo["role"],
  data: UserRoleInfo["data"] = {},
): UserRoleInfo {
  return { role, ref: PROFILE_REF, data };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  const credential = { user: USER } as UserCredential;
  vi.mocked(signInWithEmailAndPassword).mockResolvedValue(credential);
  vi.mocked(signInWithPopup).mockResolvedValue(credential);
  vi.mocked(deleteUser).mockResolvedValue();
  vi.mocked(sendPasswordResetEmail).mockResolvedValue();
  vi.mocked(updateDoc).mockResolvedValue();
  vi.mocked(findUserRole).mockResolvedValue(profile("requester"));
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

describe("loginWithEmail", () => {
  test.each([
    { role: "admin-first", data: {}, path: "/admin-dashboard" },
    { role: "admin-second", data: {}, path: "/admin-dashboard" },
    {
      role: "volunteer",
      data: { approved: "true" },
      path: "/volunteer-dashboard",
    },
    { role: "requester", data: {}, path: "/requester-dashboard" },
  ] as const)(
    "sends $role to $path and records the activity",
    async ({ role, data, path }) => {
      vi.mocked(findUserRole).mockResolvedValue(profile(role, data));
      const { result } = renderHook(() => useLogin());

      await act(() => result.current.loginWithEmail(EMAIL, PASSWORD));

      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
        auth,
        EMAIL,
        PASSWORD,
      );
      expect(findUserRole).toHaveBeenCalledWith(USER.uid);
      expect(updateDoc).toHaveBeenCalledWith(PROFILE_REF, {
        lastActivity: "SERVER_TIMESTAMP",
      });
      expect(navigate).toHaveBeenCalledWith(path);
      expect(result.current.alert).toBeNull();
    },
  );

  test("records the activity but keeps a volunteer awaiting approval on the page", async () => {
    vi.mocked(findUserRole).mockResolvedValue(
      profile("volunteer", { approved: "false" }),
    );
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithEmail(EMAIL, PASSWORD));

    expect(updateDoc).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.alert).toEqual(LOGIN_ALERTS.pendingApproval);
  });

  test("explains a missing profile without deleting the account", async () => {
    vi.mocked(findUserRole).mockResolvedValue(null);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithEmail(EMAIL, PASSWORD));

    expect(result.current.alert).toEqual(LOGIN_ALERTS.noProfile);
    expect(updateDoc).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  test("shows a translated Firebase error and logs the original", async () => {
    const error = new FirebaseError("auth/wrong-password", "raw");
    vi.mocked(signInWithEmailAndPassword).mockRejectedValue(error);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithEmail(EMAIL, "wrong"));

    expect(result.current.alert).toEqual({
      message: "האימייל או הסיסמה שגויים.",
      type: "error",
    });
    expect(consoleError).toHaveBeenCalledWith("Login error:", error);
    expect(result.current.loading).toBe(false);
  });

  test("falls back to a generic message for unexpected errors", async () => {
    vi.mocked(updateDoc).mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithEmail(EMAIL, PASSWORD));

    expect(result.current.alert).toEqual({
      message: "אירעה שגיאה בהתחברות. נסה שוב.",
      type: "error",
    });
    expect(navigate).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  test("is loading only while the login is in progress", async () => {
    const signIn = deferred<UserCredential>();
    vi.mocked(signInWithEmailAndPassword).mockReturnValue(signIn.promise);
    const { result } = renderHook(() => useLogin());
    expect(result.current.loading).toBe(false);

    let login!: Promise<void>;
    act(() => {
      login = result.current.loginWithEmail(EMAIL, PASSWORD);
    });
    expect(result.current.loading).toBe(true);

    await act(async () => {
      signIn.resolve({ user: USER } as UserCredential);
      await login;
    });
    expect(result.current.loading).toBe(false);
  });
});

describe("loginWithGoogle", () => {
  test("sends a registered Google user to their dashboard", async () => {
    vi.mocked(findUserRole).mockResolvedValue(profile("requester"));
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithGoogle());

    expect(signInWithPopup).toHaveBeenCalledWith(auth, expect.anything());
    expect(navigate).toHaveBeenCalledWith("/requester-dashboard");
    expect(deleteUser).not.toHaveBeenCalled();
  });

  test("deletes the auth account Google created for an unregistered user", async () => {
    vi.mocked(findUserRole).mockResolvedValue(null);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithGoogle());

    expect(deleteUser).toHaveBeenCalledWith(USER);
    expect(result.current.alert).toEqual(LOGIN_ALERTS.noProfile);
    expect(navigate).not.toHaveBeenCalled();
  });

  test("still explains the missing profile when the cleanup fails", async () => {
    const error = new Error("delete failed");
    vi.mocked(findUserRole).mockResolvedValue(null);
    vi.mocked(deleteUser).mockRejectedValue(error);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithGoogle());

    expect(result.current.alert).toEqual(LOGIN_ALERTS.noProfile);
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to delete unregistered auth user:",
      error,
    );
  });

  test("shows a translated popup error", async () => {
    const error = new FirebaseError("auth/popup-closed-by-user", "raw");
    vi.mocked(signInWithPopup).mockRejectedValue(error);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.loginWithGoogle());

    expect(result.current.alert).toEqual({
      message: "חלון ההתחברות נסגר לפני סיום הכניסה.",
      type: "error",
    });
    expect(consoleError).toHaveBeenCalledWith("Google Sign-In Error:", error);
    expect(result.current.loading).toBe(false);
  });
});

describe("resetPassword", () => {
  test("asks for an email before sending anything", async () => {
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.resetPassword(""));

    expect(result.current.alert).toEqual(LOGIN_ALERTS.resetNeedsEmail);
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  test("sends the reset email to the given address", async () => {
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.resetPassword(EMAIL));

    expect(sendPasswordResetEmail).toHaveBeenCalledWith(auth, EMAIL);
    expect(result.current.alert).toEqual(LOGIN_ALERTS.resetSent);
  });

  test("shows a translated error when sending fails", async () => {
    const error = new FirebaseError("auth/user-not-found", "raw");
    vi.mocked(sendPasswordResetEmail).mockRejectedValue(error);
    const { result } = renderHook(() => useLogin());

    await act(() => result.current.resetPassword(EMAIL));

    expect(result.current.alert).toEqual({
      message: "לא נמצא משתמש עם כתובת אימייל זו.",
      type: "error",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Error sending password reset email:",
      error,
    );
    expect(result.current.loading).toBe(false);
  });
});

test("dismissAlert clears the alert", async () => {
  const { result } = renderHook(() => useLogin());
  await act(() => result.current.resetPassword(""));

  act(() => result.current.dismissAlert());

  expect(result.current.alert).toBeNull();
});

test("keeps its callbacks stable across renders so memoized children skip re-rendering", async () => {
  const { result } = renderHook(() => useLogin());
  const first = result.current;

  await act(() => result.current.resetPassword(""));

  expect(result.current.alert).not.toBeNull();
  expect(result.current.loginWithEmail).toBe(first.loginWithEmail);
  expect(result.current.loginWithGoogle).toBe(first.loginWithGoogle);
  expect(result.current.resetPassword).toBe(first.resetPassword);
  expect(result.current.dismissAlert).toBe(first.dismissAlert);
});
