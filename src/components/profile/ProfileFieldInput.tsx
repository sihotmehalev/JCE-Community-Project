import ProfileCheckboxGroup from "./ProfileCheckboxGroup";
import ProfileSelect from "./ProfileSelect";
import { toDateInputValue, toInputText } from "../../consts/profileForm";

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
