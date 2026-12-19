import { useState } from "react";

import { createAdminEvent } from "../api/adminEventApi";

import type {
  AdminEventAlert,
  AdminEventField,
  AdminEventFormValues,
  AdminEventValidationErrors,
} from "../types/adminEvent.types";

import type { SubmitEvent } from "react";

const EMPTY_FORM: AdminEventFormValues = {
  name: "",
  description: "",
  location: "",
  Contact_info: "",
  mail: "",
  scheduled_time: "",
  image: "",
};

const validateField = (
  field: AdminEventField,
  value: string,
): string | undefined => {
  switch (field) {
    case "mail":
      if (!value.trim()) return "מייל הוא שדה חובה";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return "כתובת מייל לא תקינה";
      return undefined;
    case "Contact_info":
      if (!value.trim()) return "טלפון הוא שדה חובה";
      if (
        !/^\d{3}(?:-)?(?:\d{4})(?:-)?(?:\d{3})$/.test(value.replace(/\s/g, ""))
      ) {
        return "מספר טלפון לא תקין";
      }
      return undefined;
    case "name":
      if (!value.trim()) return "שם האירוע הוא שדה חובה";
      if (value.trim().length < 2) return "שם האירוע חייב להכיל לפחות 2 תווים";
      return undefined;
    case "location":
      if (!value.trim()) return "מיקום הוא שדה חובה";
      if (value.trim().length < 2) return "מיקום חייב להכיל לפחות 2 תווים";
      return undefined;
    case "description":
      if (!value.trim()) return "תיאור הוא שדה חובה";
      if (value.trim().length < 5) return "תיאור חייב להכיל לפחות 5 תווים";
      return undefined;
    default:
      return undefined;
  }
};

export function useAdminEventCreation(onEventAdded?: () => void) {
  const [formData, setFormData] = useState<AdminEventFormValues>(EMPTY_FORM);
  const [validationErrors, setValidationErrors] =
    useState<AdminEventValidationErrors>({});
  const [alert, setAlert] = useState<AdminEventAlert | null>(null);

  const updateField = (field: AdminEventField, value: string) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    setValidationErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: AdminEventValidationErrors = {};
    for (const field of [
      "name",
      "description",
      "location",
      "Contact_info",
      "mail",
    ] as const) {
      const error = validateField(field, formData[field]);
      if (error) errors[field] = error;
    }
    if (!formData.scheduled_time)
      errors.scheduled_time = "זמן האירוע הוא שדה חובה";

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setAlert({
        message: "יש למלא את כל השדות הנדרשים בצורה תקינה",
        type: "error",
      });
      return;
    }

    if (new Date(formData.scheduled_time).getTime() < Date.now()) {
      setAlert({ message: "יש לבחור זמן עתידי לאירוע", type: "error" });
      return;
    }

    try {
      await createAdminEvent(formData);
      setAlert({ message: "אירוע נוצר בהצלחה!", type: "success" });
      setFormData(EMPTY_FORM);
      onEventAdded?.();
    } catch (error) {
      console.error("Error creating event or notifications:", error);
      setAlert({ message: "שגיאה ביצירת האירוע", type: "error" });
    }
  };

  return {
    alert,
    clearAlert: () => setAlert(null),
    formData,
    submit,
    updateField,
    validationErrors,
  };
}
