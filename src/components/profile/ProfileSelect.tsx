import { toInputText, withStoredOptions } from "../../consts/profileForm";
import { PROFILE_INPUT_CLASS_NAME } from "../../consts/profileStyles";
import type { ProfileFieldDefinition } from "../../types/profile.types";

interface ProfileSelectProps {
  id: string;
  field: ProfileFieldDefinition;
  value: unknown;
}

export default function ProfileSelect({ id, field, value }: ProfileSelectProps) {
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
}
