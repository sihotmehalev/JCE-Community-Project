import OnBehalfOfFields from "./OnBehalfOfFields";
import OtherOptionSelect from "./OtherOptionSelect";

import { INPUT_CLASS_NAME } from "../../../utils/requesterFormData";

const GENDER_OPTIONS = ["זכר", "נקבה", "אחר"];
const MARITAL_STATUS_OPTIONS = ["רווק/ה", "נשוי/אה", "גרוש/ה", "אלמן/ה", "אחר"];

export default function PersonalFields() {
  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">פרטים אישיים</h3>
      <div>
        <label
          htmlFor="fullName"
          className="block text-sm font-medium text-orange-700"
        >
          שם מלא
        </label>
        <input
          type="text"
          name="fullName"
          id="fullName"
          required
          className={INPUT_CLASS_NAME}
        />
      </div>
      <OnBehalfOfFields />
      <div className="space-y-4">
        <OtherOptionSelect
          name="gender"
          label="מגדר"
          placeholder="בחר/י מגדר"
          options={GENDER_OPTIONS}
          detailPlaceholder="פרט/י מגדר"
        />
        <div>
          <label
            htmlFor="age"
            className="block text-sm font-medium text-orange-700"
          >
            גיל
          </label>
          <input
            type="number"
            name="age"
            id="age"
            className={INPUT_CLASS_NAME}
          />
        </div>
        <OtherOptionSelect
          name="maritalStatus"
          label="מצב משפחתי"
          placeholder="בחר/י מצב משפחתי"
          options={MARITAL_STATUS_OPTIONS}
          detailPlaceholder="פרט/י מצב משפחתי"
        />
        <div>
          <label
            htmlFor="location"
            className="block text-sm font-medium text-orange-700"
          >
            מקום מגורים
          </label>
          <input name="location" id="location" className={INPUT_CLASS_NAME} />
        </div>
        <div>
          <label
            htmlFor="phone"
            className="block text-sm font-medium text-orange-700"
          >
            טלפון
          </label>
          <input
            type="tel"
            name="phone"
            id="phone"
            required
            inputMode="numeric"
            onInput={(event) => {
              event.currentTarget.value = event.currentTarget.value.replace(
                /[^0-9]/g,
                "",
              );
            }}
            className={INPUT_CLASS_NAME}
          />
        </div>
      </div>
    </section>
  );
}
