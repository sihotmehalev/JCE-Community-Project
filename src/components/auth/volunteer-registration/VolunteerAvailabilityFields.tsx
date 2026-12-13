import { useState } from "react";
import { INPUT_CLASS_NAME } from "../requester-registration/requesterFormData";
import VolunteerOtherOptionSelect from "./VolunteerOtherOptionSelect";

const EXPERIENCE_OPTIONS = [
  "אין ניסיון קודם",
  "התנדבות קודמת בתחום דומה",
  "עבודה מקצועית בתחום הטיפול",
  "ניסיון בהקשבה והכלה",
  "אחר",
];
const AVAILABLE_DAYS = [
  "ראשון",
  "שני",
  "שלישי",
  "רביעי",
  "חמישי",
  "שישי",
  "שבת",
];
const AVAILABLE_HOURS = [
  "בוקר (8:00-12:00)",
  "צהריים (12:00-16:00)",
  'אחה"צ (16:00-20:00)',
  "ערב (20:00-24:00)",
  "אחר",
];

export default function VolunteerAvailabilityFields() {
  const [customHoursSelected, setCustomHoursSelected] = useState(false);

  return (
    <section className="bg-orange-50/50 p-4 rounded-lg border border-orange-100 space-y-4">
      <h3 className="font-semibold text-orange-800 mb-2">ניסיון וזמינות</h3>
      <VolunteerOtherOptionSelect
        name="experience"
        label="רמת ניסיון"
        placeholder="בחר/י רמת ניסיון"
        options={EXPERIENCE_OPTIONS}
        detailPlaceholder="פרט/י את הניסיון שלך"
        detailLabel="פרט/י את הניסיון שלך"
        detailType="textarea"
      />
      <div>
        <p className="block text-sm font-medium text-orange-700 mb-2">
          ימים זמינים בשבוע
        </p>
        <div className="grid grid-cols-2 gap-2">
          {AVAILABLE_DAYS.map((day) => (
            <label key={day} className="inline-flex items-center">
              <input
                type="checkbox"
                name="availableDays"
                value={day}
                className="rounded border-orange-300 text-orange-600 focus:ring-orange-400"
              />
              <span className="mr-2 text-sm">{day}</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <p className="block text-sm font-medium text-orange-700 mb-2">
          שעות זמינות
        </p>
        <div className="space-y-2">
          {AVAILABLE_HOURS.map((hour) => (
            <label
              key={hour}
              className="inline-flex items-center w-full"
            >
              <input
                type="checkbox"
                name="availableHours"
                value={hour}
                onChange={(event) => {
                  if (hour === "אחר") {
                    setCustomHoursSelected(event.currentTarget.checked);
                  }
                }}
                className="rounded border-orange-300 text-orange-600 focus:ring-orange-400"
              />
              <span className="mr-2 text-sm">{hour}</span>
            </label>
          ))}
        </div>
        {customHoursSelected && (
          <div className="mt-2">
            <input
              name="custom_availableHours"
              id="custom_availableHours"
              placeholder="פרט/י שעות זמינות"
              className={INPUT_CLASS_NAME}
            />
          </div>
        )}
      </div>
    </section>
  );
}
