import { adminEventDateTimeInputValue } from "../../../utils/adminEventListUtils";
import type {
  AdminEventEditField,
  AdminEventEditForm,
  AdminEventValidationErrors,
} from "../../../types/adminEvent.types";

interface AdminEventEditModalProps {
  form: AdminEventEditForm;
  errors: AdminEventValidationErrors;
  onChange: (field: AdminEventEditField, value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

const fieldClass = (hasError: boolean) =>
  `w-full p-2 border rounded-md bg-white hover:border-orange-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all ${
    hasError ? "border-red-500 focus:border-red-500 focus:ring-red-200" : ""
  }`;

export default function AdminEventEditModal({
  form,
  errors,
  onChange,
  onClose,
  onSave,
}: AdminEventEditModalProps) {
  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-start justify-center z-50 pt-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-event-heading"
        className="bg-white rounded-xl w-[600px] h-[85vh] max-h-[85vh] overflow-y-auto shadow-2xl mx-4 relative border border-orange-100"
        onClick={event => event.stopPropagation()}
      >
        <div className="sticky top-0 bg-white py-4 px-6 border-b border-orange-100 flex justify-between items-center z-10">
          <h3 id="edit-event-heading" className="text-xl font-semibold text-orange-800">ערוך אירוע</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100 p-1"
            title="סגור"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-6">
          <div>
            <label htmlFor="edit-event-name" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              שם האירוע <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-event-name"
              type="text"
              value={form.name}
              onChange={event => onChange("name", event.currentTarget.value)}
              className={fieldClass(!!errors.name)}
              dir="rtl"
            />
            {errors.name && <p className="text-red-500 text-sm mt-1 text-right">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-time" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              זמן האירוע <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-event-time"
              type="datetime-local"
              value={adminEventDateTimeInputValue(form.scheduled_time)}
              onChange={event => onChange("scheduled_time", event.currentTarget.value)}
              className={fieldClass(!!errors.scheduled_time)}
              dir="ltr"
            />
            {errors.scheduled_time && <p className="text-red-500 text-sm mt-1 text-right">{errors.scheduled_time}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-location" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              מיקום האירוע <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-event-location"
              type="text"
              value={form.location}
              onChange={event => onChange("location", event.currentTarget.value)}
              className={fieldClass(!!errors.location)}
              dir="rtl"
            />
            {errors.location && <p className="text-red-500 text-sm mt-1 text-right">{errors.location}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-description" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              תיאור <span className="text-red-500">*</span>
            </label>
            <textarea
              id="edit-event-description"
              value={form.description}
              onChange={event => onChange("description", event.currentTarget.value)}
              className={fieldClass(!!errors.description)}
              rows={3}
              dir="rtl"
            />
            {errors.description && <p className="text-red-500 text-sm mt-1 text-right">{errors.description}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-image" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              קישור לתמונה (תמונה אחת בלבד)
            </label>
            <input
              id="edit-event-image"
              type="text"
              value={form.image}
              onChange={event => onChange("image", event.currentTarget.value)}
              className={fieldClass(false)}
              dir="ltr"
              placeholder="https://example.com/image.jpg"
            />
            <a
              href="https://imgbb.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline text-sm text-right block mt-1"
            >
              העלה תמונה לשרת (imgbb.com) לקבלת קישור
            </a>
          </div>
          <div>
            <label htmlFor="edit-event-contact" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              טלפון <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-event-contact"
              type="tel"
              value={form.Contact_info}
              onChange={event => onChange("Contact_info", event.currentTarget.value)}
              className={fieldClass(!!errors.Contact_info)}
              dir="ltr"
              placeholder="050-1234567"
            />
            {errors.Contact_info && <p className="text-red-500 text-sm mt-1 text-right">{errors.Contact_info}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-mail" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              מייל <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-event-mail"
              type="email"
              value={form.mail}
              onChange={event => onChange("mail", event.currentTarget.value)}
              className={fieldClass(!!errors.mail)}
              dir="ltr"
              placeholder="example@domain.com"
            />
            {errors.mail && <p className="text-red-500 text-sm mt-1 text-right">{errors.mail}</p>}
          </div>
          <div>
            <label htmlFor="edit-event-status" className="block text-sm font-medium text-gray-700 mb-1 text-right">
              סטטוס
            </label>
            <select
              id="edit-event-status"
              value={form.status}
              onChange={event => onChange("status", event.currentTarget.value)}
              className="w-full p-2 border rounded-md bg-white hover:border-orange-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all appearance-none cursor-pointer"
              dir="rtl"
            >
              <option value="scheduled">מתוכנן</option>
              <option value="cancelled">מבוטל</option>
              <option value="Passed">הסתיים</option>
            </select>
          </div>
        </div>
        <div className="sticky bottom-0 bg-white py-4 px-6 border-t border-orange-100 z-10">
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
            >
              ביטול
            </button>
            <button
              type="button"
              onClick={onSave}
              className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 focus:ring-2 focus:ring-orange-200 transition-colors"
            >
              שמור שינויים
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
