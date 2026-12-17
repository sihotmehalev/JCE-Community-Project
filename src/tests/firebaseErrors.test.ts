// @vitest-environment node
import { FirebaseError } from "firebase/app";
import { expect, test } from "vitest";
import { getFirebaseErrorMessage } from "../utils/firebaseErrors";

const FALLBACK = "fallback message";

test.each([
  ["auth/wrong-password", "האימייל או הסיסמה שגויים."],
  ["auth/email-already-in-use", "כתובת אימייל זו כבר רשומה במערכת."],
  ["auth/weak-password", "הסיסמה חלשה מדי. אנא בחר סיסמה באורך 6 תווים לפחות."],
  ["auth/popup-closed-by-user", "חלון ההתחברות נסגר לפני סיום הכניסה."],
  // Firestore errors are FirebaseErrors whose codes have no "auth/" prefix.
  ["permission-denied", "אין הרשאה לגשת לנתוני המשתמש."],
])("translates the %s Firebase error", (code, message) => {
  expect(
    getFirebaseErrorMessage(new FirebaseError(code, "raw"), FALLBACK),
  ).toBe(message);
});

test("falls back for a Firebase error code without a translation", () => {
  const error = new FirebaseError("auth/internal-error", "raw");

  expect(getFirebaseErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});

test.each([
  ["a plain Error", new Error("auth/wrong-password")],
  ["an error-like object", { code: "auth/wrong-password" }],
  ["undefined", undefined],
])("falls back for %s", (_label, error) => {
  expect(getFirebaseErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});
