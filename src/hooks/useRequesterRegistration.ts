import { useCallback, useEffect, useState } from "react";

import { useNavigate } from "react-router";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import { auth, db } from "../config/firebaseConfig";

import { getFirebaseErrorMessage } from "../utils/firebaseErrors";

import {
  buildRequesterProfileData,
  getRegistrationValidationMessage,
  parseRequesterFormConfig,
  readRequesterRegistrationForm,
} from "../utils/requesterFormData";

import type { RequesterAlert, RequesterFormConfig } from "../components/auth/requester-registration/types";
import type { SubmitEvent } from "react";

interface UseRequesterRegistrationResultprops {
  alert: RequesterAlert | null;
  adminConfig: RequesterFormConfig;
  adminConfigLoading: boolean;
  loading: boolean;
  handleSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  dismissAlert: () => void;
}

const EMPTY_CONFIG: RequesterFormConfig = {
  hideNoteField: false,
  customFields: [],
};

export function useRequesterRegistration(): UseRequesterRegistrationResultprops {
  const navigate = useNavigate();
  const [alert, setAlert] = useState<RequesterAlert | null>(null);
  const [adminConfig, setAdminConfig] =
    useState<RequesterFormConfig>(EMPTY_CONFIG);
  const [adminConfigLoading, setAdminConfigLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchAdminConfig(): Promise<void> {
      try {
        const snapshot = await getDoc(
          doc(db, "admin_form_configs", "requester_config"),
        );
        if (active && snapshot.exists()) {
          setAdminConfig(parseRequesterFormConfig(snapshot.data()));
        }
      } catch (error) {
        console.error(
          "[RegisterRequesterPage] Error fetching requester admin config:",
          error,
        );
      } finally {
        if (active) setAdminConfigLoading(false);
      }
    }

    void fetchAdminConfig();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = useCallback(
    async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      const values = readRequesterRegistrationForm(
        event.currentTarget,
        adminConfig,
      );
      
      setLoading(true);
      setAlert(null);

      const validation = getRegistrationValidationMessage(
        values,
        adminConfigLoading,
      );
      if (validation) {
        setAlert(validation);
        setLoading(false);
        return;
      }

      let createdUser:
        | Awaited<ReturnType<typeof createUserWithEmailAndPassword>>["user"]
        | null = null;
      let profileCommitted = false;

      try {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          values.email,
          values.password,
        );
        createdUser = userCredential.user;

        const batch = writeBatch(db);
        const profileRef = doc(
          db,
          "Users",
          "Info",
          "Requesters",
          userCredential.user.uid,
        );
        batch.set(profileRef, {
          ...buildRequesterProfileData(values, adminConfig),
          createdAt: serverTimestamp(),
          lastActivity: serverTimestamp(),
        });

        const requestRef = doc(collection(db, "Requests"));
        batch.set(requestRef, {
          requesterId: userCredential.user.uid,
          volunteerId: null,
          matchId: null,
          reason: values.reason,
          needs: values.needs,
          status: "waiting_for_first_approval",
          createdAt: serverTimestamp(),
        });

        batch.set(
          doc(db, "Users", "Info"),
          { Requesters: increment(1) },
          { merge: true },
        );
        await batch.commit();
        profileCommitted = true;

        let successMessage = "נרשמת בהצלחה!";
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error(
            "[RegisterRequesterPage] Registration succeeded but sign-out failed:",
            signOutError,
          );
          successMessage =
            "נרשמת בהצלחה, אך לא הצלחנו לנתק אותך אוטומטית. אפשר להמשיך לאזור האישי.";
        }
        setAlert({
          message: successMessage,
          type: "success",
          onClose: () => navigate("/requester-dashboard"),
        });
      } catch (error) {
        console.error("Registration error:", error);
        if (createdUser && !profileCommitted) {
          await deleteUser(createdUser).catch((cleanupError: unknown) => {
            console.error(
              "[RegisterRequesterPage] Failed to remove auth account after registration failure:",
              cleanupError,
            );
          });
        }
        setAlert({
          message: getFirebaseErrorMessage(error, "שגיאה ברישום. נסה שוב."),
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [adminConfig, adminConfigLoading, navigate],
  );

  const dismissAlert = useCallback(() => {
    const onClose = alert?.onClose;
    setAlert(null);
    onClose?.();
  }, [alert]);

  return {
    alert,
    adminConfig,
    adminConfigLoading,
    loading,
    handleSubmit,
    dismissAlert,
  };
}
