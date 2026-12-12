import { useCallback, useEffect, useMemo, useState, type SubmitEvent } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { useAuth } from "../../hooks/useAuth";
import { getProfileRef, type UserRole } from "../../utils/userRole";
import { parseRequesterFormConfig } from "../auth/requester-registration/requesterFormData";
import { getProfileSections } from "./profileFields";
import {
  getProfileChanges,
  hasInvalidPhone,
  INVALID_PHONE_MESSAGE,
  SAVED_MESSAGE,
} from "./profileForm";

import type { AdminFieldDefinition } from "../auth/requester-registration/types";
import type { ProfileData, ProfileMessage, ProfileSectionView } from "./types";

type ProfileState =
  | { status: "loading" }
  | { status: "error" }
  | {
      status: "ready";
      profile: ProfileData;
      customFields: AdminFieldDefinition[];
    };

interface UseProfileResult {
  status: ProfileState["status"];
  role: UserRole | null;
  profile: ProfileData;
  sections: ProfileSectionView[];
  isEditing: boolean;
  saving: boolean;
  message: ProfileMessage | null;
  startEditing: () => void;
  cancelEditing: () => void;
  dismissMessage: () => void;
  handleSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
}

const EMPTY_PROFILE: ProfileData = {};

async function loadCustomFields(role: UserRole): Promise<AdminFieldDefinition[]> {
  if (role !== "requester" && role !== "volunteer") return [];
  try {
    const snapshot = await getDoc(doc(db, "admin_form_configs", `${role}_config`));
    return snapshot.exists()
      ? parseRequesterFormConfig(snapshot.data()).customFields
      : [];
  } catch (error) {
    console.error(`Error fetching admin config for ${role}:`, error);
    return [];
  }
}

export function useProfile(): UseProfileResult {
  const { user, role } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<ProfileMessage | null>(null);

  useEffect(() => {
    if (!uid || !role) return;
    let active = true;

    async function loadProfile(signedInUid: string, userRole: UserRole) {
      try {
        const [snapshot, customFields] = await Promise.all([
          getDoc(getProfileRef(userRole, signedInUid)),
          loadCustomFields(userRole),
        ]);
        if (!active) return;
        if (!snapshot.exists()) {
          console.error("[ProfilePage] Profile document not found.");
          setState({ status: "error" });
          return;
        }
        setState({ status: "ready", profile: snapshot.data(), customFields });
      } catch (error) {
        console.error("[ProfilePage] Failed to load the profile:", error);
        if (active) setState({ status: "error" });
      }
    }

    void loadProfile(uid, role);
    return () => {
      active = false;
    };
  }, [uid, role]);

  const profile = state.status === "ready" ? state.profile : EMPTY_PROFILE;
  const customFields = state.status === "ready" ? state.customFields : null;

  const sections = useMemo(
    () =>
      role && customFields ? getProfileSections(role, profile, customFields) : [],
    [role, profile, customFields],
  );

  const startEditing = useCallback(() => {
    setIsEditing(true);
    setMessage(null);
  }, []);

  const cancelEditing = useCallback(() => {
    setIsEditing(false);
    setMessage(null);
  }, []);

  const dismissMessage = useCallback(() => setMessage(null), []);

  const handleSubmit = useCallback(
    async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (!uid || !role || state.status !== "ready") return;

      const form = new FormData(event.currentTarget);
      if (hasInvalidPhone(form)) {
        setMessage(INVALID_PHONE_MESSAGE);
        return;
      }

      const changes = getProfileChanges(
        sections.flatMap((view) => view.fields),
        state.profile,
        form,
      );
      if (Object.keys(changes).length === 0) {
        setIsEditing(false);
        setMessage(null);
        return;
      }

      setSaving(true);
      setMessage(null);
      try {
        await updateDoc(getProfileRef(role, uid), changes);
        setState((current) =>
          current.status === "ready"
            ? { ...current, profile: { ...current.profile, ...changes } }
            : current,
        );
        setIsEditing(false);
        setMessage(SAVED_MESSAGE);
      } catch (error) {
        console.error("Error updating profile:", error);
        const reason = error instanceof Error ? error.message : String(error);
        setMessage({ text: `שגיאה בעדכון הפרטים: ${reason}`, type: "error" });
      } finally {
        setSaving(false);
      }
    },
    [uid, role, state, sections],
  );

  return {
    status: uid && role ? state.status : "error",
    role,
    profile,
    sections,
    isEditing,
    saving,
    message,
    startEditing,
    cancelEditing,
    dismissMessage,
    handleSubmit,
  };
}
