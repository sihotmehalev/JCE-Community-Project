//Lib
import { Route } from "react-router";
//Pages
import HomePage from "./pages/HomePage";
//Utils
import { lazyPage } from "./utils/lazyPage";
//Guards
import AuthGuard from "./guards/AuthGuard";
import RoleGuard from "./guards/RoleGuard";
//Consts
import { ROUTES_STORE } from "./consts/routes.const";
//Types
import type { ReactNode } from "react";
import type { UserRole } from "./utils/userRole";

// Every page but the landing page loads on first visit, so visitors download only what they open.
const AboutPage = lazyPage(() => import("./pages/AboutPage"));
const EventsPage = lazyPage(() => import("./pages/EventsPage"));
const ProfilePage = lazyPage(() => import("./pages/ProfilePage"));
const RequesterRegistrationPage = lazyPage(() => import("./pages/RequesterRegistrationPage"));
const LoginPage = lazyPage(() => import("./pages/LoginPage"));
const AdminDashboardPage = lazyPage(() => import("./pages/AdminDashboardPage"));
const RequesterDashboard = lazyPage(() => import("./components/dashboards/RequesterDashboard"));
const VolunteerDashboard = lazyPage(() => import("./components/dashboards/VolunteerDashboard"));
const RegisterVolunteerPage = lazyPage(() => import("./pages/RegisterVolunteerPage"));

export interface RouteConfig {
  // Layout routes, such as guards, have no path and render children in an <Outlet />.
  path?: string;
  element: ReactNode;
  children?: RouteConfig[];
}

export const renderRoutes = (routes: RouteConfig[]) => {
  return routes.map((route, index) => (
    <Route
      key={route.path ?? `layout-${index}`}
      path={route.path}
      element={route.element}
    >
      {route.children && renderRoutes(route.children)}
    </Route>
  ));
};

const ADMIN_ROLES: readonly UserRole[] = ["admin-first", "admin-second"];

const PUBLIC_ROUTES: RouteConfig[] = [
  {
    path: ROUTES_STORE.HOME_ROUTE,
    element: <HomePage />,
  },
  {
    path: ROUTES_STORE.LOGIN_ROUTE,
    element: <LoginPage />,
  },
  {
    path: ROUTES_STORE.REGISTER_VOLUNTEER_ROUTE,
    element: <RegisterVolunteerPage />,
  },
  {
    path: ROUTES_STORE.REGISTER_REQUESTER_ROUTE,
    element: <RequesterRegistrationPage />,
  },
  {
    path: ROUTES_STORE.ABOUT_ROUTE,
    element: <AboutPage />,
  },
  {
    path: ROUTES_STORE.EVENTS_ROUTE,
    element: <EventsPage />,
  },
];

const DASHBOARD_ROUTES: RouteConfig[] = [
  {
    element: <RoleGuard allowedRoles={ADMIN_ROLES} />,
    children: [
      {
        path: ROUTES_STORE.ADMIN_DASHBOARD_ROUTE,
        element: <AdminDashboardPage />,
      },
    ],
  },
  {
    element: <RoleGuard allowedRoles={["requester"]} />,
    children: [
      {
        path: ROUTES_STORE.REQUESTER_DASHBOARD_ROUTE,
        element: <RequesterDashboard />,
      },
    ],
  },
  {
    element: <RoleGuard allowedRoles={["volunteer"]} />,
    children: [
      {
        path: ROUTES_STORE.VOLUNTEER_DASHBOARD_ROUTE,
        element: <VolunteerDashboard />,
      },
    ],
  },
];

// AuthGuard stays mounted while moving between these pages.
const PROTECTED_ROUTES: RouteConfig[] = [
  {
    element: <AuthGuard />,
    children: [
      {
        // Every role may open the profile.
        path: ROUTES_STORE.PROFILE_ROUTE,
        element: <ProfilePage />,
      },
      ...DASHBOARD_ROUTES,
    ],
  },
];

export const ROUTES: RouteConfig[] = [...PUBLIC_ROUTES, ...PROTECTED_ROUTES];
