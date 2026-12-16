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
import { auth } from "../config/firebaseConfig";
import { getFirebaseErrorMessage } from "../utils/firebaseErrors";

import {
  DASHBOARD_PATHS,
  findUserRole,
  isAwaitingApproval,
} from "../utils/userRole";

import type { LoginAlert, UseLoginResult } from "../types/login.types";
import type { UserRoleInfo } from "../types/userRole.types";

import {
  FlowFailure,
  LOGIN_ALERTS,
  LOGIN_FAILURES,
} from "../consts/login.const";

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
