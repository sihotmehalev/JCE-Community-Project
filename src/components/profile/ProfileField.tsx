import { memo, useId } from "react";

import ProfileFieldInput from "./ProfileFieldInput";

import { formatProfileValue } from "../../consts/profileForm";

import type { ProfileFieldDefinition } from "../../types/profile.types";

interface ProfileFieldProps {
  field: ProfileFieldDefinition;
  value: unknown;
  isEditing: boolean;
}

function ProfileField({ field, value, isEditing }: ProfileFieldProps) {
  const id = useId();
  const editable = isEditing && !field.readOnly;
  const Icon = field.icon;
  const labelClassName = "text-gray-700 font-medium";

  return (
    <div className="group flex justify-between items-center p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-gray-100 hover:bg-white/80 hover:shadow-md transition-all duration-200 min-h-[70px]">
      <dt className="flex items-center gap-3">
        {Icon && (
          <div className="flex-shrink-0 w-5 h-5 text-orange-600">
            <Icon aria-hidden="true" />
          </div>
        )}
        {!editable ? (
          <span className={labelClassName}>{field.label}:</span>
        ) : field.type === "checkboxGroup" ? (
          <span id={id} className={labelClassName}>
            {field.label}:
          </span>
        ) : (
          <label htmlFor={id} className={labelClassName}>
            {field.label}:
          </label>
        )}
      </dt>
      {editable ? (
        <dd className="w-full flex justify-end">
          <ProfileFieldInput id={id} field={field} value={value} />
        </dd>
      ) : (
        <dd className="text-gray-800 font-medium text-right break-words max-w-[60%]">
          {formatProfileValue(value)}
        </dd>
      )}
    </div>
  );
}

export default memo(ProfileField);
