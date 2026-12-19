export type NavigationAlertType = "success" | "error" | "info";

export interface NavigationAlert {
  message: string;
  type: NavigationAlertType;
}
