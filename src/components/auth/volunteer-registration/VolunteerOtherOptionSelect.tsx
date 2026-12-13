import { useState } from "react";
import { INPUT_CLASS_NAME } from "../requester-registration/requesterFormData";

interface VolunteerOtherOptionSelectProps {
  name: "gender" | "maritalStatus" | "profession" | "experience";
  label: string;
  placeholder: string;
  options: readonly string[];
  detailPlaceholder: string;
  detailLabel?: string;
  detailType?: "text" | "textarea";
}

export default function VolunteerOtherOptionSelect({
  name,
  label,
  placeholder,
  options,
  detailPlaceholder,
  detailLabel,
  detailType = "text",
}: VolunteerOtherOptionSelectProps) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-medium text-orange-700"
      >
        {label}
      </label>
      <select
        name={name}
        id={name}
        defaultValue=""
        onChange={(event) => setShowDetail(event.currentTarget.value === "אחר")}
        required
        className={`${INPUT_CLASS_NAME} bg-white`}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {showDetail && (
        <div className="mt-2">
          {detailLabel && (
            <label
              htmlFor={`custom_${name}`}
              className="block text-sm font-medium text-orange-700"
            >
              {detailLabel}
            </label>
          )}
          {detailType === "textarea" ? (
            <textarea
              name={`custom_${name}`}
              id={`custom_${name}`}
              placeholder={detailPlaceholder}
              rows={3}
              className={INPUT_CLASS_NAME}
            />
          ) : (
            <input
              name={`custom_${name}`}
              id={`custom_${name}`}
              placeholder={detailPlaceholder}
              className={INPUT_CLASS_NAME}
            />
          )}
        </div>
      )}
    </div>
  );
}
