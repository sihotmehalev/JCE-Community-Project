import Card from "../../../components/ui/card";
import CardContent from "../../../components/ui/CardContent";
import Button from "../../ui/Button";
import CustomAlert from "../../ui/CustomAlert";
import { formatAdminEventDate } from "../../../utils/adminEventListUtils";
import AdminEventEditModal from "./AdminEventEditModal";
import { useAdminEventList } from "../../../hooks/useAdminEventList";
import type { AdminEventFilter, AdminEventSortColumn } from "../../../types/adminEvent.types";

const SORTABLE_COLUMNS: Array<{ key: AdminEventSortColumn; label: string; className?: string }> = [
  { key: "name", label: "שם האירוע" },
  { key: "scheduled_time", label: "תאריך", className: "hidden md:table-cell" },
  { key: "location", label: "מיקום", className: "hidden lg:table-cell" },
  { key: "Contact_info", label: "טלפון", className: "hidden lg:table-cell" },
  { key: "mail", label: 'דוא"ל', className: "hidden lg:table-cell" },
  { key: "status", label: "סטטוס" },
];

export default function AdminEventList() {
  const eventList = useAdminEventList();

  return (
    <>
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4 text-orange-700">רשימת אירועים</h3>
          <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="חיפוש אירועים..."
                aria-label="חיפוש אירועים"
                value={eventList.search}
                onChange={event => eventList.setSearch(event.currentTarget.value)}
                className="w-full p-2 border rounded-md border-orange-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                dir="rtl"
              />
            </div>
            <select
              aria-label="סינון אירועים"
              value={eventList.filter}
              onChange={event => eventList.setFilter(event.currentTarget.value as AdminEventFilter)}
              className="p-2 border rounded-md border-orange-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              dir="rtl"
            >
              <option value="all">כל האירועים</option>
              <option value="scheduled">אירועים מתוכננים</option>
              <option value="cancelled">אירועים מבוטלים</option>
              <option value="Passed">אירועים שהסתיימו</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-orange-50">
                  {SORTABLE_COLUMNS.map(column => (
                    <th
                      key={column.key}
                      aria-sort={eventList.sortColumn === column.key
                        ? eventList.sortDirection === "asc" ? "ascending" : "descending"
                        : "none"}
                      className={`border border-orange-100 p-1 sm:p-2 text-orange-800 text-right ${column.className ?? ""}`}
                    >
                      <Button
                        variant="unstyled"
                        type="button"
                        onClick={() => eventList.sortBy(column.key)}
                        className="w-full text-right"
                      >
                        {column.label}
                        {eventList.sortColumn === column.key &&
                          (eventList.sortDirection === "asc" ? " ▲" : " ▼")}
                      </Button>
                    </th>
                  ))}
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 text-center">עריכה</th>
                  <th className="border border-orange-100 p-1 sm:p-2 text-orange-800 text-center">מחיקה</th>
                </tr>
              </thead>
              <tbody>
                {eventList.visibleEvents.map(event => (
                  <tr key={event.id} className="hover:bg-orange-50/50">
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700">{event.name}</td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden md:table-cell">
                      {formatAdminEventDate(event.scheduled_time)}
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden lg:table-cell">{event.location}</td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden lg:table-cell">
                      {event.Contact_info && (
                        <a href={`tel:${event.Contact_info}`} className="text-blue-600 hover:text-blue-800">
                          {event.Contact_info}
                        </a>
                      )}
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-orange-700 hidden lg:table-cell">
                      <a href={`mailto:${event.mail}`} className="text-blue-600 hover:text-blue-800">{event.mail}</a>
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs sm:text-sm ${
                        event.status === "scheduled"
                          ? "bg-green-100 text-green-800"
                          : event.status === "cancelled"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-800"
                      }`}>
                        {event.status === "scheduled"
                          ? "מתוכנן"
                          : event.status === "cancelled" ? "מבוטל" : "אירוע שהסתיים"}
                      </span>
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center">
                      <Button
                        variant="unstyled"
                        type="button"
                        onClick={() => eventList.openEditModal(event)}
                        aria-label={`ערוך את ${event.name}`}
                        className="p-2 rounded-full text-blue-600 hover:text-white hover:bg-blue-600 focus:outline-none transition-colors duration-200 inline-flex items-center justify-center"
                        title="ערוך אירוע"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                        </svg>
                      </Button>
                    </td>
                    <td className="border border-orange-100 p-1 sm:p-2 text-center">
                      <Button
                        variant="unstyled"
                        type="button"
                        onClick={() => void eventList.deleteEvent(event.id)}
                        aria-label={`מחק את ${event.name}`}
                        className="p-2 rounded-full text-red-600 hover:text-white hover:bg-red-600 focus:outline-none transition-colors duration-200 inline-flex items-center justify-center"
                        title="מחק אירוע"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </CardContent>
      </Card>
      {eventList.editForm && (
        <AdminEventEditModal
          form={eventList.editForm}
          errors={eventList.validationErrors}
          onChange={eventList.updateEditField}
          onClose={eventList.closeEditModal}
          onSave={eventList.saveEdit}
        />
      )}
      <CustomAlert
        message={eventList.alert?.message}
        onClose={eventList.clearAlert}
        type={eventList.alert?.type}
      />
    </>
  );
}
