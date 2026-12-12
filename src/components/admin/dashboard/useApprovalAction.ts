import { useCallback, useRef, useState } from "react";

export interface ApprovalActionFeedback {
  successMessage: string;
  errorMessage: string;
  errorLogMessage: string;
  successType?: "success" | "info";
}

interface ApprovalAlert {
  message: string;
  type: "success" | "info" | "error";
}

export function useApprovalAction() {
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<ApprovalAlert | null>(null);
  const actionInProgress = useRef(false);

  const runAction = useCallback(async (
    action: () => Promise<void>,
    feedback: ApprovalActionFeedback,
  ) => {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setSaving(true);
    try {
      await action();
      setAlert({ message: feedback.successMessage, type: feedback.successType ?? "success" });
    } catch (error) {
      console.error(feedback.errorLogMessage, error);
      setAlert({ message: feedback.errorMessage, type: "error" });
    } finally {
      actionInProgress.current = false;
      setSaving(false);
    }
  }, []);

  const clearAlert = useCallback(() => setAlert(null), []);

  return { saving, alert, runAction, clearAlert };
}
