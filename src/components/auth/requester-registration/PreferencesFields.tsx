import { memo } from "react";

import OtherOptionSelect from "./OtherOptionSelect";
import OtherChoiceGroup from "./OtherChoiceGroup";

import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

export const PreferencesFields = memo(function PreferencesFields() {
  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">העדפות</h3>
      <OtherChoiceGroup
        name="chatPref"
        legend="העדפות לשיחה:"
        options={["טלפון", "וידאו", "בהתכתבות", "פרונטלית", "אחר"]}
        placeholder="פרט/י אפשרות נוספת"
      />
      <OtherChoiceGroup
        name="frequency"
        legend="העדפות תדירות:"
        options={["פעם בשבוע", "פעם בשבועיים", "אחר"]}
        placeholder="פרט/י תדירות אחרת"
      />
      <OtherOptionSelect
        name="preferredTimes"
        label="זמנים מועדפים"
        placeholder="בחר/י זמנים מועדפים"
        options={["בוקר", "צהריים", "ערב", "גמיש", "אחר"]}
        detailPlaceholder="פרט/י זמנים מועדפים"
        className="space-y-2"
      />
      <div>
        <label
          htmlFor="volunteerPrefs"
          className="block text-sm font-medium text-orange-700"
        >
          העדפות במתנדב/ת
        </label>
        <textarea
          name="volunteerPrefs"
          id="volunteerPrefs"
          placeholder="העדפות במתנדב/ת (מגדר, גיל, רקע וכו')"
          rows={2}
          className={INPUT_CLASS_NAME}
        />
      </div>
    </section>
  );
});

export default PreferencesFields;
