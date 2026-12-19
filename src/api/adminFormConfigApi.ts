import { doc, setDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

import type { AdminFormConfig, PersonRole } from "../types/admin.types";

export const saveAdminFormConfig = async (
  role: PersonRole,
  config: AdminFormConfig,
): Promise<void> => {
  await setDoc(doc(db, "admin_form_configs", `${role}_config`), config);
};
