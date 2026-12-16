import { useState } from "react";
import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

export default function OnBehalfOfFields() {
  const [onBehalfOf, setOnBehalfOf] = useState("עצמי");

  return (
    <>
      <div>
        <label
          htmlFor="onBehalfOf"
          className="block text-sm font-medium text-orange-700"
        >
          פונה עבור
        </label>
        <select
          name="onBehalfOf"
          id="onBehalfOf"
          value={onBehalfOf}
          onChange={(event) => setOnBehalfOf(event.currentTarget.value)}
          className={`${INPUT_CLASS_NAME} bg-white`}
        >
          <option value="עצמי">פונה עבור עצמי</option>
          <option value="אדם אחר בידיעתו">פונה עבור אחר בידיעתו</option>
          <option value="אדם אחר ללא ידיעתו">פונה עבור אחר ללא ידיעתו</option>
        </select>
      </div>
      {onBehalfOf !== "עצמי" && (
        <div className="space-y-4">
          <input
            name="behalfName"
            id="behalfName"
            placeholder="שם האדם שעבורו הפנייה"
            className={INPUT_CLASS_NAME}
          />
          <textarea
            name="behalfDetails"
            id="behalfDetails"
            placeholder="רקע ומספר טלפון (אם מדובר באחר)"
            rows={2}
            className={INPUT_CLASS_NAME}
          />
        </div>
      )}
    </>
  );
}
