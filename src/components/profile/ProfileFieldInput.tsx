import {
  toDateInputValue,
  toInputText,
  toStringList,
  withStoredOptions,
} from "../../consts/profileForm";

import {
  PROFILE_CHECKBOX_CLASS_NAME,
  PROFILE_INPUT_CLASS_NAME,
} from "../../consts/profileStyles";

import type { ProfileFieldDefinition } from "../../types/profile.types";

interface ProfileFieldInputProps {
  id: string;
  field: ProfileFieldDefinition;
  value: unknown;
}

// Inputs are uncontrolled: typing never re-renders React, and the hook reads
// every value from the form on submit.
export default function ProfileFieldInput({
  id,
  field,
  value,
}: ProfileFieldInputProps) {
  switch (field.type) {
    case "textarea":
      return (
        <textarea
          id={id}
          name={field.name}
          defaultValue={toInputText(value)}
          rows={3}
          className={PROFILE_INPUT_CLASS_NAME}
          dir="rtl"
        />
      );
    case "select":
      return <ProfileSelect id={id} field={field} value={value} />;
    case "checkboxGroup":
      return <ProfileCheckboxGroup labelId={id} field={field} value={value} />;
    case "checkbox":
      return (
        <input
          id={id}
          type="checkbox"
          name={field.name}
          defaultChecked={Boolean(value)}
          className={`${PROFILE_CHECKBOX_CLASS_NAME} h-5 w-5`}
        />
      );
    case "date":
      return (
        <input
          id={id}
          type="date"
          name={field.name}
          defaultValue={toDateInputValue(value)}
          className={PROFILE_INPUT_CLASS_NAME}
          dir="ltr"
        />
      );
    default:
      return (
        <input
          id={id}
          type={field.type}
          name={field.name}
          defaultValue={toInputText(value)}
          className={PROFILE_INPUT_CLASS_NAME}
          dir="rtl"
        />
      );
  }
}

interface ProfileCheckboxGroupProps {
  labelId: string;
  field: ProfileFieldDefinition;
  value: unknown;
}

const ProfileCheckboxGroup = ({
  labelId,
  field,
  value,
}: ProfileCheckboxGroupProps) => {
  const selected = toStringList(value);
  const options = withStoredOptions(field.options, selected);

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-wrap gap-x-4 gap-y-2"
      dir="rtl"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex items-center gap-2 cursor-pointer text-sm"
        >
          <input
            type="checkbox"
            name={field.name}
            value={option.value}
            defaultChecked={selected.includes(option.value)}
            className={`${PROFILE_CHECKBOX_CLASS_NAME} h-4 w-4`}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
};

interface ProfileSelectProps {
  id: string;
  field: ProfileFieldDefinition;
  value: unknown;
}

const ProfileSelect = ({ id, field, value }: ProfileSelectProps) => {
  const current = toInputText(value);
  const options = withStoredOptions(field.options, [current]);

  return (
    <select
      id={id}
      name={field.name}
      defaultValue={current}
      className={PROFILE_INPUT_CLASS_NAME}
      dir="rtl"
    >
      <option value="">בחר...</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};
