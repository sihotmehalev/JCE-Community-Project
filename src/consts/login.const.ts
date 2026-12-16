import type { LoginAlert } from "../types/login.types";

export const LOGIN_ALERTS = {
  noProfile: { message: "לא נמצאו נתוני משתמש במערכת.", type: "error" },
  pendingApproval: {
    message: "הבקשה שלך עדיין ממתינה לאישור מנהל.",
    type: "info",
  },
  resetNeedsEmail: {
    message: "אנא הזן את כתובת האימייל שלך בשדה האימייל כדי לאפס סיסמה.",
    type: "error",
  },
  resetSent: {
    message:
      "נשלח אליך אימייל לאיפוס סיסמה. יש לבדוק את תיבת הדואר הנכנס (וגם את תיבת הספאם).",
    type: "success",
  },
} as const satisfies Record<string, LoginAlert>;

export const LOGIN_FAILURES = {
  email: {
    logMessage: "Login error:",
    fallbackMessage: "אירעה שגיאה בהתחברות. נסה שוב.",
  },
  google: {
    logMessage: "Google Sign-In Error:",
    fallbackMessage: "אירעה שגיאה בכניסה עם גוגל. נסה שוב.",
  },
  resetPassword: {
    logMessage: "Error sending password reset email:",
    fallbackMessage: "אירעה שגיאה בתהליך איפוס הסיסמה. נסה שוב.",
  },
} as const satisfies Record<string, FlowFailure>;

export interface FlowFailure {
  logMessage: string;
  fallbackMessage: string;
}
