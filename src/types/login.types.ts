export type LoginAlertType = "info" | "error" | "success";

export interface LoginAlert {
  message: string;
  type: LoginAlertType;
}

export interface UseLoginResult {
  loading: boolean;
  alert: LoginAlert | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  dismissAlert: () => void;
}
export interface FlowFailure {
  logMessage: string;
  fallbackMessage: string;
}
