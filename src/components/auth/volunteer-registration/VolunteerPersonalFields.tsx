import { INPUT_CLASS_NAME } from "../requester-registration/requesterFormData";
import VolunteerOtherOptionSelect from "./VolunteerOtherOptionSelect";

const GENDER_OPTIONS = ["זכר", "נקבה", "אחר"];
const MARITAL_STATUS_OPTIONS = [
  "רווק/ה",
  "נשוי/אה",
  "גרוש/ה",
  "אלמן/ה",
  "אחר",
];
const PROFESSION_OPTIONS = [
  "עובד/ת סוציאלי/ת",
  "פסיכולוג/ית",
  "פסיכותרפיסט/ית",
  "יועץ/ת חינוכי/ת",
  "מטפל/ת באומנות",
  "מטפל/ת CBT",
  "מטפל/ת משפחתי/ת",
  "מטפל/ת זוגי/ת",
  "מאמן/ת אישי/ת",
  "מחנך/ת",
  "רב/נית",
  "יועץ/ת רוחני/ת",
  "סטודנט/ית למקצועות הטיפול",
  "מתנדב/ת בעל/ת ניסיון בהקשבה והכלה",
  "אחר",
];

export default function VolunteerPersonalFields() {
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
      <VolunteerOtherOptionSelect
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
      <VolunteerOtherOptionSelect
        name="maritalStatus"
        label="מצב משפחתי"
        placeholder="בחר/י מצב משפחתי"
        options={MARITAL_STATUS_OPTIONS}
        detailPlaceholder="פרט/י מצב משפחתי"
      />
      <VolunteerOtherOptionSelect
        name="profession"
        label="מקצוע"
        placeholder="בחר/י מקצוע"
        options={PROFESSION_OPTIONS}
        detailPlaceholder="פרט/י מקצוע"
      />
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
          pattern="[0-9]*"
          onChange={(event) => {
            event.currentTarget.value = event.currentTarget.value.replace(
              /[^0-9]/g,
              "",
            );
          }}
          className={INPUT_CLASS_NAME}
        />
      </div>
      <div>
        <label
          htmlFor="location"
          className="block text-sm font-medium text-orange-700"
        >
          מקום מגורים
        </label>
        <input
          name="location"
          id="location"
          className={INPUT_CLASS_NAME}
        />
      </div>
    </section>
  );
}
