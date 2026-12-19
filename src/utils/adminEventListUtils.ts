import { Timestamp } from "firebase/firestore";
import { format, isValid } from "date-fns";
import type {
  AdminEventEditForm,
  AdminEventRecord,
  AdminEventValidationErrors,
  AdminEventFilter,
  AdminEventSortColumn,
  SortDirection,
} from "../types/adminEvent.types";

// datetime-local inputs hold local wall-clock time, which is how updateAdminEvent reads the value back.
export function adminEventDateTimeInputValue(value: Date | string | Timestamp): string {
  const date = value instanceof Timestamp
    ? value.toDate()
    : value instanceof Date ? value : new Date(value);
  return isValid(date) ? format(date, "yyyy-MM-dd'T'HH:mm") : "";
}

export function filterAndSortAdminEvents(
  events: AdminEventRecord[],
  filter: AdminEventFilter,
  search: string,
  sortColumn: AdminEventSortColumn,
  sortDirection: SortDirection,
): AdminEventRecord[] {
  const searchTerm = search.trim().toLocaleLowerCase();
  return events
    .filter(event => {
      const matchesFilter = filter === "all" || event.status === filter;
      const matchesSearch = `${event.name} ${event.description}`
        .toLocaleLowerCase()
        .includes(searchTerm);
      return matchesFilter && matchesSearch;
    })
    .sort((left, right) => {
      let comparison = 0;
      switch (sortColumn) {
        case "name":
          comparison = left.name.localeCompare(right.name, "he");
          break;
        case "scheduled_time":
          comparison = (left.scheduled_time?.getTime() ?? 0)
            - (right.scheduled_time?.getTime() ?? 0);
          break;
        case "location":
          comparison = left.location.localeCompare(right.location, "he");
          break;
        case "Contact_info":
          comparison = left.Contact_info.localeCompare(right.Contact_info);
          break;
        case "mail":
          comparison = left.mail.localeCompare(right.mail);
          break;
        case "status":
          comparison = left.status.localeCompare(right.status);
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
}

export function formatAdminEventDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return "תאריך לא תקין";
  return new Intl.DateTimeFormat("he-IL", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function validateAdminEventEditForm(
  form: AdminEventEditForm,
): AdminEventValidationErrors {
  const errors: AdminEventValidationErrors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const email = form.mail;
  if (!email.trim()) errors.mail = "מייל הוא שדה חובה";
  else if (!emailRegex.test(email)) errors.mail = "כתובת מייל לא תקינה";

  const phone = form.Contact_info.replace(/\D/g, "");
  if (!phone) errors.Contact_info = "טלפון הוא שדה חובה";
  else if (phone.length < 9 || phone.length > 10) {
    errors.Contact_info = "מספר טלפון לא תקין (צריך להיות 9-10 ספרות)";
  } else if (!phone.startsWith("0")) {
    errors.Contact_info = "מספר טלפון לא תקין (צריך להתחיל ב-0)";
  }

  if (!form.name.trim()) errors.name = "שם האירוע הוא שדה חובה";
  else if (form.name.trim().length < 2) errors.name = "שם האירוע חייב להכיל לפחות 2 תווים";
  if (!form.location.trim()) errors.location = "מיקום הוא שדה חובה";
  else if (form.location.trim().length < 2) errors.location = "מיקום חייב להכיל לפחות 2 תווים";
  if (!form.description.trim()) errors.description = "תיאור הוא שדה חובה";
  else if (form.description.trim().length < 5) errors.description = "תיאור חייב להכיל לפחות 5 תווים";
  if (!form.scheduled_time) errors.scheduled_time = "זמן האירוע הוא שדה חובה";
  return errors;
}
