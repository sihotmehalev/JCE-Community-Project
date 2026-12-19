import { memo } from "react";

import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

import type { AdminFieldDefinition } from "../../../types/requesterRegistration.types";

const getDefaultValue = (value: unknown): string | number | undefined => {
  if (typeof value === "string" || typeof value === "number") return value;
  return undefined;
};

const getDefaultValues = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

export const AdminCustomFields = memo(function AdminCustomFields({
  fields,
}: {
  fields: AdminFieldDefinition[];
}) {
  if (fields.length === 0) return null;

  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">פרטים נוספים</h3>
      {fields.map((field) => (
        <AdminField key={field.name} field={field} />
      ))}
    </section>
  );
});

export default AdminCustomFields;

interface AdminFieldSetProps {
  field: AdminFieldDefinition;
  defaults: string[];
}
const AdminFieldSet = ({ field, defaults }: AdminFieldSetProps) => {
  const { name, label, required, options } = field;
  return (
    <fieldset className="space-y-2">
      <legend className="block text-sm font-medium text-orange-700">
        {label} {required && <span className="text-red-500">*</span>}
      </legend>
      {options.map(({ value, label }) => (
        <label key={value} className="flex items-center gap-2 text-orange-700">
          <input
            type="checkbox"
            name={name}
            value={value}
            defaultChecked={defaults.includes(value)}
            className="rounded border-orange-300 text-orange-600 focus:ring-orange-400"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
};

const AdminFieldCheckbox = ({
  field,
}: Omit<AdminFieldSetProps, "defaults">) => {
  const { name, label, required, defaultValue } = field;
  return (
    <div className="space-y-1">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-orange-700"
      >
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="flex items-center gap-2 mt-1">
        <input
          type="checkbox"
          name={name}
          id={name}
          defaultChecked={defaultValue === true}
          required={required}
          className="h-4 w-4 rounded border-orange-300 text-orange-600 focus:ring-orange-400"
        />
      </div>
    </div>
  );
};

const AdminField = ({ field }: Omit<AdminFieldSetProps, "defaults">) => {
  if (field.type === "checkbox" && field.isArray) {
    const defaults = getDefaultValues(field.defaultValue);
    return <AdminFieldSet field={field} defaults={defaults} />;
  }

  if (field.type === "checkbox") {
    return <AdminFieldCheckbox field={field} />;
  }

  const {
    type,
    name,
    label,
    required,
    placeholder,
    defaultValue,
    rows,
    options,
  } = field;

  const commonProps = {
    name,
    id: name,
    required,
    className: INPUT_CLASS_NAME,
    placeholder: placeholder || label,
    defaultValue: getDefaultValue(defaultValue),
  };

  return (
    <div className="space-y-1">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-orange-700"
      >
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {type === "text" && <input type="text" {...commonProps} />}
      {type === "textarea" && <textarea rows={rows} {...commonProps} />}
      {type === "select" && (
        <select
          name={name}
          id={name}
          required={required}
          defaultValue={String(defaultValue ?? "")}
          className={`${INPUT_CLASS_NAME} bg-white`}
        >
          <option value="">{placeholder || `בחר/י ${label}`}</option>
          {options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
      {type === "number" && <input type="number" {...commonProps} />}
      {type === "date" && <input type="date" {...commonProps} />}
    </div>
  );
};
