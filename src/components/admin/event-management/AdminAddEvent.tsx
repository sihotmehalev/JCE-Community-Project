import Button from "../../ui/Button";
import Card from "../../../components/ui/card";
import CardContent from "../../../components/ui/CardContent";
import CustomAlert from "../../ui/CustomAlert";

import { useAdminEventCreation } from "../../../hooks/useAdminEventCreation";

import type { ChangeEvent } from "react";
import type { AdminEventField } from "../../../types/adminEvent.types";

interface AdminAddEventProps {
  onEventAdded?: () => void;
}

interface EventField {
  name: AdminEventField;
  id: string;
  label: string;
  type: "text" | "tel" | "email" | "datetime-local" | "textarea";
  dir?: "rtl" | "ltr";
  placeholder?: string;
  fullWidth?: boolean;
  optional?: boolean;
}

const EVENT_FIELDS: readonly EventField[] = [
  {
    name: "name",
    id: "admin-event-name",
    label: "שם האירוע",
    type: "text",
    dir: "rtl",
  },
  {
    name: "location",
    id: "admin-event-location",
    label: "מיקום",
    type: "text",
    dir: "rtl",
  },
  {
    name: "Contact_info",
    id: "admin-event-contact",
    label: "פרטי התקשרות",
    type: "tel",
    dir: "ltr",
    placeholder: "050-123-4567",
  },
  {
    name: "mail",
    id: "admin-event-mail",
    label: 'דוא"ל',
    type: "email",
    dir: "ltr",
    placeholder: "example@domain.com",
  },
  {
    name: "scheduled_time",
    id: "admin-event-time",
    label: "תאריך ושעה",
    type: "datetime-local",
  },
  {
    name: "description",
    id: "admin-event-description",
    label: "תיאור",
    type: "textarea",
    dir: "rtl",
    fullWidth: true,
  },
  {
    name: "image",
    id: "admin-event-image",
    label: "קישור לתמונה (תמונה אחת בלבד)",
    type: "text",
    dir: "ltr",
    placeholder: "https://example.com/image.jpg",
    fullWidth: true,
    optional: true,
  },
];

export default function AdminAddEvent({ onEventAdded }: AdminAddEventProps) {
  const eventCreation = useAdminEventCreation(onEventAdded);

  return (
    <Card>
      <CardContent>
        <h3 className="font-semibold mb-4 text-orange-700">יצירת אירוע חדש</h3>
        <form onSubmit={eventCreation.submit} className="space-y-4">
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
            {EVENT_FIELDS.map((field) => (
              <EventFormField
                key={field.name}
                field={field}
                value={eventCreation.formData[field.name]}
                error={eventCreation.validationErrors[field.name]}
                onChange={eventCreation.updateField}
              />
            ))}
          </ul>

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

interface EventFormFieldProps {
  field: EventField;
  value: string;
  error?: string;
  onChange: (name: AdminEventField, value: string) => void;
}

const EventFormField = ({
  field,
  value,
  error,
  onChange,
}: EventFormFieldProps) => {
  const { name, id, label, type, dir, placeholder, fullWidth, optional } =
    field;
  const controlProps = {
    id,
    dir,
    placeholder,
    value,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(name, event.currentTarget.value),
    className: `w-full p-2 border rounded-md ${
      error
        ? "border-red-500 focus:border-red-500 focus:ring-red-200"
        : "border-orange-100 focus:border-orange-500 focus:ring-orange-200"
    }`,
  };

  return (
    <li
      className={fullWidth ? "col-span-full space-y-2" : "flex flex-col w-full"}
    >
      <label
        htmlFor={id}
        className="block font-medium text-gray-700 text-right"
      >
        {label}
        {!optional && <span className="text-red-500"> *</span>}
      </label>
      {type === "textarea" ? (
        <textarea {...controlProps} rows={4} />
      ) : (
        <input {...controlProps} type={type} />
      )}
      {error && <p className="text-red-500 text-sm mt-1 text-right">{error}</p>}
      {name === "image" && (
        <a
          href="https://imgbb.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline text-sm text-right block"
        >
          העלה תמונה לשרת (imgbb.com) לקבלת קישור
        </a>
      )}
    </li>
  );
};
