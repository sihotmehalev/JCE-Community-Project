import Button from "../../ui/Button";
import Card from "../../../components/ui/card";
import CardContent   from "../../../components/ui/CardContent";
import CustomAlert from "../../ui/CustomAlert";
import { useAdminEventCreation } from "../../../hooks/useAdminEventCreation";
import type { AdminEventField } from "../../../types/adminEvent.types";

interface AdminAddEventProps {
  onEventAdded?: () => void;
}

export default function AdminAddEvent({ onEventAdded }: AdminAddEventProps) {
  const eventCreation = useAdminEventCreation(onEventAdded);
  const inputClass = (field: AdminEventField) =>
    `w-full p-2 border rounded-md ${
      eventCreation.validationErrors[field]
        ? "border-red-500 focus:border-red-500 focus:ring-red-200"
        : "border-orange-100 focus:border-orange-500 focus:ring-orange-200"
    }`;

  return (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">יצירת אירוע חדש</h3>
        <form onSubmit={eventCreation.submit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
            <div className="flex flex-col w-full">
              <label htmlFor="admin-event-name" className="block font-medium text-gray-700 text-right">
                שם האירוע <span className="text-red-500">*</span>
              </label>
              <input
                id="admin-event-name"
                type="text"
                value={eventCreation.formData.name}
                onChange={event => eventCreation.updateField("name", event.currentTarget.value)}
                className={inputClass("name")}
                dir="rtl"
              />
              {eventCreation.validationErrors.name && (
                <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.name}</p>
              )}
            </div>
            <div className="flex flex-col w-full">
              <label htmlFor="admin-event-location" className="block font-medium text-gray-700 text-right">
                מיקום <span className="text-red-500">*</span>
              </label>
              <input
                id="admin-event-location"
                type="text"
                value={eventCreation.formData.location}
                onChange={event => eventCreation.updateField("location", event.currentTarget.value)}
                className={inputClass("location")}
                dir="rtl"
              />
              {eventCreation.validationErrors.location && (
                <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.location}</p>
              )}
            </div>
            <div className="flex flex-col w-full">
              <label htmlFor="admin-event-contact" className="block font-medium text-gray-700 text-right">
                פרטי התקשרות <span className="text-red-500">*</span>
              </label>
              <input
                id="admin-event-contact"
                type="tel"
                value={eventCreation.formData.Contact_info}
                onChange={event => eventCreation.updateField("Contact_info", event.currentTarget.value)}
                className={inputClass("Contact_info")}
                dir="ltr"
                placeholder="050-123-4567"
              />
              {eventCreation.validationErrors.Contact_info && (
                <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.Contact_info}</p>
              )}
            </div>
            <div className="flex flex-col w-full">
              <label htmlFor="admin-event-mail" className="block font-medium text-gray-700 text-right">
                דוא"ל <span className="text-red-500">*</span>
              </label>
              <input
                id="admin-event-mail"
                type="email"
                value={eventCreation.formData.mail}
                onChange={event => eventCreation.updateField("mail", event.currentTarget.value)}
                className={inputClass("mail")}
                dir="ltr"
                placeholder="example@domain.com"
              />
              {eventCreation.validationErrors.mail && (
                <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.mail}</p>
              )}
            </div>
            <div className="flex flex-col w-full">
              <label htmlFor="admin-event-time" className="block font-medium text-gray-700 text-right">
                תאריך ושעה <span className="text-red-500">*</span>
              </label>
              <input
                id="admin-event-time"
                type="datetime-local"
                value={eventCreation.formData.scheduled_time}
                onChange={event => eventCreation.updateField("scheduled_time", event.currentTarget.value)}
                className={inputClass("scheduled_time")}
              />
              {eventCreation.validationErrors.scheduled_time && (
                <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.scheduled_time}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-event-description" className="block font-medium text-gray-700 text-right">
              תיאור <span className="text-red-500">*</span>
            </label>
            <textarea
              id="admin-event-description"
              value={eventCreation.formData.description}
              onChange={event => eventCreation.updateField("description", event.currentTarget.value)}
              className={inputClass("description")}
              rows={4}
              dir="rtl"
            />
            {eventCreation.validationErrors.description && (
              <p className="text-red-500 text-sm mt-1 text-right">{eventCreation.validationErrors.description}</p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-event-image" className="block font-medium text-gray-700 text-right">
              קישור לתמונה (תמונה אחת בלבד)
            </label>
            <input
              id="admin-event-image"
              type="text"
              value={eventCreation.formData.image}
              onChange={event => eventCreation.updateField("image", event.currentTarget.value)}
              className="w-full p-2 border rounded-md border-orange-100 focus:border-orange-500 focus:ring-orange-200"
              dir="ltr"
              placeholder="https://example.com/image.jpg"
            />
            <a
              href="https://imgbb.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline text-sm text-right block"
            >
              העלה תמונה לשרת (imgbb.com) לקבלת קישור
            </a>
          </div>

          <Button
            type="submit"
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            צור אירוע
          </Button>
        </form>
      </CardContent>
      <CustomAlert
        message={eventCreation.alert?.message}
        onClose={eventCreation.clearAlert}
        type={eventCreation.alert?.type}
      />
    </Card>
  );
}
