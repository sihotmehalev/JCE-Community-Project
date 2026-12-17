import { toStringList, withStoredOptions } from "../../consts/profileForm";

import { PROFILE_CHECKBOX_CLASS_NAME } from "../../consts/profileStyles";

import type { ProfileFieldDefinition } from "../../types/profile.types";

interface ProfileCheckboxGroupProps {
  labelId: string;
  field: ProfileFieldDefinition;
  value: unknown;
}

export default function ProfileCheckboxGroup({
  labelId,
  field,
  value,
}: ProfileCheckboxGroupProps) {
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
}
