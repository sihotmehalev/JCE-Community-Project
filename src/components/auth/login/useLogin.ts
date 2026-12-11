import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import {
  deleteUser,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { serverTimestamp, updateDoc } from "firebase/firestore";
import { auth } from "../../../config/firebaseConfig";
import { getFirebaseErrorMessage } from "../../../utils/firebaseErrors";
import {
  DASHBOARD_PATHS,
  findUserRole,
  isAwaitingApproval,
  type UserRoleInfo,
} from "../../../utils/userRole";

export type LoginAlertType = "info" | "error" | "success";

export interface LoginAlert {
  message: string;
  type: LoginAlertType;
}

interface FlowFailure {
  logMessage: string;
  fallbackMessage: string;
}

export interface UseLoginResult {
  loading: boolean;
  alert: LoginAlert | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  dismissAlert: () => void;
}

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

export function useLogin(): UseLoginResult {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<LoginAlert | null>(null);

  // Every flow shares the loading flag and turns failures into a friendly alert.
  const runFlow = useCallback(
    async (flow: () => Promise<void>, failure: FlowFailure): Promise<void> => {
      setLoading(true);
      try {
        await flow();
      } catch (error) {
        console.error(failure.logMessage, error);
        setAlert({
          message: getFirebaseErrorMessage(error, failure.fallbackMessage),
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const enterDashboard = useCallback(
    async (userInfo: UserRoleInfo | null): Promise<void> => {
      if (!userInfo) {
        setAlert(LOGIN_ALERTS.noProfile);
        return;
      }

      await updateDoc(userInfo.ref, { lastActivity: serverTimestamp() });

      if (isAwaitingApproval(userInfo)) {
        setAlert(LOGIN_ALERTS.pendingApproval);
        return;
      }
      navigate(DASHBOARD_PATHS[userInfo.role]);
    },
    [navigate],
  );

  const loginWithEmail = useCallback(
    (email: string, password: string) =>
      runFlow(async () => {
        const { user } = await signInWithEmailAndPassword(
          auth,
          email,
          password,
        );
        await enterDashboard(await findUserRole(user.uid));
      }, LOGIN_FAILURES.email),
    [runFlow, enterDashboard],
  );

  const loginWithGoogle = useCallback(
    () =>
      runFlow(async () => {
        const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
        const userInfo = await findUserRole(user.uid);

        if (!userInfo) {
          // Google sign-in creates an auth account for unknown users, so remove it.
          await deleteUser(user).catch((error: unknown) => {
            console.error("Failed to delete unregistered auth user:", error);
          });
        }
        await enterDashboard(userInfo);
      }, LOGIN_FAILURES.google),
    [runFlow, enterDashboard],
  );

  const resetPassword = useCallback(
    async (email: string): Promise<void> => {
      if (!email) {
        setAlert(LOGIN_ALERTS.resetNeedsEmail);
        return;
      }
      await runFlow(async () => {
        await sendPasswordResetEmail(auth, email);
        setAlert(LOGIN_ALERTS.resetSent);
      }, LOGIN_FAILURES.resetPassword);
    },
    [runFlow],
  );

  const dismissAlert = useCallback(() => setAlert(null), []);

  return {
    loading,
    alert,
    loginWithEmail,
    loginWithGoogle,
    resetPassword,
    dismissAlert,
  };
}
