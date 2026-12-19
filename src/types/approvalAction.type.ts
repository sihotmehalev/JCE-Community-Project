export interface ApprovalActionFeedback {
  successMessage: string;
  errorMessage: string;
  errorLogMessage: string;
  successType?: "success" | "info";
}