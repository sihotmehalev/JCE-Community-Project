import CustomAlert from "./CustomAlert";

import { useNavigationAlert } from "../../hooks/useNavigationAlert";

// Owns the router subscription, so only this component re-renders when the alert is dismissed.
export default function NavigationAlert() {
  const { alert, dismiss } = useNavigationAlert();
  if (!alert) return null;

  return (
    <CustomAlert
      message={alert.message}
      type={alert.type}
      onClose={dismiss}
      position="top"
    />
  );
}
