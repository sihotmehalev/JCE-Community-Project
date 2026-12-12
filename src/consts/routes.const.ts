const HOME_ROUTE = "/";
const ABOUT_ROUTE = "/about";
const EVENTS_ROUTE = "/events";

const PUBLIC_ROUTES = {
  HOME_ROUTE,
  ABOUT_ROUTE,
  EVENTS_ROUTE,
};

const LOGIN_ROUTE = "/login";
const REGISTER_VOLUNTEER_ROUTE = "/register-volunteer";
const REGISTER_REQUESTER_ROUTE = "/register-requester";

const AUTH_ROUTES = {
  LOGIN_ROUTE,
  REGISTER_VOLUNTEER_ROUTE,
  REGISTER_REQUESTER_ROUTE,
};

const ADMIN_DASHBOARD_ROUTE = "/admin-dashboard";
const REQUESTER_DASHBOARD_ROUTE = "/requester-dashboard";
const VOLUNTEER_DASHBOARD_ROUTE = "/volunteer-dashboard";

const DASHBOARD_ROUTES = {
  ADMIN_DASHBOARD_ROUTE,
  REQUESTER_DASHBOARD_ROUTE,
  VOLUNTEER_DASHBOARD_ROUTE,
};

const PROFILE_ROUTE = "/profile";

const PROFILE_ROUTES = {
  PROFILE_ROUTE,
};

export const ROUTES_STORE = {
  ...PUBLIC_ROUTES,
  ...AUTH_ROUTES,
  ...DASHBOARD_ROUTES,
  ...PROFILE_ROUTES,
};
