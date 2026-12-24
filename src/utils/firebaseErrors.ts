import { FirebaseError } from "firebase/app";

const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "האימייל או הסיסמה שגויים.",
  "auth/wrong-password": "האימייל או הסיסמה שגויים.",
  "auth/user-not-found": "לא נמצא משתמש עם כתובת אימייל זו.",
  "auth/invalid-email": "כתובת האימייל אינה תקינה.",
  "auth/email-already-in-use": "כתובת אימייל זו כבר רשומה במערכת.",
  "auth/weak-password": "הסיסמה חלשה מדי. אנא בחר סיסמה באורך 6 תווים לפחות.",
  "auth/user-disabled": "החשבון הושבת. יש לפנות למנהל המערכת.",
  "auth/too-many-requests": "בוצעו יותר מדי ניסיונות. נסה שוב מאוחר יותר.",
  "auth/network-request-failed":
    "בעיית תקשורת. בדוק את החיבור לאינטרנט ונסה שוב.",
  "auth/popup-closed-by-user": "חלון ההתחברות נסגר לפני סיום הכניסה.",
  "auth/cancelled-popup-request": "חלון ההתחברות נסגר לפני סיום הכניסה.",
  "auth/popup-blocked":
    "הדפדפן חסם את חלון ההתחברות. יש לאפשר חלונות קופצים ולנסות שוב.",
  "auth/account-exists-with-different-credential":
    "כבר קיים חשבון עם אימייל זה בשיטת התחברות אחרת.",
  "permission-denied": "אין הרשאה לגשת לנתוני המשתמש.",
  unavailable: "השירות אינו זמין כרגע. נסה שוב מאוחר יותר.",
};

/**
 * Reports a failed snapshot listener. Rules revoke a live listener's access when
 * its match or profile is removed, moments before the screen drops it, so a
 * permission denial is expected there and only warned about. Returns whether
 * the failure was such a revoked access.
 */
export function reportListenerError(label: string, error: unknown): boolean {
  if (error instanceof FirebaseError && error.code === "permission-denied") {
    console.warn(`${label} Access was revoked.`);
    return true;
  }
  console.error(label, error);
  return false;
}

export function getFirebaseErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof FirebaseError) {
    return FIREBASE_ERROR_MESSAGES[error.code] ?? fallback;
  }
  return fallback;
}
