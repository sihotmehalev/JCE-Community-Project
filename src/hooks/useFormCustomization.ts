import { useState } from "react";

import { saveAdminFormConfig } from "../api/adminFormConfigApi";

import type {
  AdminCustomField,
  AdminFormConfig,
  PersonRole,
} from "../types/admin.types";
import type { FormCustomizationAlert } from "../types/FormCustomizationAlert.types";

interface FormCustomizationOptions {
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
}

export function useFormCustomization({
  requesterFormConfig,
  volunteerFormConfig,
}: FormCustomizationOptions) {
  const [alert, setAlert] = useState<FormCustomizationAlert | null>(null);
  const [isFieldEditorOpen, setIsFieldEditorOpen] = useState(false);
  const [editingField, setEditingField] = useState<AdminCustomField | null>(
    null,
  );
  const [editingRole, setEditingRole] = useState<PersonRole>("requester");

  const getConfig = (role: PersonRole) =>
    role === "requester" ? requesterFormConfig : volunteerFormConfig;

  const openFieldEditor = (
    role: PersonRole,
    field: AdminCustomField | null = null,
  ) => {
    setEditingRole(role);
    setEditingField(field);
    setIsFieldEditorOpen(true);
  };

  const closeFieldEditor = () => {
    setIsFieldEditorOpen(false);
    setEditingField(null);
  };

  const toggleHideNote = async () => {
    const config = {
      ...requesterFormConfig,
      hideNoteField: !requesterFormConfig.hideNoteField,
    };
    try {
      await saveAdminFormConfig("requester", config);
      setAlert({ message: "הגדרת שדה 'הערה' עודכנה.", type: "success" });
    } catch (error) {
      console.error("Error updating hideNoteField:", error);
      setAlert({ message: "שגיאה בעדכון הגדרת שדה 'הערה'.", type: "error" });
    }
  };

  const saveCustomField = async (field: AdminCustomField) => {
    const config = getConfig(editingRole);
    if (
      !editingField &&
      config.customFields.some(
        (existingField) => existingField.name === field.name,
      )
    ) {
      setAlert({
        message: `שדה עם המזהה '${field.name}' כבר קיים.`,
        type: "error",
      });
      return;
    }

    const customFields = editingField
      ? config.customFields.map((existingField) =>
          existingField.name === editingField.name ? field : existingField,
        )
      : [...config.customFields, field];

    try {
      await saveAdminFormConfig(editingRole, { ...config, customFields });
      setAlert({ message: "שדה מותאם אישית נשמר בהצלחה.", type: "success" });
      closeFieldEditor();
    } catch (error) {
      console.error("Error saving custom field:", error);
      setAlert({ message: "שגיאה בשמירת שדה מותאם אישית.", type: "error" });
    }
  };

  const deleteCustomField = async (role: PersonRole, fieldName: string) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את השדה '${fieldName}'?`))
      return;

    const config = getConfig(role);
    const customFields = config.customFields.filter(
      (field) => field.name !== fieldName,
    );
    try {
      await saveAdminFormConfig(role, { ...config, customFields });
      setAlert({ message: "שדה מותאם אישית נמחק.", type: "success" });
    } catch (error) {
      console.error("Error deleting custom field:", error);
      setAlert({ message: "שגיאה במחיקת שדה מותאם אישית.", type: "error" });
    }
  };

  return {
    alert,
    clearAlert: () => setAlert(null),
    closeFieldEditor,
    deleteCustomField,
    editingField,
    isFieldEditorOpen,
    openFieldEditor,
    saveCustomField,
    toggleHideNote,
  };
}
