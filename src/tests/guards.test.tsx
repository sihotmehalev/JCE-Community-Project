import { act, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import {
  createMemoryRouter,
  createRoutesFromElements,
  RouterProvider,
} from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AuthContext } from "../context/auth/AuthContext";
import type { AuthContextValue } from "../types/authState.types";
import { renderRoutes, type RouteConfig } from "../routes";
import AuthGuard from "../guards/AuthGuard";
import RoleGuard from "../guards/RoleGuard";

const idleLogout = vi.hoisted(() => ({ mounts: 0 }));

vi.mock("../config/firebaseConfig", () => ({
  auth: { currentUser: null },
  db: {},
  storage: {},
}));
vi.mock("../components/auth/IdleLogout", async () => {
  const { useEffect } = await import("react");
  return {
    default: function IdleLogoutMock() {
      useEffect(() => {
        idleLogout.mounts++;
      }, []);
      return <p>idle logout active</p>;
    },
  };
});

const TEST_ROUTES: RouteConfig[] = [
  { path: "/", element: <h1>home</h1> },
  { path: "/login", element: <h1>login</h1> },
  {
    element: <AuthGuard />,
    children: [
      { path: "/profile", element: <h1>profile</h1> },
      {
        element: <RoleGuard allowedRoles={["requester"]} />,
        children: [
          {
            path: "/requester-dashboard",
            element: <h1>requester dashboard</h1>,
          },
        ],
      },
    ],
  },
];

const USER = { uid: "user-1" } as User;

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: "ready",
    user: null,
    role: null,
    refreshRole: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function renderAt(path: string, value: AuthContextValue) {
  const router = createMemoryRouter(
    createRoutesFromElements(renderRoutes(TEST_ROUTES)),
    { initialEntries: ["/", path], initialIndex: 1 },
  );
  const app = (auth: AuthContextValue) => (
    <AuthContext value={auth}>
      <RouterProvider router={router} />
    </AuthContext>
  );
  const view = render(app(value));
  return { router, rerender: (next: AuthContextValue) => view.rerender(app(next)) };
}

function signedIn(role: AuthContextValue["role"]) {
  return authValue({ user: USER, role });
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  idleLogout.mounts = 0;
});

describe("AuthGuard", () => {
  test("waits while the role loads", () => {
    const { router } = renderAt("/profile", authValue({ status: "loading" }));

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/profile");
  });

  test.each(["/profile", "/requester-dashboard"])(
    "replaces %s with login for signed-out visitors",
    (path) => {
      const { router } = renderAt(path, authValue());

      expect(screen.getByRole("heading", { name: "login" })).toBeInTheDocument();
      expect(router.state.historyAction).toBe("REPLACE");
    },
  );

  test("lets any role in and starts idle logout", () => {
    renderAt("/profile", signedIn("volunteer"));

    expect(screen.getByRole("heading", { name: "profile" })).toBeInTheDocument();
    expect(screen.getByText("idle logout active")).toBeInTheDocument();
  });

  test("stays mounted while moving between protected pages", async () => {
    const { router } = renderAt("/profile", signedIn("requester"));

    await act(() => router.navigate("/requester-dashboard"));

    expect(
      screen.getByRole("heading", { name: "requester dashboard" }),
    ).toBeInTheDocument();
    expect(idleLogout.mounts).toBe(1);
  });

  test("rechecks a missing role once before letting the user in", async () => {
    const refresh = deferred();
    const missingRole = authValue({
      user: USER,
      refreshRole: vi.fn(() => refresh.promise),
    });
    const { rerender } = renderAt("/requester-dashboard", missingRole);
    expect(missingRole.refreshRole).toHaveBeenCalledOnce();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    rerender({ ...missingRole, status: "loading" });
    rerender({ ...missingRole, role: "requester" });
    await act(async () => refresh.resolve());

    expect(
      screen.getByRole("heading", { name: "requester dashboard" }),
    ).toBeInTheDocument();
  });

  test("sends the user to login once the recheck finds no role", async () => {
    const refresh = deferred();
    const missingRole = authValue({
      user: USER,
      refreshRole: vi.fn(() => refresh.promise),
    });
    const { rerender } = renderAt("/profile", missingRole);

    rerender({ ...missingRole, status: "loading" });
    rerender({ ...missingRole });
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    await act(async () => refresh.resolve());

    expect(screen.getByRole("heading", { name: "login" })).toBeInTheDocument();
    expect(missingRole.refreshRole).toHaveBeenCalledOnce();
  });
});

describe("RoleGuard", () => {
  test("lets an allowed role in", () => {
    renderAt("/requester-dashboard", signedIn("requester"));

    expect(
      screen.getByRole("heading", { name: "requester dashboard" }),
    ).toBeInTheDocument();
  });

  test("replaces the page with login for other roles", () => {
    const { router } = renderAt("/requester-dashboard", signedIn("volunteer"));

    expect(screen.getByRole("heading", { name: "login" })).toBeInTheDocument();
    expect(router.state.historyAction).toBe("REPLACE");
  });
});
