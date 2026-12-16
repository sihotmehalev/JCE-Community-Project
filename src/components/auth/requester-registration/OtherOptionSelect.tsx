import { useState } from "react";

import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

interface OtherOptionSelectProps {
  name: "gender" | "maritalStatus" | "preferredTimes";
  label: string;
  placeholder: string;
  options: readonly string[];
  detailPlaceholder: string;
  className?: string;
}

export default function OtherOptionSelect({
  name,
  label,
  placeholder,
  options,
  detailPlaceholder,
  className,
}: OtherOptionSelectProps) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div className={className}>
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
          <input
            name={`custom_${name}`}
            id={`custom_${name}`}
            placeholder={detailPlaceholder}
            className={INPUT_CLASS_NAME}
          />
        </div>
      )}
    </div>
  );
}
