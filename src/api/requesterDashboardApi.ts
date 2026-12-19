import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import type {
  DashboardVolunteer,
  SharedProfileConfig,
} from "../types/requesterDashboard.types";

export const fetchVolunteer = async (
  uid: string,
): Promise<DashboardVolunteer | null> => {
  if (!uid) return null;
  const snapshot = await getDoc(doc(db, "Users", "Info", "Volunteers", uid));
  return snapshot.exists() ? { id: uid, ...snapshot.data() } : null;
};

export const fetchVolunteerFormConfig =
  async (): Promise<SharedProfileConfig> => {
    const snapshot = await getDoc(
      doc(db, "admin_form_configs", "volunteer_config"),
    );
    if (!snapshot.exists()) return { customFields: [] };

    const fields: unknown = snapshot.data().customFields;
    return {
      customFields: Array.isArray(fields)
        ? fields.filter(
            (field): field is SharedProfileConfig["customFields"][number] =>
              typeof field === "object" &&
              field !== null &&
              "name" in field &&
              typeof field.name === "string" &&
              "label" in field &&
              typeof field.label === "string",
          )
        : [],
    };
  };
