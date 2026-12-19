import { memo, useId, type ChangeEvent } from "react";

import { X } from "lucide-react";

import { EDIT_EVENT_FIELDS } from "../../../consts/adminEventEditFields";

import { adminEventDateTimeInputValue } from "../../../utils/adminEventListUtils";

import type {
  AdminEventEditField,
  AdminEventEditFieldConfig,
  AdminEventEditForm,
  AdminEventValidationErrors,
} from "../../../types/adminEvent.types";

type FieldChangeHandler = (field: AdminEventEditField, value: string) => void;

interface AdminEventEditModalProps {
  form: AdminEventEditForm;
  errors: AdminEventValidationErrors;
  onChange: FieldChangeHandler;
  onClose: () => void;
  onSave: () => void;
}

// The stored time may be a Date or Timestamp; the datetime-local input needs a string.
const fieldValue = (form: AdminEventEditForm, name: AdminEventEditField) =>
  name === "scheduled_time"
    ? adminEventDateTimeInputValue(form.scheduled_time)
    : form[name];

export default function AdminEventEditModal({
  form,
  errors,
  onChange,
  onClose,
  onSave,
}: AdminEventEditModalProps) {
  const titleId = useId();

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-start justify-center z-50 pt-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white rounded-xl w-[600px] h-[85vh] max-h-[85vh] overflow-y-auto shadow-2xl mx-4 my-14 relative border border-orange-100"
        onClick={(event) => event.stopPropagation()}
      >
        <ModalHeader titleId={titleId} onClose={onClose} />
        <div className="p-6 space-y-6">
          {EDIT_EVENT_FIELDS.map((field) => (
            <EditEventField
              key={field.name}
              field={field}
              value={fieldValue(form, field.name)}
              error={errors[field.name]}
              onChange={onChange}
            />
          ))}
        </div>
        <ModalFooter onCancel={onClose} onSave={onSave} />
      </div>
    </div>
  );
}

interface ModalHeaderProps {
  titleId: string;
  onClose: () => void;
}

const ModalHeader = memo(function ModalHeader({
  titleId,
  onClose,
}: ModalHeaderProps) {
  return (
    <div className="sticky top-0 bg-white py-4 px-6 border-b border-orange-100 flex justify-between items-center z-10">
      <h3 id={titleId} className="text-xl font-semibold text-orange-800">
        ערוך אירוע
      </h3>
      <button
        type="button"
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100 p-1"
        title="סגור"
      >
        <X className="w-6 h-6" aria-hidden="true" />
      </button>
    </div>
  );
});

interface EditEventFieldProps {
  field: AdminEventEditFieldConfig;
  value: string;
  error?: string;
  onChange: FieldChangeHandler;
}

// Memoized so typing in one field does not re-render the others.
const EditEventField = memo(function EditEventField({
  field,
  value,
  error,
  onChange,
}: EditEventFieldProps) {
  const { id, label, required, helpLink } = field;

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700 mb-1 text-right"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      <EditEventControl
        field={field}
        value={value}
        hasError={!!error}
        onChange={onChange}
      />
      {error && <p className="text-red-500 text-sm mt-1 text-right">{error}</p>}
      {helpLink && (
        <a
          href={helpLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline text-sm text-right block mt-1"
        >
          {helpLink.label}
        </a>
      )}
    </div>
  );
});

const CONTROL_CLASS_NAME =
  "w-full p-2 border rounded-md bg-white hover:border-orange-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all";
const CONTROL_ERROR_CLASS_NAME =
  "border-red-500 focus:border-red-500 focus:ring-red-200";

interface EditEventControlProps {
  field: AdminEventEditFieldConfig;
  value: string;
  hasError: boolean;
  onChange: FieldChangeHandler;
}

const EditEventControl = ({
  field,
  value,
  hasError,
  onChange,
}: EditEventControlProps) => {
  const { name, id, type, dir, placeholder, options } = field;
  const sharedProps = {
    id,
    dir,
    value,
    onChange: (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => onChange(name, event.currentTarget.value),
    className: hasError
      ? `${CONTROL_CLASS_NAME} ${CONTROL_ERROR_CLASS_NAME}`
      : CONTROL_CLASS_NAME,
  };

  if (type === "select") {
    return (
      <select
        {...sharedProps}
        className={`${CONTROL_CLASS_NAME} appearance-none cursor-pointer`}
      >
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (type === "textarea") {
    return <textarea {...sharedProps} placeholder={placeholder} rows={3} />;
  }

  return <input {...sharedProps} type={type} placeholder={placeholder} />;
};

interface ModalFooterProps {
  onCancel: () => void;
  onSave: () => void;
}

const ModalFooter = ({ onCancel, onSave }: ModalFooterProps) => {
  return (
    <div className="sticky bottom-0 bg-white py-4 px-6 border-t border-orange-100 z-10">
      <div className="flex justify-end gap-4">
        <button
          type="button"
          onClick={onCancel}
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
  );
};
