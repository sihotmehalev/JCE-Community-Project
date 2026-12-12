//Lib
import { Navigate, Outlet } from "react-router";
//Hooks
import { useAuth } from "../hooks/useAuth";
//Consts
import { ROUTES_STORE } from "../consts/routes.const";
//Types
import type { UserRole } from "../utils/userRole";

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
}

// Must be nested inside AuthGuard, which waits for the role to load.
export default function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { role } = useAuth();

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={ROUTES_STORE.LOGIN_ROUTE} replace />;
  }
  return <Outlet />;
}
