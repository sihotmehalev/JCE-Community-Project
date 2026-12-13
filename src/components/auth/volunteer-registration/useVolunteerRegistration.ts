import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { useNavigate } from "react-router";
import { auth, db } from "../../../config/firebaseConfig";
import type {
  VolunteerFormConfig,
  VolunteerRegistrationAlert,
} from "./types";
import {
  buildVolunteerProfileData,
  getVolunteerRegistrationValidationMessage,
  parseVolunteerFormConfig,
  readVolunteerRegistrationForm,
} from "./volunteerRegistrationData";

interface UseVolunteerRegistrationResult {
  alert: VolunteerRegistrationAlert | null;
  adminConfig: VolunteerFormConfig;
  adminConfigLoading: boolean;
  loading: boolean;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  dismissAlert: () => void;
}

const EMPTY_CONFIG: VolunteerFormConfig = { customFields: [] };

export function useVolunteerRegistration(): UseVolunteerRegistrationResult {
  const navigate = useNavigate();
  const [alert, setAlert] = useState<VolunteerRegistrationAlert | null>(null);
  const [adminConfig, setAdminConfig] =
    useState<VolunteerFormConfig>(EMPTY_CONFIG);
  const [adminConfigLoading, setAdminConfigLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [
    registrationCompletedAndReadyToSignOut,
    setRegistrationCompletedAndReadyToSignOut,
  ] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchAdminConfig(): Promise<void> {
      try {
        const snapshot = await getDoc(
          doc(db, "admin_form_configs", "volunteer_config"),
        );
        if (active) {
          setAdminConfig(
            snapshot.exists()
              ? parseVolunteerFormConfig(snapshot.data())
              : EMPTY_CONFIG,
          );
        }
      } catch (error) {
        console.error("Error fetching volunteer admin config:", error);
        if (active) setAdminConfig(EMPTY_CONFIG);
      } finally {
        if (active) setAdminConfigLoading(false);
      }
    }

    void fetchAdminConfig();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!registrationCompletedAndReadyToSignOut) return;

    return () => {
      if (auth.currentUser) {
        void signOut(auth).catch((error: unknown) => {
          console.error(
            "[RegisterVolunteerPage] Error signing out post-registration:",
            error,
          );
        });
      }
    };
  }, [registrationCompletedAndReadyToSignOut]);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setLoading(true);
      setAlert(null);
      setRegistrationCompletedAndReadyToSignOut(false);

      const values = readVolunteerRegistrationForm(
        event.currentTarget,
        adminConfig,
      );
      const validation = getVolunteerRegistrationValidationMessage(
        values,
        adminConfigLoading,
      );
      if (validation) {
        setAlert(validation);
        setLoading(false);
        return;
      }

      try {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          values.email,
          values.password,
        );
        const batch = writeBatch(db);
        batch.set(
          doc(
            db,
            "Users",
            "Info",
            "Volunteers",
            userCredential.user.uid,
          ),
          {
            ...buildVolunteerProfileData(values, adminConfig),
            createdAt: serverTimestamp(),
            lastActivity: serverTimestamp(),
          },
        );
        batch.set(
          doc(db, "Users", "Info"),
          { Volunteers: increment(1) },
          { merge: true },
        );
        await batch.commit();

        setRegistrationCompletedAndReadyToSignOut(true);
        navigate("/", {
          state: {
            message: "נרשמת בהצלחה! בקשתך תיבדק על ידי מנהל המערכת.",
            type: "success",
          },
        });
      } catch (error) {
        console.error("Registration error:", error);
        setRegistrationCompletedAndReadyToSignOut(false);

        let message = `שגיאה ברישום: ${
          error instanceof Error ? error.message : String(error)
        }`;
        if (
          error instanceof FirebaseError &&
          error.code === "auth/email-already-in-use"
        ) {
          message = "כתובת אימייל זו כבר רשומה במערכת.";
        } else if (
          error instanceof FirebaseError &&
          error.code === "auth/weak-password"
        ) {
          message = "הסיסמה חלשה מדי. אנא בחר סיסמה באורך 6 תווים לפחות.";
        }
        setAlert({ message, type: "error" });
      } finally {
        setLoading(false);
      }
    },
    [adminConfig, adminConfigLoading, navigate],
  );

  const dismissAlert = useCallback(() => setAlert(null), []);

  return {
    alert,
    adminConfig,
    adminConfigLoading,
    loading,
    handleSubmit,
    dismissAlert,
  };
}
