import { useState } from "react";
import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

import type { ChangeEvent } from "react";

interface OtherChoiceGroupProps {
  name: "chatPref" | "frequency";
  legend: string;
  options: readonly string[];
  placeholder: string;
}
export default function OtherChoiceGroup({
  name,
  legend,
  options,
  placeholder,
}: OtherChoiceGroupProps) {
  const [showOther, setShowOther] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    if (event.currentTarget.value === "אחר") {
      setShowOther(event.currentTarget.checked);
    }
  };

  return (
    <fieldset>
      <legend className="font-medium text-orange-700 mb-2">{legend}</legend>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex items-center gap-2 text-orange-700"
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              onChange={handleChange}
              className="rounded border-orange-300 text-orange-600 focus:ring-orange-400"
            />
            {option}
          </label>
        ))}
      </div>
      {showOther && (
        <div className="mt-2">
          <input
            name={`custom_${name}`}
            id={`custom_${name}`}
            placeholder={placeholder}
            className={INPUT_CLASS_NAME}
          />
        </div>
      )}
    </fieldset>
  );
}
