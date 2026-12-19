import { useCallback, useEffect, useMemo, useState } from "react";

import { Timestamp } from "firebase/firestore";

import {
  cleanupPastAdminEvents,
  deleteAdminEvent,
  subscribeToAdminEvents,
  updateAdminEvent,
} from "../api/adminEventListApi";

import {
  filterAndSortAdminEvents,
  validateAdminEventEditForm,
} from "../utils/adminEventListUtils";

import type {
  AdminEventAlert,
  AdminEventEditField,
  AdminEventEditForm,
  AdminEventFilter,
  AdminEventRecord,
  AdminEventSortColumn,
  AdminEventValidationErrors,
  SortDirection,
} from "../types/adminEvent.types";

export function useAdminEventList() {
  const [events, setEvents] = useState<AdminEventRecord[]>([]);
  const [filter, setFilter] = useState<AdminEventFilter>("all");
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<AdminEventSortColumn>("scheduled_time");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<AdminEventEditForm | null>(null);
  const [validationErrors, setValidationErrors] = useState<AdminEventValidationErrors>({});
  const [alert, setAlert] = useState<AdminEventAlert | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const reportError = (action: string, error: unknown) => {
      console.error(action, error);
      if (active) setAlert({ message: "שגיאה בטעינת אירועים.", type: "error" });
    };

    try {
      unsubscribe = subscribeToAdminEvents(
        nextEvents => {
          if (active) setEvents(nextEvents);
        },
        error => reportError("Error loading admin events:", error),
      );
    } catch (error) {
      reportError("Error subscribing to admin events:", error);
    }

    void cleanupPastAdminEvents()
      .then(deletedCount => {
        if (active && deletedCount > 0) {
          setAlert({
            message: `נמחקו ${deletedCount} אירועים ישנים שעברו את ה-6 האחרונים.`,
            type: "success",
          });
        }
      })
      .catch(error => reportError("Error cleaning up old events:", error));

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const visibleEvents = useMemo(
    () => filterAndSortAdminEvents(events, filter, search, sortColumn, sortDirection),
    [events, filter, search, sortColumn, sortDirection],
  );

  const sortBy = useCallback((column: AdminEventSortColumn) => {
    if (column === sortColumn) {
      setSortDirection(previous => previous === "asc" ? "desc" : "asc");
      return;
    }
    setSortColumn(column);
    setSortDirection("asc");
  }, [sortColumn]);

  const openEditModal = (event: AdminEventRecord) => {
    setEditingEventId(event.id);
    setEditForm({
      name: event.name,
      scheduled_time: event.scheduled_time ?? Timestamp.now(),
      location: event.location,
      description: event.description,
      image: event.image,
      Contact_info: event.Contact_info,
      mail: event.mail,
      status: event.status || "scheduled",
    });
    setValidationErrors({});
  };

  const closeEditModal = useCallback(() => {
    setEditingEventId(null);
    setEditForm(null);
    setValidationErrors({});
  }, []);

  const updateEditField = useCallback((field: AdminEventEditField, value: string) => {
    setValidationErrors(previous => {
      const next = { ...previous };
      delete next[field as keyof AdminEventValidationErrors];
      return next;
    });

    if (field === "scheduled_time") {
      const nextDate = new Date(value);
      if (!Number.isNaN(nextDate.getTime()) && nextDate.getTime() < Date.now()) {
        setAlert({ message: "יש לבחור זמן עתידי לאירוע", type: "error" });
        return;
      }
    }
    setEditForm(previous => previous ? { ...previous, [field]: value } : previous);
  }, []);

  const saveEdit = async () => {
    if (!editingEventId || !editForm) {
      console.error("No event data to update");
      setAlert({ message: "שגיאה: לא נמצאו נתונים לעדכון", type: "error" });
      return;
    }
    const errors = validateAdminEventEditForm(editForm);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setAlert({ message: "יש שגיאות בטופס, אנא תקן אותן לפני השמירה", type: "error" });
      return;
    }

    try {
      await updateAdminEvent(editingEventId, editForm);
      closeEditModal();
      setAlert({ message: "האירוע עודכן בהצלחה!", type: "success" });
    } catch (error) {
      console.error("Error updating event:", error);
      setAlert({ message: "שגיאה בעדכון האירוע", type: "error" });
    }
  };

  const deleteEvent = async (eventId: string) => {
    try {
      await deleteAdminEvent(eventId);
      setAlert({ message: "האירוע נמחק בהצלחה", type: "success" });
    } catch (error) {
      console.error("Error deleting event:", error);
      setAlert({ message: "שגיאה במחיקת האירוע", type: "error" });
    }
  };

  return {
    alert,
    clearAlert: () => setAlert(null),
    closeEditModal,
    deleteEvent,
    editForm,
    filter,
    openEditModal,
    saveEdit,
    search,
    setFilter,
    setSearch,
    sortBy,
    sortColumn,
    sortDirection,
    updateEditField,
    validationErrors,
    visibleEvents,
  };
}
