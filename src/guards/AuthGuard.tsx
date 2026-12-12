//Lib
import { Navigate, Outlet } from "react-router";
//Hooks
import { useAuth } from "../hooks/useAuth";
import { useRoleRecheck } from "../hooks/useRoleRecheck";
//Consts
import { ROUTES_STORE } from "../consts/routes.const";
//Components
import IdleLogout from "../components/auth/IdleLogout";
//UI
import LoadingSpinner from "../components/ui/LoadingSpinner";

// Layout route for every signed-in user with a role; nest RoleGuard to limit roles.
export default function AuthGuard() {
  const { status, role } = useAuth();
  const recheckingRole = useRoleRecheck();

  if (status === "loading" || recheckingRole) return <LoadingSpinner />;
  if (!role) return <Navigate to={ROUTES_STORE.LOGIN_ROUTE} replace />;

  return (
    <>
      <Outlet />
      <IdleLogout />
    </>
  );
}
