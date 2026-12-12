import { useLocation, useNavigate } from "react-router";

export type NavigationAlertType = "success" | "error" | "info";

export interface NavigationAlert {
  message: string;
  type: NavigationAlertType;
}

const ALERT_TYPES: readonly string[] = ["success", "error", "info"];

// A page passes a one-off message with navigate(path, { state: { message, type } }).
export function readNavigationAlert(state: unknown): NavigationAlert | null {
  if (typeof state !== "object" || state === null) return null;
  const { message, type } = state as Record<string, unknown>;
  if (typeof message !== "string" || !message) return null;
  if (typeof type !== "string" || !type) return null;
  return {
    message,
    type: ALERT_TYPES.includes(type) ? (type as NavigationAlertType) : "info",
  };
}

export function useNavigationAlert() {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();

  // Replacing the history entry without state keeps the message from coming back on refresh or Back.
  const dismiss = () => {
    navigate({ pathname, search, hash }, { replace: true, state: null });
  };

  return { alert: readNavigationAlert(state), dismiss };
}
