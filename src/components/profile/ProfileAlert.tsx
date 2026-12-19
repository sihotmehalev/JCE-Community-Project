import { useEffect } from "react";

import type { ProfileMessage } from "../../types/profile.types";

interface ProfileAlertProps {
  message: ProfileMessage | null;
  onDismiss: () => void;
}

export default function ProfileAlert({
  message,
  onDismiss,
}: ProfileAlertProps) {
  useEffect(() => {
    if (!message?.hideAfterMs) return;
    const timer = setTimeout(onDismiss, message.hideAfterMs);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  const isError = message.type === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`mb-6 p-4 rounded-xl font-medium shadow-lg border-l-4 ${
        isError
          ? "bg-red-50 text-red-800 border-red-500"
          : "bg-green-50 text-green-800 border-green-500"
      }`}
    >
      {message.text}
    </div>
  );
}
